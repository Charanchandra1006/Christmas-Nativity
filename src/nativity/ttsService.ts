import { GoogleGenAI } from '@google/genai';
import { SCENE_NARRATIONS } from './narrationScripts';
import type { NarrationSceneKey } from './narrationScripts';

let ttsAi: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!ttsAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return ttsAi;
}

// In-memory cache of generated WAV audio buffers keyed by `${sceneId}:${lang}`
const audioCache = new Map<string, Buffer>();
const inflightRequests = new Map<string, Promise<Buffer>>();

/**
 * Synthesizes WAV narration audio for a given Nativity scene and language
 * using Gemini TTS, with in-memory caching and deduplication of concurrent requests.
 */
export async function synthesizeSceneVoice(
  sceneId: NarrationSceneKey,
  lang: 'en' | 'te',
  part?: number
): Promise<Buffer> {
  const lines = SCENE_NARRATIONS[sceneId][lang];
  const hasPart = typeof part === 'number';
  const cacheKey = hasPart ? `${sceneId}:${lang}:${part}` : `${sceneId}:${lang}`;
  const cached = audioCache.get(cacheKey);
  if (cached) return cached;

  const existing = inflightRequests.get(cacheKey);
  if (existing) return existing;

  const task = (async () => {
    const scriptText = hasPart ? lines[part] : lines.join(' ');

    const style =
      lang === 'te'
        ? 'Authentic native Telugu storyteller from Andhra Pradesh and Telangana speaking pure, natural Telugu with clear native pronunciation, warm devotional tone, and gentle unhurried pace.'
        : 'Warm, gentle, reverent Christmas storyteller speaking clear, calm, unhurried English narration.';

    const client = getTtsClient();
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await client.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: scriptText,
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: 'Kore',
                },
              },
            },
          },
        });

        const base64Audio =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          throw new Error('Gemini TTS returned no audio data.');
        }

        const wavBuffer = Buffer.from(base64Audio, 'base64');
        audioCache.set(cacheKey, wavBuffer);
        return wavBuffer;
      } catch (err) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 600));
        }
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error('Failed to generate narration audio.');
  })();

  inflightRequests.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inflightRequests.delete(cacheKey);
  }
}

export interface TtsRequestLike {
  method?: string;
  body?: unknown;
}

export interface TtsResponseLike {
  setHeader: (name: string, value: string) => unknown;
  status: (code: number) => {
    json: (body: unknown) => unknown;
    send: (body: Buffer) => unknown;
  };
}

/**
 * Shared HTTP handler for Express (`/api/tts`) and Vercel Serverless Functions (`api/tts.ts`).
 */
export async function handleTtsRequest(
  req: TtsRequestLike,
  res: TtsResponseLike
): Promise<void> {
  if (req.method && req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  try {
    const rawBody =
      typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { sceneId, lang, part } = (rawBody ?? {}) as {
      sceneId?: unknown;
      lang?: unknown;
      part?: unknown;
    };

    if (
      typeof sceneId !== 'string' ||
      !(sceneId in SCENE_NARRATIONS) ||
      (lang !== 'en' && lang !== 'te')
    ) {
      res.status(400).json({ error: 'Invalid sceneId or language.' });
      return;
    }

    const lines = SCENE_NARRATIONS[sceneId as NarrationSceneKey][lang];
    let parsedPart: number | undefined;
    if (part !== undefined && part !== null) {
      if (
        typeof part !== 'number' ||
        !Number.isInteger(part) ||
        part < 0 ||
        part >= lines.length
      ) {
        res.status(400).json({ error: 'Invalid narration part index.' });
        return;
      }
      parsedPart = part;
    }

    if (!process.env.GEMINI_API_KEY) {
      res
        .status(503)
        .json({ error: 'Voice service is not configured on the server.' });
      return;
    }

    const wavBuffer = await synthesizeSceneVoice(
      sceneId as NarrationSceneKey,
      lang,
      parsedPart
    );
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(wavBuffer);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unable to generate voice-over.';
    console.error('[TTS Error]', message);
    res.status(502).json({ error: message });
  }
}

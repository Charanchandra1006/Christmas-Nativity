import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { SCENE_NARRATIONS } from './src/nativity/narrationScripts.ts';
import type { NarrationSceneKey } from './src/nativity/narrationScripts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dedicated Gemini TTS client (apiVersion: "v1beta" is required for speechMetadata/speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// In-memory cache of generated WAV audio buffers keyed by `${sceneId}:${lang}`
const audioCache = new Map<string, Buffer>();
const inflightRequests = new Map<string, Promise<Buffer>>();

async function synthesizeSceneVoice(
  sceneId: NarrationSceneKey,
  lang: 'en' | 'te'
): Promise<Buffer> {
  const cacheKey = `${sceneId}:${lang}`;
  const cached = audioCache.get(cacheKey);
  if (cached) return cached;

  const existing = inflightRequests.get(cacheKey);
  if (existing) return existing;

  const task = (async () => {
    const lines = SCENE_NARRATIONS[sceneId][lang];
    const scriptText = lines.join(' ');

    const style =
      lang === 'te'
        ? 'Authentic native Telugu storyteller from Andhra Pradesh and Telangana speaking pure, natural Telugu with clear native pronunciation, warm devotional tone, and gentle unhurried pace.'
        : 'Warm, gentle, reverent Christmas storyteller speaking clear, calm, unhurried English narration.';

    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ttsAi.models.generateContent({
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
                  voiceName: lang === 'te' ? 'Kore' : 'Kore',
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const { sceneId, lang } = req.body ?? {};
      if (
        typeof sceneId !== 'string' ||
        !(sceneId in SCENE_NARRATIONS) ||
        (lang !== 'en' && lang !== 'te')
      ) {
        res.status(400).json({ error: 'Invalid sceneId or language.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res
          .status(503)
          .json({ error: 'Voice service is not configured on the server.' });
        return;
      }

      const wavBuffer = await synthesizeSceneVoice(
        sceneId as NarrationSceneKey,
        lang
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
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3001;
  app.listen(port, () => {
    console.log(`Nativity 3D server listening on http://localhost:${port}`);
  });
}

startServer();

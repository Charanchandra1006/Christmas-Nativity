import {
  handleTtsRequest,
  type TtsRequestLike,
  type TtsResponseLike,
} from '../src/nativity/ttsService';

export const maxDuration = 60;
export const config = {
  maxDuration: 60,
};

/**
 * Vercel Serverless Function for POST /api/tts.
 */
export default async function handler(
  req: TtsRequestLike,
  res: TtsResponseLike
): Promise<void> {
  await handleTtsRequest(req, res);
}

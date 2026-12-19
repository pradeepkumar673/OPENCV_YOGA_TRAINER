import { Router } from 'express';
import { z } from 'zod';

const TtsRequestSchema = z.object({
  text: z.string().trim().min(1).max(400),
  language: z.enum(['ta', 'en']).default('ta'),
});

const ttsCache = new Map<string, Buffer>();

function pcm16ToWavBuffer(pcmBuffer: Buffer, sampleRate = 24000, numChannels = 1): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * numChannels * 2;
  const blockAlign = numChannels * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // Linear PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // Bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

export function createTtsRouter(options: { envSource?: NodeJS.ProcessEnv } = {}): Router {
  const router = Router();

  router.post('/', async (req, res) => {
    const parsed = TtsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: {
          code: 'INVALID_TTS_REQUEST',
          message: 'Provide a non-empty text string (max 400 characters).',
        },
      });
      return;
    }

    const { text, language } = parsed.data;
    const cacheKey = `${language}:${text}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

    const envSource = options.envSource ?? process.env;
    const apiKey = envSource.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: {
          code: 'TTS_UNAVAILABLE',
          message: 'Gemini TTS API key is not configured.',
        },
      });
      return;
    }

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          }),
        }
      );

      if (!response.ok) {
        res.status(502).json({
          error: {
            code: 'TTS_UPSTREAM_ERROR',
            message: `TTS synthesis failed with status ${response.status}.`,
          },
        });
        return;
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }>;
          };
        }>;
      };

      const inline = payload.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) {
        res.status(502).json({
          error: {
            code: 'TTS_EMPTY_AUDIO',
            message: 'TTS provider returned no audio data.',
          },
        });
        return;
      }

      const rawBuffer = Buffer.from(inline.data, 'base64');
      const wavBuffer =
        inline.mimeType && inline.mimeType.includes('wav')
          ? rawBuffer
          : pcm16ToWavBuffer(rawBuffer, 24000, 1);

      if (ttsCache.size > 100) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch {
      res.status(502).json({
        error: {
          code: 'TTS_NETWORK_ERROR',
          message: 'Unable to reach TTS synthesis service.',
        },
      });
    }
  });

  return router;
}

import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI} from '@google/genai';
import mammoth from 'mammoth';
import {extractText as extractPdfText} from 'unpdf';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
const MAX_TEXT_LENGTH = 12000;
const CHUNK_CHAR_LIMIT = 1800;

// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0.
let cachedTtsAi: GoogleGenAI | null = null;
function getTtsAi(): GoogleGenAI {
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

function splitTextIntoChunks(text: string, maxLen: number): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (normalized.length <= maxLen) {
    return [normalized];
  }

  const chunks: string[] = [];
  const paragraphs = normalized.split(/\n{2,}/);
  let current = '';

  const pushCurrent = () => {
    const trimmed = current.trim();
    if (trimmed) chunks.push(trimmed);
    current = '';
  };

  for (const para of paragraphs) {
    const p = para.trim();
    if (!p) continue;

    if ((current ? current.length + 2 : 0) + p.length <= maxLen) {
      current = current ? `${current}\n\n${p}` : p;
      continue;
    }

    if (current) {
      pushCurrent();
    }

    if (p.length <= maxLen) {
      current = p;
      continue;
    }

    const sentences = p.match(/[^.!?\n]+[.!?\n]*/g) ?? [p];
    for (const sentence of sentences) {
      const s = sentence.trim();
      if (!s) continue;
      if ((current ? current.length + 1 : 0) + s.length <= maxLen) {
        current = current ? `${current} ${s}` : s;
      } else {
        if (current) pushCurrent();
        if (s.length <= maxLen) {
          current = s;
        } else {
          let start = 0;
          while (start < s.length) {
            let end = Math.min(start + maxLen, s.length);
            if (end < s.length) {
              const lastSpace = s.lastIndexOf(' ', end);
              if (lastSpace > start + Math.floor(maxLen * 0.5)) {
                end = lastSpace;
              }
            }
            chunks.push(s.slice(start, end).trim());
            start = end;
          }
        }
      }
    }
  }

  if (current) pushCurrent();
  return chunks.filter(Boolean);
}

function extractPcmFromWav(wavBuffer: Buffer): {
  header: Buffer;
  pcm: Buffer;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
} {
  if (
    wavBuffer.length < 44 ||
    wavBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
    wavBuffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    throw new Error('La respuesta de audio no contiene un encabezado WAV válido.');
  }

  let offset = 12;
  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;

  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);

    if (chunkId === 'fmt ' && offset + 24 <= wavBuffer.length) {
      channels = wavBuffer.readUInt16LE(offset + 10);
      sampleRate = wavBuffer.readUInt32LE(offset + 12);
      bitsPerSample = wavBuffer.readUInt16LE(offset + 22);
    } else if (chunkId === 'data') {
      const dataStart = offset + 8;
      const dataEnd = Math.min(dataStart + chunkSize, wavBuffer.length);
      return {
        header: wavBuffer.subarray(0, dataStart),
        pcm: wavBuffer.subarray(dataStart, dataEnd),
        sampleRate,
        channels,
        bitsPerSample,
      };
    }

    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return {
    header: wavBuffer.subarray(0, 44),
    pcm: wavBuffer.subarray(44),
    sampleRate,
    channels,
    bitsPerSample,
  };
}

function buildWavFromPcm(
  pcmBuffers: Buffer[],
  sampleRate: number,
  channels: number,
  bitsPerSample: number,
): Buffer {
  const combinedPcm = Buffer.concat(pcmBuffers);
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + combinedPcm.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(combinedPcm.length, 40);

  return Buffer.concat([header, combinedPcm]);
}

async function synthesizeChunkWithRetry(
  text: string,
  voiceName: string,
  style: string,
  modelName: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts',
  attempts = 2,
): Promise<Buffer> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= attempts; attempt++) {
    try {
      const response = await getTtsAi().models.generateContent({
        model: modelName,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                ...(style ? {speechMetadata: {style}} : {}),
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {voiceName},
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        throw new Error('El modelo no devolvió datos de audio.');
      }

      return Buffer.from(base64Audio, 'base64');
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('UNAVAILABLE');
      if (!isRetryable || attempt === attempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '16mb'}));

  app.use('/api', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.post('/api/extract-text', async (req, res) => {
    try {
      const filename =
        typeof req.body?.filename === 'string' ? req.body.filename : '';
      const fileBase64 =
        typeof req.body?.fileBase64 === 'string' ? req.body.fileBase64 : '';

      if (!filename || !fileBase64) {
        res.status(400).json({error: 'Archivo inválido o vacío.'});
        return;
      }

      const ext = filename.split('.').pop()?.toLowerCase() ?? '';
      const buffer = Buffer.from(fileBase64, 'base64');

      if (ext === 'pdf') {
        const result = await extractPdfText(new Uint8Array(buffer), {
          mergePages: true,
        });
        const cleanText = String(result.text ?? '')
          .replace(/\r\n/g, '\n')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        res.json({
          text: cleanText,
          pages: result.totalPages,
          format: 'PDF',
        });
        return;
      }

      if (ext === 'docx') {
        const result = await mammoth.extractRawText({buffer});
        const cleanText = String(result.value ?? '')
          .replace(/\r\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        res.json({
          text: cleanText,
          format: 'DOCX',
        });
        return;
      }

      res.status(400).json({
        error: `Formato .${ext || 'desconocido'} no soportado para extracción en servidor.`,
      });
    } catch (err) {
      console.error('Extract text error:', err);
      const message =
        err instanceof Error ? err.message : 'Error al extraer texto del documento.';
      res.status(500).json({
        error: `No se pudo extraer el texto automáticamente: ${message}`,
      });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const voiceName =
        typeof req.body?.voiceName === 'string' && ALLOWED_VOICES.has(req.body.voiceName)
          ? req.body.voiceName
          : 'Kore';
      const style =
        typeof req.body?.style === 'string' ? req.body.style.trim().slice(0, 320) : '';
      const modelTier = req.body?.modelTier === 'pro' ? 'pro' : 'lite';
      const modelName =
        modelTier === 'pro' ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

      if (!rawText) {
        res.status(400).json({error: 'Ingresa o importa texto antes de generar el audio.'});
        return;
      }

      if (rawText.length > MAX_TEXT_LENGTH) {
        res.status(400).json({
          error: `El texto supera el límite de ${MAX_TEXT_LENGTH.toLocaleString('es-ES')} caracteres por conversión.`,
        });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error:
            'Falta configurar GEMINI_API_KEY en el entorno del servidor (Settings > Secrets).',
        });
        return;
      }

      const chunks = splitTextIntoChunks(rawText, CHUNK_CHAR_LIMIT);
      const pcmBuffers: Buffer[] = [];
      let sampleRate = 24000;
      let channels = 1;
      let bitsPerSample = 16;

      for (const chunk of chunks) {
        const wavBuffer = await synthesizeChunkWithRetry(
          chunk,
          voiceName,
          style,
          modelName,
        );
        const extracted = extractPcmFromWav(wavBuffer);
        sampleRate = extracted.sampleRate;
        channels = extracted.channels;
        bitsPerSample = extracted.bitsPerSample;
        pcmBuffers.push(extracted.pcm);
      }

      const finalWav = buildWavFromPcm(
        pcmBuffers,
        sampleRate,
        channels,
        bitsPerSample,
      );

      res.json({
        audioBase64: finalWav.toString('base64'),
        mimeType: 'audio/wav',
        sampleRate,
        channels,
        bitsPerSample,
        chunksProcessed: chunks.length,
        modelUsed: modelName,
      });
    } catch (err) {
      console.error('TTS error:', err);
      const message = err instanceof Error ? err.message : 'Error al sintetizar el audio.';

      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error:
            'La clave de API no es válida o no tiene permisos. Verifica tu clave en Settings > Secrets.',
        });
        return;
      }

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error:
            'Se alcanzó el límite de solicitudes de síntesis. Espera unos segundos e inténtalo de nuevo.',
        });
        return;
      }

      res.status(500).json({
        error: `No se pudo generar el audio: ${message}`,
      });
    }
  });

  const isProduction =
    process.env.NODE_ENV === 'production' ||
    process.env.npm_lifecycle_event === 'start';

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res
          .status(404)
          .send('No se encontró dist/index.html. Ejecuta "npm run build" antes de iniciar en producción.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`VoiceLab-studio server running on http://0.0.0.0:${port}`);
  });
}

startServer();

import {Mp3Encoder} from '@breezystack/lamejs';
import {apiUrl} from './api';

export interface DecodedWav {
  samples: Float32Array;
  sampleRate: number;
  channels: number;
}

export interface ImportedTextResult {
  text: string;
  title: string;
  sourceFormat: string;
  extraInfo?: string;
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function decodeWavBytes(wavBytes: Uint8Array): DecodedWav {
  const view = new DataView(
    wavBytes.buffer,
    wavBytes.byteOffset,
    wavBytes.byteLength,
  );

  if (wavBytes.length < 44) {
    throw new Error('Archivo WAV inválido o incompleto.');
  }

  let offset = 12;
  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let dataOffset = 44;
  let dataSize = wavBytes.length - 44;

  while (offset + 8 <= wavBytes.length) {
    const id = String.fromCharCode(
      wavBytes[offset],
      wavBytes[offset + 1],
      wavBytes[offset + 2],
      wavBytes[offset + 3],
    );
    const chunkSize = view.getUint32(offset + 4, true);

    if (id === 'fmt ' && offset + 24 <= wavBytes.length) {
      channels = view.getUint16(offset + 10, true);
      sampleRate = view.getUint32(offset + 12, true);
      bitsPerSample = view.getUint16(offset + 22, true);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(chunkSize, wavBytes.length - dataOffset);
      break;
    }

    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (bitsPerSample !== 16) {
    throw new Error(`Profundidad de bits no soportada: ${bitsPerSample}`);
  }

  const totalSamples = Math.floor(dataSize / (2 * channels));
  const mono = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    let sum = 0;
    for (let ch = 0; ch < channels; ch++) {
      const bytePos = dataOffset + (i * channels + ch) * 2;
      sum += view.getInt16(bytePos, true) / 32768;
    }
    mono[i] = sum / channels;
  }

  return {samples: mono, sampleRate, channels: 1};
}

function wsolaTimeStretch(input: Float32Array, stretchRatio: number): Float32Array {
  if (Math.abs(stretchRatio - 1) < 0.005 || input.length < 2048) {
    return input;
  }

  const winLen = 1024;
  const synthesisHop = 256;
  const searchRadius = 128;
  const analysisHop = synthesisHop / stretchRatio;

  const outputLen = Math.max(winLen, Math.round(input.length * stretchRatio));
  const output = new Float32Array(outputLen);
  const norm = new Float32Array(outputLen);

  const hann = new Float32Array(winLen);
  for (let i = 0; i < winLen; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winLen - 1)));
  }

  const firstLimit = Math.min(winLen, input.length, outputLen);
  for (let i = 0; i < firstLimit; i++) {
    output[i] += input[i] * hann[i];
    norm[i] += hann[i];
  }

  let outPos = synthesisHop;
  let frameIndex = 1;
  let prevAnalysisPos = 0;

  while (outPos + winLen < outputLen) {
    const nominalPos = Math.round(frameIndex * analysisHop);
    if (nominalPos + winLen >= input.length) {
      break;
    }

    const naturalPos = Math.min(
      Math.max(0, prevAnalysisPos + synthesisHop),
      input.length - winLen - 1,
    );

    const minSearch = Math.max(0, nominalPos - searchRadius);
    const maxSearch = Math.min(input.length - winLen - 1, nominalPos + searchRadius);

    let bestPos = nominalPos;
    let bestCorr = -Infinity;

    const corrLen = 256;
    for (let cand = minSearch; cand <= maxSearch; cand += 2) {
      let num = 0;
      let denA = 0;
      let denB = 0;
      for (let j = 0; j < corrLen; j += 2) {
        const a = input[cand + j];
        const b = input[naturalPos + j];
        num += a * b;
        denA += a * a;
        denB += b * b;
      }
      const denom = Math.sqrt(denA * denB) + 1e-8;
      const corr = num / denom;
      if (corr > bestCorr) {
        bestCorr = corr;
        bestPos = cand;
      }
    }

    for (let i = 0; i < winLen; i++) {
      const w = hann[i];
      output[outPos + i] += input[bestPos + i] * w;
      norm[outPos + i] += w;
    }

    prevAnalysisPos = bestPos;
    outPos += synthesisHop;
    frameIndex++;
  }

  for (let i = 0; i < outputLen; i++) {
    if (norm[i] > 1e-4) {
      output[i] = Math.max(-1, Math.min(1, output[i] / norm[i]));
    }
  }

  return output;
}

function resampleLinear(input: Float32Array, pitchFactor: number): Float32Array {
  if (Math.abs(pitchFactor - 1) < 0.002) {
    return input;
  }

  const outLen = Math.max(1, Math.floor(input.length / pitchFactor));
  const out = new Float32Array(outLen);

  for (let i = 0; i < outLen; i++) {
    const srcIdx = i * pitchFactor;
    const idx0 = Math.floor(srcIdx);
    const idx1 = Math.min(idx0 + 1, input.length - 1);
    const frac = srcIdx - idx0;
    out[i] = input[idx0] * (1 - frac) + input[idx1] * frac;
  }

  return out;
}

export function processSpeedAndPitch(
  samples: Float32Array,
  speed: number,
  pitchSemitones: number,
): Float32Array {
  const clampedSpeed = Math.max(0.5, Math.min(2.0, speed));
  const clampedPitch = Math.max(-12, Math.min(12, pitchSemitones));

  if (Math.abs(clampedSpeed - 1) < 0.005 && clampedPitch === 0) {
    return samples;
  }

  const pitchFactor = Math.pow(2, clampedPitch / 12);
  const stretchRatio = pitchFactor / clampedSpeed;
  const stretched = wsolaTimeStretch(samples, stretchRatio);
  return resampleLinear(stretched, pitchFactor);
}

export function encodeWavFromFloat32(
  samples: Float32Array,
  sampleRate: number,
): Blob {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], {type: 'audio/wav'});
}

export function encodeMp3FromFloat32(
  samples: Float32Array,
  sampleRate: number,
  kbps = 192,
): Blob {
  const encoder = new Mp3Encoder(1, sampleRate, kbps);
  const int16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    int16[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }

  const blockSize = 1152;
  const mp3Chunks: BlobPart[] = [];

  for (let i = 0; i < int16.length; i += blockSize) {
    const slice = int16.subarray(i, i + blockSize);
    const mp3buf = encoder.encodeBuffer(slice);
    if (mp3buf.length > 0) {
      mp3Chunks.push(new Uint8Array(mp3buf));
    }
  }

  const flushBuf = encoder.flush();
  if (flushBuf.length > 0) {
    mp3Chunks.push(new Uint8Array(flushBuf));
  }

  return new Blob(mp3Chunks, {type: 'audio/mpeg'});
}

export function computeWaveformPeaks(
  samples: Float32Array,
  barCount = 72,
): number[] {
  if (samples.length === 0) {
    return Array.from({length: barCount}, () => 0.15);
  }

  const step = Math.max(1, Math.floor(samples.length / barCount));
  const raw: number[] = [];
  let maxAmp = 0.001;

  for (let i = 0; i < barCount; i++) {
    const start = i * step;
    const end = Math.min(start + step, samples.length);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const abs = Math.abs(samples[j]);
      if (abs > peak) peak = abs;
    }
    raw.push(peak);
    if (peak > maxAmp) maxAmp = peak;
  }

  return raw.map((v) => Math.max(0.08, Math.min(1, v / maxAmp)));
}

export async function parseImportedTextFile(
  file: File,
): Promise<ImportedTextResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'txt';
  const baseTitle = file.name.replace(/\.[^.]+$/, '') || 'Documento importado';

  if (ext === 'pdf' || ext === 'docx') {
    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new Error('El archivo supera el tamaño máximo de 10 MB.');
    }
    const buf = await file.arrayBuffer();
    const fileBase64 = arrayBufferToBase64(buf);
    const res = await fetch(apiUrl('/api/extract-text'), {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({filename: file.name, fileBase64}),
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        'La extracción automática de PDF y DOCX requiere el servidor Node.js activo. En alojamiento estático puedes importar .txt, .md, .srt, .vtt, .html, .csv o .json.',
      );
    }
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'No se pudo extraer texto del documento.');
    }
    return {
      text: String(data.text ?? '').trim(),
      title: baseTitle,
      sourceFormat: data.format || ext.toUpperCase(),
      extraInfo:
        typeof data.pages === 'number' ? `${data.pages} páginas` : undefined,
    };
  }

  const raw = await file.text();
  let text = raw;

  if (ext === 'srt') {
    text = raw
      .replace(/\r\n/g, '\n')
      .replace(/^\d+\s*$/gm, '')
      .replace(
        /^\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->\s*\d{2}:\d{2}:\d{2}[,.]\d{3}.*$/gm,
        '',
      )
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  } else if (ext === 'vtt') {
    text = raw
      .replace(/\r\n/g, '\n')
      .replace(/^WEBVTT.*$/im, '')
      .replace(
        /^\d{2}:\d{2}(:\d{2})?\.\d{3}\s*-->\s*\d{2}:\d{2}(:\d{2})?\.\d{3}.*$/gm,
        '',
      )
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  } else if (ext === 'html' || ext === 'htm' || ext === 'xml') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(raw, ext === 'xml' ? 'text/xml' : 'text/html');
    doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());
    text = (doc.body?.textContent ?? doc.documentElement?.textContent ?? raw)
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  } else if (ext === 'csv') {
    text = raw
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((line) => line.replace(/,/g, ', ').trim())
      .filter(Boolean)
      .join('\n');
  } else if (ext === 'json') {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'string') {
        text = parsed;
      } else if (typeof parsed?.text === 'string') {
        text = parsed.text;
      } else if (typeof parsed?.content === 'string') {
        text = parsed.content;
      } else if (Array.isArray(parsed)) {
        text = parsed
          .map((item) => (typeof item === 'string' ? item : item?.text ?? ''))
          .filter(Boolean)
          .join('\n\n');
      }
    } catch {
      text = raw;
    }
  } else if (ext === 'md') {
    text = raw
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`{1,3}([^`]+)`{1,3}/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .trim();
  }

  return {
    text: text.trim(),
    title: baseTitle,
    sourceFormat: ext.toUpperCase(),
  };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

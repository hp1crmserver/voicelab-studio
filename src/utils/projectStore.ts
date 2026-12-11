import {
  GEMINI_BASE_VOICES,
  STYLE_PRESETS,
  VOICE_PRESETS,
  type AudioFormat,
  type GeminiVoiceName,
} from '../data/voices';
import {sanitizeFilename} from './historyStore';

export interface VoiceLabProjectSettings {
  title: string;
  text: string;
  voiceEngine: 'neural' | 'system';
  selectedVoiceId: string;
  selectedSystemVoiceURI: string;
  selectedSystemVoiceName?: string;
  selectedStyleId: string;
  customVoiceEnabled: boolean;
  customVoiceBase: GeminiVoiceName;
  customVoiceDirective: string;
  speed: number;
  pitchSemitones: number;
  format: AudioFormat;
  favoriteVoiceIds?: string[];
}

export interface VoiceLabProjectFile {
  app: 'VoiceLab-studio';
  schemaVersion: 1;
  appVersion: string;
  savedAt: string;
  project: VoiceLabProjectSettings;
}

const VALID_BASE_VOICES = new Set<GeminiVoiceName>(
  GEMINI_BASE_VOICES.map((v) => v.id),
);

export function buildProjectPayload(
  settings: VoiceLabProjectSettings,
): VoiceLabProjectFile {
  return {
    app: 'VoiceLab-studio',
    schemaVersion: 1,
    appVersion: '1.2',
    savedAt: new Date().toISOString(),
    project: {
      title: settings.title,
      text: settings.text,
      voiceEngine: settings.voiceEngine,
      selectedVoiceId: settings.selectedVoiceId,
      selectedSystemVoiceURI: settings.selectedSystemVoiceURI,
      selectedSystemVoiceName: settings.selectedSystemVoiceName,
      selectedStyleId: settings.selectedStyleId,
      customVoiceEnabled: settings.customVoiceEnabled,
      customVoiceBase: settings.customVoiceBase,
      customVoiceDirective: settings.customVoiceDirective,
      speed: Number(settings.speed.toFixed(2)),
      pitchSemitones: Math.round(settings.pitchSemitones),
      format: settings.format,
      favoriteVoiceIds: settings.favoriteVoiceIds ?? [],
    },
  };
}

export function exportProjectToJsonFile(settings: VoiceLabProjectSettings): string {
  const payload = buildProjectPayload(settings);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
  const filename = `${sanitizeFilename(settings.title || 'proyecto-voicelab')}.voicelab.json`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function isVoiceLabProjectJson(rawText: string): boolean {
  try {
    const parsed = JSON.parse(rawText);
    return Boolean(
      parsed &&
        typeof parsed === 'object' &&
        parsed.app === 'VoiceLab-studio' &&
        parsed.project &&
        typeof parsed.project === 'object',
    );
  } catch {
    return false;
  }
}

export function parseProjectJson(rawText: string): VoiceLabProjectSettings {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('El archivo JSON no tiene un formato válido.');
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as Partial<VoiceLabProjectFile>).app !== 'VoiceLab-studio' ||
    !(parsed as Partial<VoiceLabProjectFile>).project ||
    typeof (parsed as Partial<VoiceLabProjectFile>).project !== 'object'
  ) {
    throw new Error(
      'Este archivo JSON no corresponde a un proyecto exportado por VoiceLab-studio.',
    );
  }

  const p = (parsed as VoiceLabProjectFile).project as Partial<VoiceLabProjectSettings>;

  const rawSpeed = typeof p.speed === 'number' && Number.isFinite(p.speed) ? p.speed : 1.0;
  const clampedSpeed = Math.round(Math.max(0.6, Math.min(1.6, rawSpeed)) * 20) / 20;

  const rawPitch =
    typeof p.pitchSemitones === 'number' && Number.isFinite(p.pitchSemitones)
      ? p.pitchSemitones
      : 0;
  const clampedPitch = Math.round(Math.max(-6, Math.min(6, rawPitch)));

  const voiceExists =
    typeof p.selectedVoiceId === 'string' &&
    VOICE_PRESETS.some((v) => v.id === p.selectedVoiceId);
  const styleExists =
    typeof p.selectedStyleId === 'string' &&
    STYLE_PRESETS.some((s) => s.id === p.selectedStyleId);

  const customBase =
    typeof p.customVoiceBase === 'string' &&
    VALID_BASE_VOICES.has(p.customVoiceBase as GeminiVoiceName)
      ? (p.customVoiceBase as GeminiVoiceName)
      : 'Zephyr';

  const favoriteVoiceIds = Array.isArray(p.favoriteVoiceIds)
    ? p.favoriteVoiceIds.filter((id): id is string => typeof id === 'string')
    : [];

  return {
    title: typeof p.title === 'string' ? p.title : 'Proyecto importado',
    text: typeof p.text === 'string' ? p.text : '',
    voiceEngine: p.voiceEngine === 'system' ? 'system' : 'neural',
    selectedVoiceId: voiceExists ? (p.selectedVoiceId as string) : VOICE_PRESETS[0].id,
    selectedSystemVoiceURI:
      typeof p.selectedSystemVoiceURI === 'string' ? p.selectedSystemVoiceURI : '',
    selectedSystemVoiceName:
      typeof p.selectedSystemVoiceName === 'string'
        ? p.selectedSystemVoiceName
        : undefined,
    selectedStyleId: styleExists ? (p.selectedStyleId as string) : STYLE_PRESETS[0].id,
    customVoiceEnabled: Boolean(p.customVoiceEnabled),
    customVoiceBase: customBase,
    customVoiceDirective:
      typeof p.customVoiceDirective === 'string' ? p.customVoiceDirective : '',
    speed: clampedSpeed,
    pitchSemitones: clampedPitch,
    format: p.format === 'wav' ? 'wav' : 'mp3',
    favoriteVoiceIds,
  };
}

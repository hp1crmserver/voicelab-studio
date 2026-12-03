import {Check, Download, Loader2, Pause, Play, RotateCcw} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {AudioFormat} from '../data/voices';
import {formatDuration, formatFileSize} from '../utils/audioProcessor';

interface AudioPreviewPlayerProps {
  isGenerating: boolean;
  isExporting: boolean;
  previewBlob: Blob | null;
  peaks: number[];
  durationSec: number;
  voiceName: string;
  voiceRegion: string;
  voiceEngineLabel: string;
  speed: number;
  pitchSemitones: number;
  format: AudioFormat;
  isSavedToHistory: boolean;
  errorMessage: string | null;
  isSystemVoiceMode: boolean;
  isStaticFallback?: boolean;
  isPreviewStale?: boolean;
  autoPlayTrigger?: number;
  systemVoiceName?: string;
  isPlayingSystemPreview?: boolean;
  onToggleSystemPreview?: () => void;
  onSwitchToNeural?: () => void;
  onConfirmSave: () => void;
  onConfirmDownload: () => void;
  onRegenerate: () => void;
  onUpdatePreview: () => void;
}

export function AudioPreviewPlayer({
  isGenerating,
  isExporting,
  previewBlob,
  peaks,
  durationSec,
  voiceName,
  voiceRegion,
  voiceEngineLabel,
  speed,
  pitchSemitones,
  format,
  isSavedToHistory,
  errorMessage,
  isSystemVoiceMode,
  isStaticFallback = false,
  isPreviewStale = false,
  autoPlayTrigger = 0,
  systemVoiceName,
  isPlayingSystemPreview,
  onToggleSystemPreview,
  onSwitchToNeural,
  onConfirmSave,
  onConfirmDownload,
  onRegenerate,
  onUpdatePreview,
}: AudioPreviewPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastTriggerRef = useRef<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [actualDuration, setActualDuration] = useState(durationSec);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    setActualDuration(durationSec);
  }, [durationSec]);

  useEffect(() => {
    if (!previewBlob) {
      setObjectUrl(null);
      setIsPlaying(false);
      setCurrentTime(0);
      return;
    }

    const url = URL.createObjectURL(previewBlob);
    setObjectUrl(url);
    setIsPlaying(false);
    setCurrentTime(0);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [previewBlob]);

  useEffect(() => {
    if (autoPlayTrigger > 0 && autoPlayTrigger !== lastTriggerRef.current && objectUrl && audioRef.current) {
      lastTriggerRef.current = autoPlayTrigger;
      const el = audioRef.current;
      el.currentTime = 0;
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [autoPlayTrigger, objectUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const onTimeUpdate = () => setCurrentTime(el.currentTime);
    const onLoadedMetadata = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setActualDuration(el.duration);
      }
    };
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('loadedmetadata', onLoadedMetadata);
    el.addEventListener('ended', onEnded);

    return () => {
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('loadedmetadata', onLoadedMetadata);
      el.removeEventListener('ended', onEnded);
    };
  }, [objectUrl]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || !objectUrl) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleSeekBar = (index: number) => {
    const el = audioRef.current;
    if (!el || !actualDuration) return;
    const ratio = (index + 0.5) / peaks.length;
    const target = Math.max(0, Math.min(actualDuration, ratio * actualDuration));
    el.currentTime = target;
    setCurrentTime(target);
  };

  const progress = actualDuration > 0 ? Math.min(1, currentTime / actualDuration) : 0;

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-100"
      >
        <p className="font-semibold">No se pudo completar la síntesis</p>
        <p className="mt-1 text-red-800 dark:text-red-200">{errorMessage}</p>
      </div>
    );
  }

  if (isSystemVoiceMode || isStaticFallback) {
    return (
      <div className="rounded-xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
              {isStaticFallback
                ? 'Reproducción directa en el navegador'
                : 'Vista previa con voz del sistema'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
              {isStaticFallback
                ? `${voiceName} (${voiceRegion})`
                : systemVoiceName || 'Voz local del navegador'}{' '}
              · {speed.toFixed(2)}x · {pitchSemitones > 0 ? `+${pitchSemitones}` : pitchSemitones} st
            </p>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              {isStaticFallback
                ? 'Modo navegador activo: reproduce el texto en vivo con las voces instaladas en tu dispositivo. Para exportar archivos MP3 o WAV, ejecuta la app con el servidor Node.js.'
                : 'Las voces nativas del sistema se reproducen en directo en el navegador. Para descargar archivo MP3 o WAV, cambia a una voz neuronal de estudio.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSystemPreview}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:text-slate-950 whitespace-nowrap shrink-0"
            >
              {isPlayingSystemPreview ? (
                <>
                  <Pause className="h-4 w-4" />
                  Detener lectura
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Escuchar en vivo
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onUpdatePreview}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isPreviewStale
                  ? 'bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                  : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isPreviewStale ? 'Actualizar previo' : 'Regenerar'}
            </button>

            {!isStaticFallback && (
              <button
                type="button"
                onClick={onSwitchToNeural}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                Usar voz neuronal (MP3/WAV)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (isGenerating) {
    return (
      <div className="rounded-xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                Sintetizando vista previa de audio...
              </p>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                {voiceName} · {voiceEngineLabel} · {voiceRegion} · {speed.toFixed(2)}x ·{' '}
                {pitchSemitones > 0 ? `+${pitchSemitones}` : pitchSemitones} st
              </p>
            </div>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
            Procesando
          </span>
        </div>
        <div className="mt-4 flex h-12 items-center gap-1">
          {Array.from({length: 56}).map((_, i) => (
            <div
              key={i}
              className="h-3 flex-1 animate-pulse rounded-full bg-slate-300 dark:bg-slate-700"
              style={{
                height: `${24 + ((i * 19) % 55)}%`,
                animationDelay: `${(i % 8) * 75}ms`,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (!previewBlob || !objectUrl) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 p-5 dark:border-slate-700 dark:bg-slate-900/60">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Vista previa de audio antes de confirmar
            </p>
            <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
              Genera la vista previa para escuchar la locución, ajustar velocidad o tono y confirmar la descarga en {format.toUpperCase()}.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
              00:00 / 00:00
            </span>
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" />
              Generar previo
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
      <audio ref={audioRef} src={objectUrl} preload="metadata" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
            Vista previa lista para confirmar
          </h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-medium text-slate-900 dark:text-slate-100">{voiceName}</span>
            <span aria-hidden="true">·</span>
            <span>{voiceEngineLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{voiceRegion}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{speed.toFixed(2)}x</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {pitchSemitones > 0 ? `+${pitchSemitones}` : pitchSemitones} st
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatFileSize(previewBlob.size)} WAV</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isPreviewStale && (
            <button
              type="button"
              onClick={onUpdatePreview}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Actualizar previo
            </button>
          )}

          <button
            type="button"
            onClick={onRegenerate}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Regenerar voz
          </button>
        </div>
      </div>

      {/* Player + Interactive Waveform */}
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pausar vista previa' : 'Reproducir vista previa'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-700 text-white transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400"
        >
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
        </button>

        <div
          className="flex h-12 flex-1 items-center gap-[3px] select-none"
          role="slider"
          aria-label="Posición de reproducción"
          aria-valuemin={0}
          aria-valuemax={Math.round(actualDuration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onKeyDown={(e) => {
            const el = audioRef.current;
            if (!el) return;
            if (e.key === 'ArrowRight') {
              el.currentTime = Math.min(actualDuration, el.currentTime + 2);
            } else if (e.key === 'ArrowLeft') {
              el.currentTime = Math.max(0, el.currentTime - 2);
            }
          }}
        >
          {peaks.map((amp, idx) => {
            const barRatio = (idx + 0.5) / peaks.length;
            const isPlayed = barRatio <= progress;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSeekBar(idx)}
                aria-label={`Ir al segundo ${Math.round(barRatio * actualDuration)}`}
                className="group flex h-full flex-1 items-center justify-center focus:outline-none"
              >
                <span
                  className={`w-full rounded-full transition-colors duration-100 ${
                    isPlayed
                      ? 'bg-indigo-700 dark:bg-indigo-400'
                      : 'bg-slate-300 group-hover:bg-slate-400 dark:bg-slate-700 dark:group-hover:bg-slate-500'
                  }`}
                  style={{height: `${Math.round(amp * 100)}%`}}
                />
              </button>
            );
          })}
        </div>

        <div className="font-mono text-xs font-medium tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0">
          {formatDuration(currentTime)} / {formatDuration(actualDuration)}
        </div>
      </div>

      {/* Confirmation Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <p className="text-xs text-slate-700 dark:text-slate-300">
          {isSavedToHistory
            ? 'Conversión guardada en tu historial.'
            : 'Confirma cuando estés listo para generar el archivo final.'}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isExporting || isSavedToHistory}
            onClick={onConfirmSave}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100 disabled:cursor-default disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            {isSavedToHistory ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Guardado en historial
              </>
            ) : (
              <>Guardar en historial</>
            )}
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={onConfirmDownload}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 whitespace-nowrap shrink-0"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Codificando {format.toUpperCase()}...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Confirmar y descargar {format.toUpperCase()}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

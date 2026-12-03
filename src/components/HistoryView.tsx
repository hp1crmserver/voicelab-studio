import {
  ArrowUpRight,
  Download,
  Pause,
  Play,
  Search,
  Trash2,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {AudioFormat} from '../data/voices';
import {formatDuration, formatFileSize} from '../utils/audioProcessor';
import {
  sanitizeFilename,
  triggerAudioDownload,
  type HistoryRecord,
} from '../utils/historyStore';

interface HistoryViewProps {
  items: HistoryRecord[];
  isLoading: boolean;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onLoadInStudio: (item: HistoryRecord) => void;
  onGoToStudio: () => void;
}

export function HistoryView({
  items,
  isLoading,
  onDeleteItem,
  onClearAll,
  onLoadInStudio,
  onGoToStudio,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<'all' | AudioFormat>('all');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (currentUrlRef.current) {
        URL.revokeObjectURL(currentUrlRef.current);
      }
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (formatFilter !== 'all' && item.format !== formatFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.text.toLowerCase().includes(q) ||
        item.voiceName.toLowerCase().includes(q) ||
        item.voiceRegion.toLowerCase().includes(q)
      );
    });
  }, [items, query, formatFilter]);

  const handleTogglePlay = async (item: HistoryRecord) => {
    if (playingId === item.id && audioRef.current) {
      audioRef.current.pause();
      setPlayingId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (currentUrlRef.current) {
      URL.revokeObjectURL(currentUrlRef.current);
    }

    const url = URL.createObjectURL(item.audioBlob);
    currentUrlRef.current = url;
    const audio = new Audio(url);
    audioRef.current = audio;

    audio.onended = () => {
      setPlayingId(null);
    };

    try {
      await audio.play();
      setPlayingId(item.id);
    } catch {
      setPlayingId(null);
    }
  };

  const handleDownload = (item: HistoryRecord) => {
    const filename = `${sanitizeFilename(item.title)}.${item.format}`;
    triggerAudioDownload(item.audioBlob, filename);
  };

  const formatDate = (ts: number) =>
    new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
            Historial de archivos procesados
          </h1>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            Reproduce, descarga directamente o recarga cualquier conversión anterior en el estudio.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-2 self-start">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="min-h-[38px] rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
                >
                  Confirmar borrado
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-red-300 hover:text-red-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-red-800 dark:hover:text-red-400 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Vaciar historial
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, texto o voz..."
            className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-950 placeholder:text-slate-500 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-400"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800 self-start">
          {(
            [
              {id: 'all', label: 'Todos'},
              {id: 'mp3', label: 'MP3'},
              {id: 'wav', label: 'WAV'},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFormatFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                formatFilter === tab.id
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-950 dark:text-slate-50'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-300 bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-slate-900">
          {Array.from({length: 4}).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 p-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-72 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
              </div>
              <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-950 dark:text-slate-50">
            Aún no hay conversiones guardadas
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600 dark:text-slate-300">
            Genera una vista previa en el estudio y confirma la exportación para conservar aquí tus archivos MP3 y WAV.
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400"
          >
            Ir al estudio
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No hay resultados para esa búsqueda
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Prueba otro término o cambia el filtro de formato.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-300 bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-slate-900">
          {filtered.map((item) => {
            const isPlaying = playingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => handleTogglePlay(item)}
                    aria-label={isPlaying ? `Pausar ${item.title}` : `Reproducir ${item.title}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-700 text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 ml-0.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-950 dark:text-slate-50">
                        {item.title}
                      </h3>
                      <span className="font-mono text-xs font-semibold uppercase text-indigo-700 dark:text-indigo-300">
                        {item.format}
                      </span>
                    </div>

                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-600 dark:text-slate-300">
                      {item.text}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{item.voiceName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.voiceRegion}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.speed.toFixed(2)}x</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {item.pitchSemitones > 0
                          ? `+${item.pitchSemitones}`
                          : item.pitchSemitones}{' '}
                        st
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDuration(item.durationSec)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatFileSize(item.fileSizeBytes)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDate(item.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadInStudio(item)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    Abrir en estudio
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownload(item)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Descargar
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Eliminar ${item.title}`}
                    className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-300 text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-600 dark:text-slate-300 dark:hover:border-red-800 dark:hover:bg-red-950/50 dark:hover:text-red-400 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

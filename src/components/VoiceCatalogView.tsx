import {Star, Volume2, Play, Square, Loader2, ArrowRight} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {SystemVoiceItem, VoicePreset} from '../data/voices';

interface VoiceCatalogViewProps {
  voices: VoicePreset[];
  systemVoices: SystemVoiceItem[];
  selectedEngine: 'neural' | 'system';
  selectedVoiceId: string;
  selectedSystemVoiceURI: string;
  favoriteVoiceIds: string[];
  playingSampleId: string | null;
  loadingSampleId: string | null;
  playingSystemURI: string | null;
  onPlaySample: (voice: VoicePreset) => void;
  onSelectAndUse: (voice: VoicePreset) => void;
  onToggleFavorite: (voiceId: string) => void;
  onPlaySystemSample: (voice: SystemVoiceItem) => void;
  onSelectSystemAndUse: (voice: SystemVoiceItem) => void;
}

export function VoiceCatalogView({
  voices,
  systemVoices,
  selectedEngine,
  selectedVoiceId,
  selectedSystemVoiceURI,
  favoriteVoiceIds,
  playingSampleId,
  loadingSampleId,
  playingSystemURI,
  onPlaySample,
  onSelectAndUse,
  onToggleFavorite,
  onPlaySystemSample,
  onSelectSystemAndUse,
}: VoiceCatalogViewProps) {
  const [filter, setFilter] = useState<
    | 'all'
    | 'spanish'
    | 'specialty'
    | 'neural-hd'
    | 'multilingual'
    | 'female'
    | 'male'
    | 'favorites'
    | 'system'
  >('all');

  const filteredNeural = useMemo(() => {
    if (filter === 'system') return [];
    return voices.filter((v) => {
      if (filter === 'spanish') return v.category === 'spanish';
      if (filter === 'specialty') return Boolean(v.isSpecialty);
      if (filter === 'multilingual') return v.category === 'multilingual';
      if (filter === 'neural-hd') return v.engineTier === 'pro';
      if (filter === 'female') return v.gender === 'Femenina';
      if (filter === 'male') return v.gender === 'Masculina';
      if (filter === 'favorites') return favoriteVoiceIds.includes(v.id);
      return true;
    });
  }, [voices, filter, favoriteVoiceIds]);

  const filteredSystemVoices = useMemo(() => {
    if (filter === 'neural-hd' || filter === 'multilingual' || filter === 'specialty') {
      return [];
    }
    return systemVoices.filter((sv) => {
      if (filter === 'spanish') return sv.isSpanish;
      if (filter === 'female') return sv.gender === 'Femenina';
      if (filter === 'male') return sv.gender === 'Masculina';
      if (filter === 'favorites') return favoriteVoiceIds.includes(sv.voiceURI);
      return true;
    });
  }, [systemVoices, filter, favoriteVoiceIds]);

  const showSystem =
    filter === 'all' ||
    filter === 'system' ||
    filter === 'spanish' ||
    filter === 'female' ||
    filter === 'male' ||
    filter === 'favorites';

  const noMatches =
    filteredNeural.length === 0 && (!showSystem || filteredSystemVoices.length === 0);

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">
            Catálogo completo de voces
          </h1>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            Filtra por género (Femenina / Masculina), temáticas especializadas, marca tus favoritas, escucha muestras de estudio y selecciona la voz ideal.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800 self-start">
          {(
            [
              {id: 'all', label: 'Todas'},
              {id: 'spanish', label: 'Español'},
              {id: 'specialty', label: 'Temáticas'},
              {id: 'female', label: 'Femeninas'},
              {id: 'male', label: 'Masculinas'},
              {id: 'favorites', label: `Favoritas (${favoriteVoiceIds.length})`},
              {id: 'neural-hd', label: 'Neuronal HD'},
              {id: 'multilingual', label: 'Multilingüe'},
              {id: 'system', label: `Sistema (${systemVoices.length})`},
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-950 dark:text-slate-50'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {noMatches && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-slate-950 dark:text-slate-50">
            {filter === 'favorites'
              ? 'Aún no tienes voces favoritas guardadas'
              : 'No se encontraron voces con este filtro'}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {filter === 'favorites'
              ? 'Toca el ícono de estrella en cualquier voz para agregarla a tus favoritas.'
              : 'Prueba con otro filtro para explorar las voces disponibles.'}
          </p>
        </div>
      )}

      {filteredNeural.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-950 dark:text-slate-50">
              Voces neuronales de estudio · Exportación MP3 y WAV
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
              {filteredNeural.length} voces
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredNeural.map((voice) => {
              const isSelected = selectedEngine === 'neural' && voice.id === selectedVoiceId;
              const isPlaying = playingSampleId === voice.id;
              const isLoading = loadingSampleId === voice.id;
              const isFav = favoriteVoiceIds.includes(voice.id);

              return (
                <div
                  key={voice.id}
                  className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-950/35'
                      : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                            {voice.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(voice.id)}
                            aria-label={isFav ? `Quitar de favoritos a ${voice.name}` : `Marcar como favorita a ${voice.name}`}
                            className="text-amber-500 hover:scale-110 transition-transform focus:outline-none"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                isFav ? 'fill-amber-400 text-amber-500' : 'text-slate-400 dark:text-slate-600'
                              }`}
                            />
                          </button>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                          <span className="font-medium text-indigo-700 dark:text-indigo-300">
                            {voice.engineLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{voice.region}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-800 dark:text-slate-200">{voice.gender}</span>
                        </div>
                      </div>
                      <Volume2 className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    </div>

                    <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                      {voice.toneDescriptor}
                    </p>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      “{voice.sampleText}”
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onPlaySample(voice)}
                      disabled={isLoading}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Cargando
                        </>
                      ) : isPlaying ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          Detener
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Escuchar muestra
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectAndUse(voice)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-800 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 whitespace-nowrap shrink-0"
                    >
                      {isSelected ? 'Activa en estudio' : 'Usar voz'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showSystem && (filter === 'system' || filter === 'all' || filteredSystemVoices.length > 0) && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-slate-50">
                Voces estándar y neuronales del sistema (Navegador / SO)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Detectadas directamente en tu dispositivo para lectura inmediata en vivo.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
              {filteredSystemVoices.length} disponibles
            </span>
          </div>

          {filteredSystemVoices.length === 0 ? (
            <div className="rounded-xl border border-slate-300 bg-white p-6 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              Tu navegador no reportó voces locales que coincidan con este filtro. Todas las voces neuronales de estudio arriba están disponibles con descarga MP3/WAV.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-300 bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-slate-900">
              {filteredSystemVoices.map((sv) => {
                const isSelected =
                  selectedEngine === 'system' && sv.voiceURI === selectedSystemVoiceURI;
                const isPlaying = playingSystemURI === sv.voiceURI;
                const isFav = favoriteVoiceIds.includes(sv.voiceURI);
                return (
                  <div
                    key={sv.voiceURI}
                    className={`flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${
                      isSelected ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-950 dark:text-slate-50">
                          {sv.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(sv.voiceURI)}
                          aria-label={isFav ? `Quitar de favoritos a ${sv.name}` : `Marcar como favorita a ${sv.name}`}
                          className="text-amber-500 hover:scale-110 transition-transform focus:outline-none shrink-0"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              isFav ? 'fill-amber-400 text-amber-500' : 'text-slate-400 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-mono">{sv.lang}</span>
                        {sv.gender !== 'unknown' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{sv.gender}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{sv.isNeuralHint ? 'Neuronal / Natural' : 'Estándar del sistema'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sv.localService ? 'Local' : 'En línea'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlaySystemSample(sv)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                      >
                        {isPlaying ? (
                          <>
                            <Square className="h-3 w-3 fill-current" />
                            Detener
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 fill-current" />
                            Muestra
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectSystemAndUse(sv)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200 whitespace-nowrap shrink-0"
                      >
                        {isSelected ? 'Activa' : 'Usar en estudio'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

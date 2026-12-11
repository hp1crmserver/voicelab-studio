import {
  AudioLines,
  ClipboardPaste,
  Download,
  Eraser,
  FileText,
  FolderOpen,
  History,
  Loader2,
  Moon,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Star,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import {AudioPreviewPlayer} from './components/AudioPreviewPlayer';
import {HistoryView} from './components/HistoryView';
import {VoiceCatalogView} from './components/VoiceCatalogView';
import {
  GEMINI_BASE_VOICES,
  SAMPLE_SCRIPTS,
  STYLE_PRESETS,
  VOICE_PRESETS,
  type AudioFormat,
  type GeminiVoiceName,
  type SystemVoiceItem,
  type VoicePreset,
} from './data/voices';
import {
  base64ToUint8Array,
  computeWaveformPeaks,
  decodeWavBytes,
  encodeMp3FromFloat32,
  encodeWavFromFloat32,
  formatDuration,
  parseImportedTextFile,
  processSpeedAndPitch,
} from './utils/audioProcessor';
import {apiUrl} from './utils/api';
import {
  clearAllHistory,
  deleteHistoryItem,
  getAllHistory,
  sanitizeFilename,
  saveHistoryItem,
  triggerAudioDownload,
  type HistoryRecord,
} from './utils/historyStore';
import {
  exportProjectToJsonFile,
  isVoiceLabProjectJson,
  parseProjectJson,
  type VoiceLabProjectSettings,
} from './utils/projectStore';

const FEMALE_VOICE_TOKENS = [
  'sofia', 'sofía', 'sophia', 'carmen', 'camila', 'valentina', 'mariana', 'valeria',
  'lucia', 'lucía', 'elena', 'claire', 'camille', 'helena', 'laura', 'sabina',
  'monica', 'mónica', 'paulina', 'dalia', 'paloma', 'francisca', 'salome',
  'salomé', 'maria', 'maría', 'andrea', 'conchita', 'penelope', 'penélope',
  'lupe', 'mia', 'mía', 'catalina', 'ximena', 'elvira', 'estrella', 'triana',
  'vera', 'abril', 'lia', 'lía', 'isabela', 'isabella', 'fernanda', 'gabriela',
  'paola', 'victoria', 'marisol', 'angela', 'ángela', 'rosa', 'clara', 'ana',
  'sara', 'lola', 'zira', 'hazel', 'susan', 'samantha', 'karen', 'serena',
  'kate', 'libby', 'sonia', 'jenny', 'aria', 'emma', 'olivia', 'ava', 'denise',
  'eloise', 'éloïse', 'thalita', 'aurora', 'nadia', 'beatriz', 'giulia', 'alice',
  'hannah', 'katja', 'ines', 'inês', 'haruka', 'kyoko', 'sunhi', 'heami', 'elsa',
  'female', 'mujer', 'femenin',
];

const MALE_VOICE_TOKENS = [
  'alejandro', 'javier', 'mateo', 'tomas', 'tomás', 'diego', 'sebastian',
  'sebastián', 'marcus', 'lucas', 'pablo', 'jorge', 'raul', 'raúl', 'alvaro',
  'álvaro', 'eloy', 'enrique', 'miguel', 'juan', 'carlos', 'andres', 'andrés',
  'gonzalo', 'emilio', 'antonio', 'sergio', 'manuel', 'fernando', 'david',
  'mark', 'george', 'daniel', 'ryan', 'guy', 'christopher', 'eric', 'brian',
  'liam', 'arnau', 'nil', 'teo', 'ramon', 'ramón', 'santiago', 'rodrigo',
  'gerardo', 'salomon', 'salomón', 'alberto', 'ivan', 'iván', 'henri',
  'jerome', 'jérôme', 'fabio', 'rafael', 'joaquin', 'joaquín', 'bruno', 'hector',
  'héctor', 'enzo', 'lorenzo', 'cosimo', 'lukas', 'stefan', 'otoya', 'minho',
  'injoon', 'male', 'hombre', 'masculin',
];

function detectBrowserVoiceGender(
  name: string,
): 'Femenina' | 'Masculina' | 'unknown' {
  const lower = name.toLowerCase();
  const words = lower.split(/[^a-záéíóúüñç]+/).filter(Boolean);
  for (const token of FEMALE_VOICE_TOKENS) {
    if (words.includes(token)) return 'Femenina';
  }
  for (const token of MALE_VOICE_TOKENS) {
    if (words.includes(token)) return 'Masculina';
  }
  if (lower.includes('google español') && !lower.includes('estados unidos')) {
    return 'Femenina';
  }
  return 'unknown';
}

type ActiveTab = 'studio' | 'voices' | 'history';

const MAX_CHARS = 12000;

interface RawSynthesisBuffer {
  samples: Float32Array;
  sampleRate: number;
  text: string;
  voiceId: string;
  styleId: string;
}

interface PreviewParamsSnapshot {
  engine: 'neural' | 'system';
  text: string;
  voiceId: string;
  systemVoiceURI: string;
  styleId: string;
  speed: number;
  pitchSemitones: number;
}

function loadBrowserSystemVoices(): SystemVoiceItem[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const raw = window.speechSynthesis.getVoices();
  const mapped: SystemVoiceItem[] = raw.map((v) => {
    const langLower = v.lang.toLowerCase();
    const nameLower = v.name.toLowerCase();
    return {
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: v.localService,
      isSpanish: langLower.startsWith('es'),
      isNeuralHint:
        nameLower.includes('neural') ||
        nameLower.includes('natural') ||
        nameLower.includes('google') ||
        nameLower.includes('online') ||
        nameLower.includes('enhanced') ||
        nameLower.includes('premium'),
      gender: detectBrowserVoiceGender(v.name),
    };
  });

  // Sort Spanish voices first, then neural/natural voices, then alphabetical
  mapped.sort((a, b) => {
    if (a.isSpanish !== b.isSpanish) return a.isSpanish ? -1 : 1;
    if (a.isNeuralHint !== b.isNeuralHint) return a.isNeuralHint ? -1 : 1;
    return a.name.localeCompare(b.name, 'es');
  });

  return mapped;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('voicelab_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('voicelab_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');

  // Studio inputs
  const [title, setTitle] = useState('Intro de podcast');
  const [text, setText] = useState(SAMPLE_SCRIPTS[0].text);
  const [voiceEngine, setVoiceEngine] = useState<'neural' | 'system'>('neural');
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(VOICE_PRESETS[0].id);
  const [customVoiceEnabled, setCustomVoiceEnabled] = useState(false);
  const [customVoiceBase, setCustomVoiceBase] = useState<GeminiVoiceName>('Zephyr');
  const [customVoiceDirective, setCustomVoiceDirective] = useState(
    'Locutora de estudio cálida, pausada y expresiva, con dicción clara y ritmo de documental.',
  );
  const [voiceFilter, setVoiceFilter] = useState<
    | 'all'
    | 'spanish'
    | 'specialty'
    | 'neural-hd'
    | 'multilingual'
    | 'female'
    | 'male'
    | 'favorites'
  >('spanish');
  const [systemVoiceFilter, setSystemVoiceFilter] = useState<
    'all' | 'spanish' | 'female' | 'male' | 'favorites'
  >('all');
  const [selectedStyleId, setSelectedStyleId] = useState<string>(STYLE_PRESETS[0].id);
  const [speed, setSpeed] = useState<number>(1.0);
  const [pitchSemitones, setPitchSemitones] = useState<number>(0);
  const [format, setFormat] = useState<AudioFormat>('mp3');

  // Favorite voices persistence
  const [favoriteVoiceIds, setFavoriteVoiceIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem('voicelab_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('voicelab_favorites', JSON.stringify(favoriteVoiceIds));
    } catch {}
  }, [favoriteVoiceIds]);

  const toggleFavoriteVoice = (voiceId: string) => {
    setFavoriteVoiceIds((prev) =>
      prev.includes(voiceId) ? prev.filter((id) => id !== voiceId) : [...prev, voiceId],
    );
  };

  // Backend availability detection (supports full-stack Node.js AND static GitHub Pages)
  const [hasBackend, setHasBackend] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/health'))
      .then((res) => {
        const ct = res.headers.get('content-type') ?? '';
        if (active) setHasBackend(res.ok && ct.includes('application/json'));
      })
      .catch(() => {
        if (active) setHasBackend(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Browser/OS System voices
  const [systemVoices, setSystemVoices] = useState<SystemVoiceItem[]>([]);
  const [selectedSystemVoiceURI, setSelectedSystemVoiceURI] = useState<string>('');
  const [playingSystemURI, setPlayingSystemURI] = useState<string | null>(null);
  const [isPlayingSystemPreview, setIsPlayingSystemPreview] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      const list = loadBrowserSystemVoices();
      setSystemVoices(list);
      setSelectedSystemVoiceURI((prev) => prev || list[0]?.voiceURI || '');
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  // File import / extraction / notices
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const projectFileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isExtractingFile, setIsExtractingFile] = useState(false);
  const [editorNotice, setEditorNotice] = useState<string | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);

  // Voice sample auditioning (Neural)
  const sampleCacheRef = useRef<Map<string, Blob>>(new Map());
  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const sampleUrlRef = useRef<string | null>(null);
  const [playingSampleId, setPlayingSampleId] = useState<string | null>(null);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);

  // Synthesis & Preview state
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [rawSynthesis, setRawSynthesis] = useState<RawSynthesisBuffer | null>(null);
  const [processedSamples, setProcessedSamples] = useState<Float32Array | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewPeaks, setPreviewPeaks] = useState<number[]>([]);
  const [previewDuration, setPreviewDuration] = useState(0);
  const [savedSignature, setSavedSignature] = useState<string | null>(null);
  const [lastPreviewParams, setLastPreviewParams] =
    useState<PreviewParamsSnapshot | null>(null);
  const [autoPlayTrigger, setAutoPlayTrigger] = useState(0);
  const dspKeyRef = useRef<string | null>(null);

  // History state
  const [historyItems, setHistoryItems] = useState<HistoryRecord[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  useEffect(() => {
    let active = true;
    getAllHistory().then((items) => {
      if (active) {
        setHistoryItems(items);
        setIsLoadingHistory(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (sampleAudioRef.current) sampleAudioRef.current.pause();
      if (sampleUrlRef.current) URL.revokeObjectURL(sampleUrlRef.current);
    };
  }, []);

  const selectedVoice = useMemo(
    () => VOICE_PRESETS.find((v) => v.id === selectedVoiceId) ?? VOICE_PRESETS[0],
    [selectedVoiceId],
  );

  const effectiveNeuralVoice = useMemo<VoicePreset>(() => {
    if (!customVoiceEnabled) return selectedVoice;
    const baseInfo =
      GEMINI_BASE_VOICES.find((b) => b.id === customVoiceBase) ?? GEMINI_BASE_VOICES[0];
    const cleanDirective =
      customVoiceDirective.trim() ||
      'Voz neuronal de estudio personalizada, clara y expresiva.';
    return {
      id: `custom:${customVoiceBase}:${cleanDirective}`,
      name: `Personalizada (${baseInfo.label})`,
      geminiVoice: baseInfo.id,
      engineTier: 'pro',
      engineLabel: 'Neuronal HD',
      region: 'Diseño de voz',
      langCode: 'es-ES',
      category: 'spanish',
      gender: baseInfo.gender,
      toneDescriptor: cleanDirective,
      styleDirective: cleanDirective,
      sampleText:
        'Hola, esta es una muestra de tu voz personalizada diseñada en VoiceLab-studio.',
    };
  }, [customVoiceEnabled, customVoiceBase, customVoiceDirective, selectedVoice]);

  const selectedSystemVoice = useMemo(
    () =>
      systemVoices.find((v) => v.voiceURI === selectedSystemVoiceURI) ??
      systemVoices[0],
    [systemVoices, selectedSystemVoiceURI],
  );

  const selectedStyle = useMemo(
    () => STYLE_PRESETS.find((s) => s.id === selectedStyleId) ?? STYLE_PRESETS[0],
    [selectedStyleId],
  );

  const filteredVoices = useMemo(
    () =>
      VOICE_PRESETS.filter((v) => {
        if (voiceFilter === 'spanish') return v.category === 'spanish';
        if (voiceFilter === 'specialty') return Boolean(v.isSpecialty);
        if (voiceFilter === 'multilingual') return v.category === 'multilingual';
        if (voiceFilter === 'neural-hd') return v.engineTier === 'pro';
        if (voiceFilter === 'female') return v.gender === 'Femenina';
        if (voiceFilter === 'male') return v.gender === 'Masculina';
        if (voiceFilter === 'favorites') return favoriteVoiceIds.includes(v.id);
        return true;
      }),
    [voiceFilter, favoriteVoiceIds],
  );

  const filteredSystemVoices = useMemo(
    () =>
      systemVoices.filter((sv) => {
        if (systemVoiceFilter === 'spanish') return sv.isSpanish;
        if (systemVoiceFilter === 'female') return sv.gender === 'Femenina';
        if (systemVoiceFilter === 'male') return sv.gender === 'Masculina';
        if (systemVoiceFilter === 'favorites') return favoriteVoiceIds.includes(sv.voiceURI);
        return true;
      }),
    [systemVoices, systemVoiceFilter, favoriteVoiceIds],
  );

  const neuralFavoriteCount = useMemo(
    () => VOICE_PRESETS.filter((v) => favoriteVoiceIds.includes(v.id)).length,
    [favoriteVoiceIds],
  );

  const systemFavoriteCount = useMemo(
    () => systemVoices.filter((sv) => favoriteVoiceIds.includes(sv.voiceURI)).length,
    [systemVoices, favoriteVoiceIds],
  );

  const charCount = text.length;
  const wordCount = useMemo(() => {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [text]);

  const estimatedDurationSec = useMemo(() => {
    if (wordCount === 0) return 0;
    return Math.max(1, Math.round(((wordCount / 145) * 60) / speed));
  }, [wordCount, speed]);

  const currentSignature = useMemo(() => {
    if (!rawSynthesis) return null;
    return `${rawSynthesis.text.length}:${rawSynthesis.voiceId}:${rawSynthesis.styleId}:${speed.toFixed(2)}:${pitchSemitones}:${format}`;
  }, [rawSynthesis, speed, pitchSemitones, format]);

  const isSavedToHistory = Boolean(
    currentSignature && savedSignature === currentSignature,
  );

  const isPreviewStale = Boolean(
    lastPreviewParams &&
      (lastPreviewParams.engine !== voiceEngine ||
        lastPreviewParams.text !== text.trim() ||
        (voiceEngine === 'neural' &&
          (lastPreviewParams.voiceId !== effectiveNeuralVoice.id ||
            lastPreviewParams.styleId !== selectedStyleId)) ||
        (voiceEngine === 'system' &&
          lastPreviewParams.systemVoiceURI !== selectedSystemVoiceURI) ||
        Math.abs(lastPreviewParams.speed - speed) > 0.005 ||
        lastPreviewParams.pitchSemitones !== pitchSemitones),
  );

  useEffect(() => {
    if (!rawSynthesis) {
      dspKeyRef.current = null;
      setProcessedSamples(null);
      setPreviewBlob(null);
      setPreviewPeaks([]);
      setPreviewDuration(0);
      return;
    }

    const key = `${rawSynthesis.text}:${rawSynthesis.voiceId}:${rawSynthesis.styleId}:${speed.toFixed(2)}:${pitchSemitones}`;
    if (dspKeyRef.current === key) {
      return;
    }

    const timer = window.setTimeout(() => {
      const processed = processSpeedAndPitch(
        rawSynthesis.samples,
        speed,
        pitchSemitones,
      );
      const wavBlob = encodeWavFromFloat32(processed, rawSynthesis.sampleRate);
      const peaks = computeWaveformPeaks(processed, 72);
      const duration = processed.length / rawSynthesis.sampleRate;

      dspKeyRef.current = key;
      setProcessedSamples(processed);
      setPreviewBlob(wavBlob);
      setPreviewPeaks(peaks);
      setPreviewDuration(duration);
    }, 50);

    return () => window.clearTimeout(timer);
  }, [rawSynthesis, speed, pitchSemitones]);

  const stopAllSamples = useCallback(() => {
    if (sampleAudioRef.current) {
      sampleAudioRef.current.pause();
      sampleAudioRef.current = null;
    }
    if (sampleUrlRef.current) {
      URL.revokeObjectURL(sampleUrlRef.current);
      sampleUrlRef.current = null;
    }
    setPlayingSampleId(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingSystemURI(null);
    setIsPlayingSystemPreview(false);
  }, []);

  const findMatchingBrowserVoice = useCallback(
    (
      preset: VoicePreset,
    ): {voice: SpeechSynthesisVoice | undefined; genderMatched: boolean} => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return {voice: undefined, genderMatched: false};
      }
      const all = window.speechSynthesis.getVoices();
      if (all.length === 0) return {voice: undefined, genderMatched: false};

      const targetLang = preset.langCode.toLowerCase();
      const baseLang = targetLang.split('-')[0];

      let bestVoice: SpeechSynthesisVoice = all[0];
      let bestScore = -Infinity;
      let bestGenderMatched = false;

      for (const candidate of all) {
        const candLang = candidate.lang.toLowerCase();
        const candGender = detectBrowserVoiceGender(candidate.name);
        const nameLower = candidate.name.toLowerCase();

        let score = 0;
        if (candLang === targetLang) {
          score += 120;
        } else if (candLang.startsWith(`${baseLang}-`) || candLang === baseLang) {
          score += 80;
        } else if (candLang.startsWith('es') && baseLang === 'es') {
          score += 65;
        } else if (candLang.startsWith('es')) {
          score += 20;
        }

        let genderMatched = false;
        if (candGender === preset.gender) {
          score += 300;
          genderMatched = true;
        } else if (candGender !== 'unknown') {
          score -= 300;
        }

        if (
          nameLower.includes('neural') ||
          nameLower.includes('natural') ||
          nameLower.includes('online')
        ) {
          score += 25;
        }

        if (score > bestScore) {
          bestScore = score;
          bestVoice = candidate;
          bestGenderMatched = genderMatched;
        }
      }

      return {voice: bestVoice, genderMatched: bestGenderMatched};
    },
    [],
  );

  const speakPresetWithBrowserVoice = useCallback(
    (spokenText: string, preset: VoicePreset, mode: 'sample' | 'preview') => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSampleError('Tu navegador no admite síntesis de voz local.');
        return;
      }

      const wasSpeaking =
        window.speechSynthesis.speaking || window.speechSynthesis.pending;
      stopAllSamples();

      const startSpeech = () => {
        const {voice: matched, genderMatched} = findMatchingBrowserVoice(preset);
        const utterance = new SpeechSynthesisUtterance(spokenText);
        if (matched) {
          utterance.voice = matched;
          utterance.lang = matched.lang;
        } else {
          utterance.lang = preset.langCode;
        }

        const matchedGender = matched
          ? detectBrowserVoiceGender(matched.name)
          : 'unknown';
        // Apply pitch offset only when the OS lacks a voice of the requested gender
        let genderPitchOffset = 0;
        if (!genderMatched) {
          if (preset.gender === 'Masculina' && matchedGender !== 'Masculina') {
            genderPitchOffset = -0.24;
          } else if (preset.gender === 'Femenina' && matchedGender === 'Masculina') {
            genderPitchOffset = 0.24;
          }
        }

        utterance.rate = mode === 'preview' ? Math.max(0.5, Math.min(2, speed)) : 1.0;
        utterance.pitch =
          mode === 'preview'
            ? Math.max(
                0.25,
                Math.min(2, 1 + pitchSemitones * 0.11 + genderPitchOffset),
              )
            : Math.max(0.25, Math.min(2, 1 + genderPitchOffset));

        utterance.onend = () => {
          setPlayingSampleId(null);
          setIsPlayingSystemPreview(false);
        };
        utterance.onerror = () => {
          setPlayingSampleId(null);
          setIsPlayingSystemPreview(false);
        };

        if (mode === 'sample') {
          setPlayingSampleId(preset.id);
        } else {
          setIsPlayingSystemPreview(true);
          setLastPreviewParams({
            engine: 'neural',
            text: spokenText,
            voiceId: preset.id,
            systemVoiceURI: selectedSystemVoiceURI,
            styleId: selectedStyleId,
            speed,
            pitchSemitones,
          });
        }

        window.speechSynthesis.speak(utterance);
      };

      if (wasSpeaking) {
        window.setTimeout(startSpeech, 40);
      } else {
        startSpeech();
      }
    },
    [
      findMatchingBrowserVoice,
      pitchSemitones,
      selectedStyleId,
      selectedSystemVoiceURI,
      speed,
      stopAllSamples,
    ],
  );

  const handlePlayVoiceSample = async (voice: VoicePreset) => {
    setSampleError(null);

    if (playingSampleId === voice.id) {
      stopAllSamples();
      return;
    }

    stopAllSamples();

    if (hasBackend === false) {
      speakPresetWithBrowserVoice(voice.sampleText, voice, 'sample');
      return;
    }

    try {
      let blob = sampleCacheRef.current.get(voice.id);
      if (!blob) {
        setLoadingSampleId(voice.id);
        const response = await fetch(apiUrl('/api/tts'), {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            text: voice.sampleText,
            voiceName: voice.geminiVoice,
            style: voice.styleDirective,
            modelTier: voice.engineTier,
          }),
        });
        const contentType = response.headers.get('content-type') ?? '';
        if (response.status === 404 || !contentType.includes('application/json')) {
          setHasBackend(false);
          setLoadingSampleId(null);
          speakPresetWithBrowserVoice(voice.sampleText, voice, 'sample');
          return;
        }
        const data = await response.json();
        if (!response.ok || !data.audioBase64) {
          throw new Error(data.error || 'No se pudo cargar la muestra de voz.');
        }
        const wavBytes = base64ToUint8Array(data.audioBase64);
        blob = new Blob([new Uint8Array(wavBytes)], {type: 'audio/wav'});
        sampleCacheRef.current.set(voice.id, blob);
      }

      const url = URL.createObjectURL(blob);
      sampleUrlRef.current = url;
      const audio = new Audio(url);
      sampleAudioRef.current = audio;
      audio.onended = () => {
        setPlayingSampleId(null);
      };
      await audio.play();
      setPlayingSampleId(voice.id);
    } catch (err) {
      setSampleError(
        err instanceof Error ? err.message : 'Error al reproducir muestra de voz.',
      );
      stopAllSamples();
    } finally {
      setLoadingSampleId(null);
    }
  };

  const speakWithSystemVoice = (
    spokenText: string,
    voiceURI: string,
    mode: 'sample' | 'preview',
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSampleError('Tu navegador no admite síntesis de voz del sistema.');
      return;
    }

    if (
      (mode === 'sample' && playingSystemURI === voiceURI) ||
      (mode === 'preview' && isPlayingSystemPreview)
    ) {
      stopAllSamples();
      return;
    }

    const wasSpeaking =
      window.speechSynthesis.speaking || window.speechSynthesis.pending;
    stopAllSamples();

    const startSpeech = () => {
      const nativeVoices = window.speechSynthesis.getVoices();
      const targetVoice = nativeVoices.find((v) => v.voiceURI === voiceURI);
      const utterance = new SpeechSynthesisUtterance(spokenText);
      if (targetVoice) {
        utterance.voice = targetVoice;
        utterance.lang = targetVoice.lang;
      } else {
        utterance.lang = 'es-ES';
      }
      utterance.rate = Math.max(0.5, Math.min(2, speed));
      utterance.pitch = Math.max(0.25, Math.min(2, 1 + pitchSemitones * 0.11));

      utterance.onend = () => {
        setPlayingSystemURI(null);
        setIsPlayingSystemPreview(false);
      };
      utterance.onerror = () => {
        setPlayingSystemURI(null);
        setIsPlayingSystemPreview(false);
      };

      if (mode === 'sample') {
        setPlayingSystemURI(voiceURI);
      } else {
        setIsPlayingSystemPreview(true);
        setLastPreviewParams({
          engine: 'system',
          text: spokenText,
          voiceId: selectedVoiceId,
          systemVoiceURI: voiceURI,
          styleId: selectedStyleId,
          speed,
          pitchSemitones,
        });
      }

      window.speechSynthesis.speak(utterance);
    };

    if (wasSpeaking) {
      window.setTimeout(startSpeech, 40);
    } else {
      startSpeech();
    }
  };

  const handlePlaySystemSample = (sv: SystemVoiceItem) => {
    const sampleLine = sv.isSpanish
      ? `Hola, soy ${sv.name}. Esta es una muestra de voz del sistema lista para previsualizar en VoiceLab-studio.`
      : `Hello, this is ${sv.name}, an available system voice in VoiceLab-studio.`;
    speakWithSystemVoice(sampleLine, sv.voiceURI, 'sample');
  };

  const handleToggleSystemPreview = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setPreviewError('Escribe o importa texto antes de escuchar la vista previa.');
      return;
    }
    setPreviewError(null);

    if (voiceEngine === 'neural') {
      if (isPlayingSystemPreview) {
        stopAllSamples();
      } else {
        speakPresetWithBrowserVoice(trimmed, effectiveNeuralVoice, 'preview');
      }
      return;
    }

    if (!selectedSystemVoice) {
      setSampleError('No hay voces del sistema disponibles.');
      return;
    }
    speakWithSystemVoice(trimmed, selectedSystemVoice.voiceURI, 'preview');
  };

  const handleGeneratePreview = async (autoPlay = false) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setPreviewError('Escribe, pega o importa texto antes de generar la vista previa.');
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setPreviewError(
        `El texto excede el máximo de ${MAX_CHARS.toLocaleString('es-ES')} caracteres.`,
      );
      return;
    }

    if (voiceEngine === 'system') {
      if (!selectedSystemVoice) {
        setSampleError('No hay voces del sistema disponibles.');
        return;
      }
      if (isPlayingSystemPreview && !autoPlay) {
        stopAllSamples();
      } else {
        if (isPlayingSystemPreview) stopAllSamples();
        speakWithSystemVoice(trimmed, selectedSystemVoice.voiceURI, 'preview');
      }
      return;
    }

    if (hasBackend === false) {
      setPreviewError(null);
      if (isPlayingSystemPreview && !autoPlay) {
        stopAllSamples();
      } else {
        if (isPlayingSystemPreview) stopAllSamples();
        speakPresetWithBrowserVoice(trimmed, effectiveNeuralVoice, 'preview');
      }
      return;
    }

    stopAllSamples();
    setPreviewError(null);
    setIsGenerating(true);
    setSavedSignature(null);

    try {
      const combinedStyle = `${effectiveNeuralVoice.styleDirective} ${selectedStyle.directive}`.trim();
      const response = await fetch(apiUrl('/api/tts'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          text: trimmed,
          voiceName: effectiveNeuralVoice.geminiVoice,
          style: combinedStyle,
          modelTier: effectiveNeuralVoice.engineTier,
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (response.status === 404 || !contentType.includes('application/json')) {
        setHasBackend(false);
        setIsGenerating(false);
        speakPresetWithBrowserVoice(trimmed, effectiveNeuralVoice, 'preview');
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.audioBase64) {
        throw new Error(data.error || 'No se pudo sintetizar el audio.');
      }

      const wavBytes = base64ToUint8Array(data.audioBase64);
      const decoded = decodeWavBytes(wavBytes);
      const nextRaw: RawSynthesisBuffer = {
        samples: decoded.samples,
        sampleRate: decoded.sampleRate,
        text: trimmed,
        voiceId: effectiveNeuralVoice.id,
        styleId: selectedStyle.id,
      };
      const processed = processSpeedAndPitch(decoded.samples, speed, pitchSemitones);
      const wavBlob = encodeWavFromFloat32(processed, decoded.sampleRate);
      const peaks = computeWaveformPeaks(processed, 72);
      const duration = processed.length / decoded.sampleRate;

      const key = `${trimmed}:${effectiveNeuralVoice.id}:${selectedStyle.id}:${speed.toFixed(2)}:${pitchSemitones}`;
      dspKeyRef.current = key;
      setRawSynthesis(nextRaw);
      setProcessedSamples(processed);
      setPreviewBlob(wavBlob);
      setPreviewPeaks(peaks);
      setPreviewDuration(duration);
      setLastPreviewParams({
        engine: 'neural',
        text: trimmed,
        voiceId: effectiveNeuralVoice.id,
        systemVoiceURI: selectedSystemVoiceURI,
        styleId: selectedStyle.id,
        speed,
        pitchSemitones,
      });
      if (autoPlay) {
        setAutoPlayTrigger((c) => c + 1);
      }
    } catch (err) {
      setPreviewError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al generar la vista previa.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdatePreview = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setPreviewError('Escribe, pega o importa texto antes de actualizar la vista previa.');
      return;
    }

    if (voiceEngine === 'system' || hasBackend === false) {
      stopAllSamples();
      window.setTimeout(() => {
        if (voiceEngine === 'system' && selectedSystemVoice) {
          speakWithSystemVoice(trimmed, selectedSystemVoice.voiceURI, 'preview');
        } else {
          speakPresetWithBrowserVoice(trimmed, effectiveNeuralVoice, 'preview');
        }
      }, 50);
      return;
    }

    if (
      rawSynthesis &&
      rawSynthesis.text === trimmed &&
      rawSynthesis.voiceId === effectiveNeuralVoice.id &&
      rawSynthesis.styleId === selectedStyle.id
    ) {
      const key = `${trimmed}:${effectiveNeuralVoice.id}:${selectedStyle.id}:${speed.toFixed(2)}:${pitchSemitones}`;
      if (dspKeyRef.current !== key || !previewBlob) {
        const processed = processSpeedAndPitch(
          rawSynthesis.samples,
          speed,
          pitchSemitones,
        );
        const wavBlob = encodeWavFromFloat32(processed, rawSynthesis.sampleRate);
        const peaks = computeWaveformPeaks(processed, 72);
        const duration = processed.length / rawSynthesis.sampleRate;

        dspKeyRef.current = key;
        setProcessedSamples(processed);
        setPreviewBlob(wavBlob);
        setPreviewPeaks(peaks);
        setPreviewDuration(duration);
      }
      setLastPreviewParams({
        engine: 'neural',
        text: trimmed,
        voiceId: effectiveNeuralVoice.id,
        systemVoiceURI: selectedSystemVoiceURI,
        styleId: selectedStyle.id,
        speed,
        pitchSemitones,
      });
      setAutoPlayTrigger((c) => c + 1);
      return;
    }

    void handleGeneratePreview(true);
  };

  const buildOutputRecord = useCallback(async (): Promise<{
    blob: Blob;
    record: HistoryRecord;
  } | null> => {
    if (!rawSynthesis || !processedSamples) return null;

    const outputBlob =
      format === 'mp3'
        ? encodeMp3FromFloat32(processedSamples, rawSynthesis.sampleRate, 192)
        : encodeWavFromFloat32(processedSamples, rawSynthesis.sampleRate);

    const derivedTitle =
      title.trim() ||
      rawSynthesis.text.split(/\s+/).slice(0, 5).join(' ') ||
      'Audio VoiceLab-studio';

    const record: HistoryRecord = {
      id: crypto.randomUUID(),
      title: derivedTitle,
      text: rawSynthesis.text,
      voiceId: effectiveNeuralVoice.id,
      voiceName: effectiveNeuralVoice.name,
      voiceRegion: effectiveNeuralVoice.region,
      styleId: selectedStyle.id,
      speed,
      pitchSemitones,
      format,
      durationSec: processedSamples.length / rawSynthesis.sampleRate,
      fileSizeBytes: outputBlob.size,
      charCount: rawSynthesis.text.length,
      createdAt: Date.now(),
      audioBlob: outputBlob,
      peaks: previewPeaks,
    };

    return {blob: outputBlob, record};
  }, [
    rawSynthesis,
    processedSamples,
    format,
    title,
    effectiveNeuralVoice,
    selectedStyle,
    speed,
    pitchSemitones,
    previewPeaks,
  ]);

  const handleConfirmSave = async () => {
    if (isSavedToHistory) return;
    setIsExporting(true);
    try {
      const built = await buildOutputRecord();
      if (!built) return;
      await saveHistoryItem(built.record);
      setHistoryItems((prev) => [built.record, ...prev]);
      setSavedSignature(currentSignature);
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmDownload = async () => {
    setIsExporting(true);
    try {
      const built = await buildOutputRecord();
      if (!built) return;
      if (!isSavedToHistory) {
        await saveHistoryItem(built.record);
        setHistoryItems((prev) => [built.record, ...prev]);
        setSavedSignature(currentSignature);
      }
      const filename = `${sanitizeFilename(built.record.title)}.${built.record.format}`;
      triggerAudioDownload(built.blob, filename);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePasteText = async () => {
    setEditorNotice(null);
    setEditorError(null);
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const pasted = await navigator.clipboard.readText();
        if (pasted.trim()) {
          const clipped = pasted.slice(0, MAX_CHARS);
          setText(clipped);
          if (!title.trim() || title === 'Intro de podcast') {
            setTitle(clipped.trim().split(/\s+/).slice(0, 5).join(' '));
          }
          setEditorNotice('Texto pegado desde el portapapeles.');
          return;
        }
      }
      textareaRef.current?.focus();
      setEditorNotice('Usa Ctrl+V (o Cmd+V) dentro del cuadro de texto para pegar.');
    } catch {
      textareaRef.current?.focus();
      setEditorNotice('Usa Ctrl+V (o Cmd+V) dentro del cuadro de texto para pegar.');
    }
  };

  const applyImportedProject = (
    imported: VoiceLabProjectSettings,
    sourceLabel: string,
  ) => {
    stopAllSamples();
    setTitle(imported.title);
    setText(imported.text.slice(0, MAX_CHARS));
    setVoiceEngine(imported.voiceEngine);
    setSelectedVoiceId(imported.selectedVoiceId);
    setCustomVoiceEnabled(imported.customVoiceEnabled);
    setCustomVoiceBase(imported.customVoiceBase);
    if (imported.customVoiceDirective) {
      setCustomVoiceDirective(imported.customVoiceDirective);
    }
    setSelectedStyleId(imported.selectedStyleId);
    setSpeed(imported.speed);
    setPitchSemitones(imported.pitchSemitones);
    setFormat(imported.format);

    if (systemVoices.length > 0 && (imported.selectedSystemVoiceURI || imported.selectedSystemVoiceName)) {
      const matchedSystem =
        systemVoices.find((v) => v.voiceURI === imported.selectedSystemVoiceURI) ??
        systemVoices.find(
          (v) =>
            imported.selectedSystemVoiceName &&
            v.name.toLowerCase() === imported.selectedSystemVoiceName.toLowerCase(),
        );
      if (matchedSystem) {
        setSelectedSystemVoiceURI(matchedSystem.voiceURI);
      }
    }

    if (imported.favoriteVoiceIds && imported.favoriteVoiceIds.length > 0) {
      setFavoriteVoiceIds((prev) =>
        Array.from(new Set([...prev, ...imported.favoriteVoiceIds!])),
      );
    }

    setRawSynthesis(null);
    setProcessedSamples(null);
    setPreviewBlob(null);
    setPreviewPeaks([]);
    setPreviewDuration(0);
    setSavedSignature(null);
    setLastPreviewParams(null);
    setPreviewError(null);
    setEditorError(null);
    setEditorNotice(
      `Proyecto "${sourceLabel}" importado con todos sus ajustes (voz, estilo, velocidad ${imported.speed.toFixed(2)}x, tono ${imported.pitchSemitones > 0 ? `+${imported.pitchSemitones}` : imported.pitchSemitones} st y formato ${imported.format.toUpperCase()}).`,
    );
  };

  const handleSaveProject = () => {
    setEditorError(null);
    const filename = exportProjectToJsonFile({
      title,
      text,
      voiceEngine,
      selectedVoiceId,
      selectedSystemVoiceURI,
      selectedSystemVoiceName: selectedSystemVoice?.name,
      selectedStyleId,
      customVoiceEnabled,
      customVoiceBase,
      customVoiceDirective,
      speed,
      pitchSemitones,
      format,
      favoriteVoiceIds,
    });
    setEditorNotice(`Proyecto guardado con todos sus ajustes en "${filename}".`);
  };

  const handleImportProjectFile = async (file: File) => {
    setEditorNotice(null);
    setEditorError(null);
    setPreviewError(null);
    try {
      const raw = await file.text();
      const imported = parseProjectJson(raw);
      applyImportedProject(imported, file.name);
    } catch (err) {
      setEditorError(
        err instanceof Error
          ? err.message
          : 'No se pudo importar el proyecto JSON.',
      );
    }
  };

  const handleImportFile = async (file: File) => {
    setEditorNotice(null);
    setEditorError(null);
    setPreviewError(null);
    setIsExtractingFile(true);

    try {
      if (file.name.toLowerCase().endsWith('.json')) {
        const raw = await file.text();
        if (isVoiceLabProjectJson(raw)) {
          const imported = parseProjectJson(raw);
          applyImportedProject(imported, file.name);
          return;
        }
      }

      const parsed = await parseImportedTextFile(file);
      if (!parsed.text) {
        setEditorError('No se encontró texto legible dentro del archivo seleccionado.');
        return;
      }
      const truncated = parsed.text.length > MAX_CHARS;
      setText(parsed.text.slice(0, MAX_CHARS));
      setTitle(parsed.title);

      const details = [
        parsed.sourceFormat,
        parsed.extraInfo,
        `${Math.min(parsed.text.length, MAX_CHARS).toLocaleString('es-ES')} caracteres`,
      ]
        .filter(Boolean)
        .join(' · ');

      setEditorNotice(
        truncated
          ? `Texto extraído de "${file.name}" (${details}). Recortado al límite de ${MAX_CHARS.toLocaleString('es-ES')} caracteres.`
          : `Texto extraído automáticamente de "${file.name}" (${details}).`,
      );
    } catch (err) {
      setEditorError(
        err instanceof Error
          ? err.message
          : 'No se pudo extraer el texto del archivo. Usa .pdf, .docx, .txt, .md, .srt, .vtt, .html, .csv o .json.',
      );
    } finally {
      setIsExtractingFile(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleImportFile(file);
    }
  };

  const handleClearFields = () => {
    stopAllSamples();
    setTitle('');
    setText('');
    setSpeed(1.0);
    setPitchSemitones(0);
    setSelectedStyleId(STYLE_PRESETS[0].id);
    setRawSynthesis(null);
    setProcessedSamples(null);
    setPreviewBlob(null);
    setPreviewPeaks([]);
    setPreviewDuration(0);
    setSavedSignature(null);
    setLastPreviewParams(null);
    setPreviewError(null);
    setEditorError(null);
    setEditorNotice('Campos limpiados. Listo para ingresar o importar un nuevo texto.');
    textareaRef.current?.focus();
  };

  const handleDeleteHistory = async (id: string) => {
    await deleteHistoryItem(id);
    setHistoryItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = async () => {
    await clearAllHistory();
    setHistoryItems([]);
  };

  const handleLoadFromHistory = (item: HistoryRecord) => {
    setVoiceEngine('neural');
    setTitle(item.title);
    setText(item.text);
    if (item.voiceId.startsWith('custom:')) {
      const [, base, ...rest] = item.voiceId.split(':');
      setCustomVoiceEnabled(true);
      if (GEMINI_BASE_VOICES.some((b) => b.id === base)) {
        setCustomVoiceBase(base as GeminiVoiceName);
      }
      if (rest.length > 0) {
        setCustomVoiceDirective(rest.join(':'));
      }
    } else {
      setCustomVoiceEnabled(false);
      setSelectedVoiceId(item.voiceId);
    }
    setSelectedStyleId(item.styleId);
    setSpeed(item.speed);
    setPitchSemitones(item.pitchSemitones);
    setFormat(item.format);
    setActiveTab('studio');
    setEditorError(null);
    setEditorNotice(`Cargado "${item.title}" desde el historial.`);
  };

  return (
    <div className="min-h-screen bg-[#F3F5F9] text-slate-950 transition-colors duration-200 dark:bg-[#070B14] dark:text-slate-50">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-300/90 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#070B14]/95">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
          {/* Zone 1: Brand icon, single-line wordmark, and v1.2 */}
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-700 text-white dark:bg-indigo-500 dark:text-slate-950">
              <AudioLines className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-slate-50">
              VoiceLab-studio
            </span>
            <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
              v1.2
            </span>
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Navegación principal"
            className="flex items-center gap-5 sm:gap-8 overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`border-b-2 py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'studio'
                  ? 'border-indigo-700 text-slate-950 dark:border-indigo-400 dark:text-slate-50'
                  : 'border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
              }`}
            >
              Estudio
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('voices')}
              className={`border-b-2 py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'voices'
                  ? 'border-indigo-700 text-slate-950 dark:border-indigo-400 dark:text-slate-50'
                  : 'border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
              }`}
            >
              Voces
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`border-b-2 py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                activeTab === 'history'
                  ? 'border-indigo-700 text-slate-950 dark:border-indigo-400 dark:text-slate-50'
                  : 'border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
              }`}
            >
              {historyItems.length > 0
                ? `Historial (${historyItems.length})`
                : 'Historial'}
            </button>
          </nav>

          {/* Zone 3: Single primary theme button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Modo claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-indigo-700" />
                  <span className="hidden sm:inline">Modo oscuro</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {activeTab === 'studio' && (
          <div className="space-y-8">
            {/* Editorial intro header + Project JSON controls */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50 sm:text-3xl text-balance">
                  Estudio de conversión de texto a audio
                </h1>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                  Importa documentos (PDF, Word, texto o subtítulos), escribe o pega contenido, diseña o elige entre {VOICE_PRESETS.length} voces, guarda proyectos en JSON y descarga en MP3 o WAV.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:flex-col lg:items-end shrink-0">
                <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                  <span>Voz activa:</span>
                  <span className="font-semibold text-slate-950 dark:text-slate-50">
                    {voiceEngine === 'neural'
                      ? effectiveNeuralVoice.name
                      : selectedSystemVoice?.name || 'Sistema'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {voiceEngine === 'neural'
                      ? effectiveNeuralVoice.engineLabel
                      : 'Sistema'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={projectFileInputRef}
                    type="file"
                    accept=".json,.voicelab.json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void handleImportProjectFile(file);
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => projectFileInputRef.current?.click()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Importar proyecto
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveProject}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition-colors hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-900/70 whitespace-nowrap shrink-0"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Guardar proyecto
                  </button>
                </div>
              </div>
            </div>

            {/* Two-column studio workspace */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Text Input + Preview Dock */}
              <div className="space-y-6 lg:col-span-7">
                <section
                  aria-label="Editor de texto e importación de archivos"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDrop}
                  className={`relative rounded-xl border bg-white p-5 transition-colors dark:bg-slate-900 ${
                    isDraggingFile
                      ? 'border-indigo-600 ring-2 ring-indigo-600/25 dark:border-indigo-400'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {/* Top Input Toolbar */}
                  <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <FileText className="h-4 w-4 text-slate-600 dark:text-slate-300 shrink-0" />
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        aria-label="Nombre del archivo de salida"
                        placeholder="Nombre del archivo de salida..."
                        className="w-full min-w-0 bg-transparent text-sm font-semibold text-slate-950 placeholder:text-slate-500 focus:outline-none dark:text-slate-50 dark:placeholder:text-slate-400"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx,.txt,.md,.srt,.vtt,.html,.htm,.xml,.csv,.json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            void handleImportFile(file);
                          }
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        disabled={isExtractingFile}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition-colors hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 dark:hover:bg-indigo-900/70 whitespace-nowrap shrink-0"
                      >
                        {isExtractingFile ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        {isExtractingFile ? 'Extrayendo...' : 'Importar archivo'}
                      </button>

                      <button
                        type="button"
                        onClick={handlePasteText}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                      >
                        <ClipboardPaste className="h-3.5 w-3.5" />
                        Pegar
                      </button>

                      <button
                        type="button"
                        onClick={handleClearFields}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-300 whitespace-nowrap shrink-0"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                        Limpiar campos
                      </button>
                    </div>
                  </div>

                  {/* Quick Script Presets + Supported File Hint */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Ejemplos:
                      </span>
                      {SAMPLE_SCRIPTS.map((script) => (
                        <button
                          key={script.id}
                          type="button"
                          onClick={() => {
                            setTitle(script.title);
                            setText(script.text);
                            setEditorNotice(null);
                            setEditorError(null);
                            setPreviewError(null);
                          }}
                          className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                        >
                          {script.title}
                        </button>
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-600 dark:text-slate-400">
                      Arrastra o importa PDF, DOCX, TXT, MD, SRT, VTT, HTML
                    </span>
                  </div>

                  {/* Textarea */}
                  <div className="relative mt-3">
                    <textarea
                      ref={textareaRef}
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value.slice(0, MAX_CHARS));
                        if (previewError) setPreviewError(null);
                        if (editorError) setEditorError(null);
                      }}
                      rows={10}
                      placeholder="Escribe o pega aquí tu texto, o arrastra/importa un archivo PDF, DOCX, TXT, MD, SRT o VTT para extraer el texto automáticamente..."
                      aria-label="Texto para convertir a voz"
                      className="w-full resize-y rounded-lg border border-slate-300 bg-slate-50/70 p-4 text-[15px] leading-relaxed text-slate-950 placeholder:text-slate-500 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-50 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-950"
                    />

                    {isDraggingFile && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-indigo-100/90 dark:bg-indigo-950/90">
                        <p className="text-sm font-semibold text-indigo-900 dark:text-indigo-200">
                          Suelta el archivo para extraer su texto automáticamente
                        </p>
                      </div>
                    )}
                  </div>

                  {editorError && (
                    <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
                      {editorError}
                    </p>
                  )}

                  {editorNotice && !editorError && (
                    <p className="mt-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                      {editorNotice}
                    </p>
                  )}

                  {/* Footer metrics + Primary Action */}
                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-mono tabular-nums">
                        {charCount.toLocaleString('es-ES')} / {MAX_CHARS.toLocaleString('es-ES')} caracteres
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {wordCount.toLocaleString('es-ES')} palabras
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Est. {formatDuration(estimatedDurationSec)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleGeneratePreview(false)}
                      disabled={isGenerating || isExtractingFile || !text.trim()}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 whitespace-nowrap shrink-0"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generando vista previa...
                        </>
                      ) : voiceEngine === 'system' || hasBackend === false ? (
                        <>
                          <Play className="h-4 w-4" />
                          {isPlayingSystemPreview
                            ? 'Detener lectura'
                            : isPreviewStale
                              ? 'Actualizar vista previa'
                              : 'Escuchar vista previa'}
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          {isPreviewStale ? 'Actualizar vista previa' : 'Generar vista previa'}
                        </>
                      )}
                    </button>
                  </div>
                </section>

                {/* Preview & Confirm Section */}
                {isPreviewStale && !isGenerating && (
                  <div className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                      Has modificado el texto, la voz, la velocidad o el tono. Actualiza el previo para escuchar los cambios.
                    </p>
                    <button
                      type="button"
                      onClick={handleUpdatePreview}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Actualizar previo
                    </button>
                  </div>
                )}

                <AudioPreviewPlayer
                  isGenerating={isGenerating}
                  isExporting={isExporting}
                  previewBlob={previewBlob}
                  peaks={previewPeaks}
                  durationSec={previewDuration}
                  voiceName={effectiveNeuralVoice.name}
                  voiceRegion={effectiveNeuralVoice.region}
                  voiceEngineLabel={effectiveNeuralVoice.engineLabel}
                  speed={speed}
                  pitchSemitones={pitchSemitones}
                  format={format}
                  isSavedToHistory={isSavedToHistory}
                  errorMessage={previewError}
                  isSystemVoiceMode={voiceEngine === 'system'}
                  isStaticFallback={hasBackend === false && voiceEngine === 'neural'}
                  isPreviewStale={isPreviewStale}
                  autoPlayTrigger={autoPlayTrigger}
                  systemVoiceName={selectedSystemVoice?.name}
                  isPlayingSystemPreview={isPlayingSystemPreview}
                  onToggleSystemPreview={handleToggleSystemPreview}
                  onSwitchToNeural={() => setVoiceEngine('neural')}
                  onConfirmSave={handleConfirmSave}
                  onConfirmDownload={handleConfirmDownload}
                  onRegenerate={() => void handleGeneratePreview(true)}
                  onUpdatePreview={handleUpdatePreview}
                />
              </div>

              {/* Right Column: Voices + Speed/Pitch/Format Controls */}
              <div className="space-y-6 lg:col-span-5">
                {/* Voice Selection Panel */}
                <section
                  aria-label="Selección de voz"
                  className="rounded-xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                      Variedad de voces disponibles
                    </h2>

                    <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceEngine('neural');
                          setCustomVoiceEnabled(false);
                        }}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          voiceEngine === 'neural' && !customVoiceEnabled
                            ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-950 dark:text-slate-50'
                            : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
                        }`}
                      >
                        Neuronales ({VOICE_PRESETS.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceEngine('neural');
                          setCustomVoiceEnabled(true);
                        }}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          voiceEngine === 'neural' && customVoiceEnabled
                            ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-950 dark:text-slate-50'
                            : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
                        }`}
                      >
                        Personalizada
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceEngine('system');
                          setCustomVoiceEnabled(false);
                        }}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          voiceEngine === 'system'
                            ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-950 dark:text-slate-50'
                            : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-50'
                        }`}
                      >
                        Sistema ({systemVoices.length})
                      </button>
                    </div>
                  </div>

                  {voiceEngine === 'neural' && !customVoiceEnabled ? (
                    <>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            {id: 'all', label: 'Todas'},
                            {id: 'spanish', label: 'Español'},
                            {id: 'specialty', label: 'Temáticas'},
                            {id: 'female', label: 'Femeninas'},
                            {id: 'male', label: 'Masculinas'},
                            {id: 'favorites', label: `Favoritas (${neuralFavoriteCount})`},
                            {id: 'neural-hd', label: 'Neuronal HD'},
                            {id: 'multilingual', label: 'Multilingüe'},
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setVoiceFilter(tab.id)}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              voiceFilter === tab.id
                                ? 'bg-indigo-700 text-white dark:bg-indigo-500 dark:text-slate-950'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {sampleError && (
                        <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">
                          {sampleError}
                        </p>
                      )}

                      <div className="mt-3 max-h-[320px] divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-300 dark:divide-slate-800 dark:border-slate-700">
                        {filteredVoices.length === 0 ? (
                          <div className="px-4 py-8 text-center text-xs text-slate-600 dark:text-slate-400">
                            {voiceFilter === 'favorites'
                              ? 'Aún no has marcado voces favoritas. Toca la estrella en cualquier voz para guardarla aquí.'
                              : 'No hay voces que coincidan con este filtro.'}
                          </div>
                        ) : (
                          filteredVoices.map((voice) => {
                            const active = voice.id === selectedVoiceId;
                            const isPlayingSample = playingSampleId === voice.id;
                            const isLoadingSample = loadingSampleId === voice.id;
                            const isFav = favoriteVoiceIds.includes(voice.id);

                            return (
                              <div
                                key={voice.id}
                                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
                                  active
                                    ? 'bg-indigo-50 dark:bg-indigo-950/45'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedVoiceId(voice.id)}
                                  className="min-w-0 flex-1 text-left focus-visible:outline-none"
                                >
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`text-sm font-semibold ${
                                        active
                                          ? 'text-indigo-800 dark:text-indigo-200'
                                          : 'text-slate-950 dark:text-slate-50'
                                      }`}
                                    >
                                      {voice.name}
                                    </span>
                                    <span className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                                      {voice.engineLabel}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 truncate text-xs text-slate-700 dark:text-slate-300">
                                    {voice.region} · {voice.gender} · {voice.toneDescriptor}
                                  </p>
                                </button>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleFavoriteVoice(voice.id)}
                                    aria-label={
                                      isFav
                                        ? `Quitar de favoritos a ${voice.name}`
                                        : `Agregar a favoritos a ${voice.name}`
                                    }
                                    className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-slate-300 bg-white text-amber-500 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
                                  >
                                    <Star
                                      className={`h-3.5 w-3.5 ${
                                        isFav
                                          ? 'fill-amber-400 text-amber-500'
                                          : 'text-slate-400 dark:text-slate-500'
                                      }`}
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => void handlePlayVoiceSample(voice)}
                                    disabled={isLoadingSample}
                                    aria-label={`Escuchar muestra de ${voice.name}`}
                                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                                  >
                                    {isLoadingSample ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : isPlayingSample ? (
                                      <Square className="h-3 w-3 fill-current text-indigo-700 dark:text-indigo-300" />
                                    ) : (
                                      <Volume2 className="h-3.5 w-3.5" />
                                    )}
                                    <span>{isPlayingSample ? 'Detener' : 'Muestra'}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Style Preset */}
                      <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                        <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Estilo de interpretación
                        </span>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {STYLE_PRESETS.map((style) => (
                            <button
                              key={style.id}
                              type="button"
                              onClick={() => setSelectedStyleId(style.id)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                selectedStyleId === style.id
                                  ? 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500 dark:text-slate-950'
                                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {style.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : voiceEngine === 'neural' && customVoiceEnabled ? (
                    <div className="mt-3 space-y-4">
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        Diseña una voz única desde cero eligiendo el timbre base y describiendo el acento, carácter, edad o emoción deseada.
                      </p>

                      <div>
                        <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Timbre base
                        </span>
                        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                          {GEMINI_BASE_VOICES.map((base) => {
                            const active = customVoiceBase === base.id;
                            return (
                              <button
                                key={base.id}
                                type="button"
                                onClick={() => setCustomVoiceBase(base.id)}
                                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                                  active
                                    ? 'border-indigo-700 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/50'
                                    : 'border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`text-xs font-semibold ${
                                      active
                                        ? 'text-indigo-800 dark:text-indigo-200'
                                        : 'text-slate-950 dark:text-slate-50'
                                    }`}
                                  >
                                    {base.label}
                                  </span>
                                  <span className="text-[11px] text-slate-600 dark:text-slate-300">
                                    {base.gender}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                                  {base.timbre}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="custom-voice-prompt"
                            className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                          >
                            Descripción de la voz personalizada
                          </label>
                          <button
                            type="button"
                            onClick={() => void handlePlayVoiceSample(effectiveNeuralVoice)}
                            disabled={loadingSampleId === effectiveNeuralVoice.id}
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                          >
                            {loadingSampleId === effectiveNeuralVoice.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : playingSampleId === effectiveNeuralVoice.id ? (
                              <Square className="h-3 w-3 fill-current text-indigo-700 dark:text-indigo-300" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {playingSampleId === effectiveNeuralVoice.id
                                ? 'Detener'
                                : 'Probar diseño'}
                            </span>
                          </button>
                        </div>

                        <textarea
                          id="custom-voice-prompt"
                          rows={3}
                          maxLength={320}
                          value={customVoiceDirective}
                          onChange={(e) => setCustomVoiceDirective(e.target.value)}
                          placeholder="Ej.: Locutor maduro con acento mexicano suave, tono misterioso de novela negra y pausas elegantes..."
                          className="mt-2 w-full resize-none rounded-lg border border-slate-300 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-950 placeholder:text-slate-500 focus:border-indigo-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-50 dark:placeholder:text-slate-400"
                        />

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {[
                            {
                              label: 'Radio nocturna',
                              base: 'Charon' as GeminiVoiceName,
                              prompt:
                                'Locutor nocturno de radio en español, timbre íntimo, grave, cálido y relajado.',
                            },
                            {
                              label: 'Cuento mágico',
                              base: 'Zephyr' as GeminiVoiceName,
                              prompt:
                                'Narradora dulce y teatral de cuentos fantásticos, con asombro y pausas encantadoras.',
                            },
                            {
                              label: 'Documental serio',
                              base: 'Fenrir' as GeminiVoiceName,
                              prompt:
                                'Voz masculina seria de documental histórico, pausada, sobria y con gran autoridad.',
                            },
                            {
                              label: 'Spot publicitario',
                              base: 'Kore' as GeminiVoiceName,
                              prompt:
                                'Locutora comercial brillante, dinámica, entusiasta y muy persuasiva en español neutro.',
                            },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                setCustomVoiceBase(preset.base);
                                setCustomVoiceDirective(preset.prompt);
                              }}
                              className="rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Style Preset */}
                      <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                        <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Estilo de interpretación
                        </span>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {STYLE_PRESETS.map((style) => (
                            <button
                              key={style.id}
                              type="button"
                              onClick={() => setSelectedStyleId(style.id)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                selectedStyleId === style.id
                                  ? 'border-indigo-700 bg-indigo-700 text-white dark:border-indigo-400 dark:bg-indigo-500 dark:text-slate-950'
                                  : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {style.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            {id: 'all', label: 'Todas'},
                            {id: 'spanish', label: 'Español'},
                            {id: 'female', label: 'Femeninas'},
                            {id: 'male', label: 'Masculinas'},
                            {id: 'favorites', label: `Favoritas (${systemFavoriteCount})`},
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setSystemVoiceFilter(tab.id)}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              systemVoiceFilter === tab.id
                                ? 'bg-indigo-700 text-white dark:bg-indigo-500 dark:text-slate-950'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {systemVoices.length === 0 ? (
                        <div className="rounded-lg border border-slate-300 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                          No se detectaron voces nativas en este navegador. Usa las voces Neuronales para generar y descargar MP3 o WAV.
                        </div>
                      ) : filteredSystemVoices.length === 0 ? (
                        <div className="rounded-lg border border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                          {systemVoiceFilter === 'favorites'
                            ? 'Aún no has marcado voces del sistema como favoritas.'
                            : 'No hay voces del sistema que coincidan con este filtro.'}
                        </div>
                      ) : (
                        <div className="max-h-[340px] divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-300 dark:divide-slate-800 dark:border-slate-700">
                          {filteredSystemVoices.map((sv) => {
                            const active = sv.voiceURI === selectedSystemVoiceURI;
                            const isPlaying = playingSystemURI === sv.voiceURI;
                            const isFav = favoriteVoiceIds.includes(sv.voiceURI);
                            return (
                              <div
                                key={sv.voiceURI}
                                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
                                  active
                                    ? 'bg-indigo-50 dark:bg-indigo-950/45'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => setSelectedSystemVoiceURI(sv.voiceURI)}
                                  className="min-w-0 flex-1 text-left focus-visible:outline-none"
                                >
                                  <p
                                    className={`truncate text-sm font-semibold ${
                                      active
                                        ? 'text-indigo-800 dark:text-indigo-200'
                                        : 'text-slate-950 dark:text-slate-50'
                                    }`}
                                  >
                                    {sv.name}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-slate-700 dark:text-slate-300">
                                    {sv.lang}
                                    {sv.gender !== 'unknown' ? ` · ${sv.gender}` : ''} ·{' '}
                                    {sv.isNeuralHint ? 'Neuronal / Natural' : 'Estándar'}
                                  </p>
                                </button>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleFavoriteVoice(sv.voiceURI)}
                                    aria-label={
                                      isFav
                                        ? `Quitar de favoritos a ${sv.name}`
                                        : `Agregar a favoritos a ${sv.name}`
                                    }
                                    className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-md border border-slate-300 bg-white text-amber-500 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
                                  >
                                    <Star
                                      className={`h-3.5 w-3.5 ${
                                        isFav
                                          ? 'fill-amber-400 text-amber-500'
                                          : 'text-slate-400 dark:text-slate-500'
                                      }`}
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handlePlaySystemSample(sv)}
                                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                                  >
                                    {isPlaying ? (
                                      <Square className="h-3 w-3 fill-current text-indigo-700 dark:text-indigo-300" />
                                    ) : (
                                      <Volume2 className="h-3.5 w-3.5" />
                                    )}
                                    <span>{isPlaying ? 'Detener' : 'Muestra'}</span>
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

                {/* Speed, Pitch & Format Panel */}
                <section
                  aria-label="Parámetros de síntesis y formato"
                  className="rounded-xl border border-slate-300 bg-white p-5 space-y-5 dark:border-slate-700 dark:bg-slate-900"
                >
                  <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                    Parámetros de audio y exportación
                  </h2>

                  {/* Speed Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="speed-slider"
                        className="font-semibold text-slate-800 dark:text-slate-200"
                      >
                        Velocidad de lectura
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold tabular-nums text-slate-950 dark:text-slate-50">
                          {speed.toFixed(2)}x
                        </span>
                        {Math.abs(speed - 1) > 0.01 && (
                          <button
                            type="button"
                            onClick={() => setSpeed(1.0)}
                            aria-label="Restablecer velocidad"
                            className="text-slate-600 hover:text-indigo-700 dark:text-slate-300 dark:hover:text-indigo-300"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      id="speed-slider"
                      type="range"
                      min={0.6}
                      max={1.6}
                      step={0.05}
                      value={speed}
                      onChange={(e) => setSpeed(parseFloat(e.target.value))}
                      className="studio-slider mt-2 w-full rounded-full"
                    />
                    <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                      <span>0.60x Lenta</span>
                      <span>1.00x Normal</span>
                      <span>1.60x Rápida</span>
                    </div>
                  </div>

                  {/* Pitch Slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="pitch-slider"
                        className="font-semibold text-slate-800 dark:text-slate-200"
                      >
                        Tono de la voz
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold tabular-nums text-slate-950 dark:text-slate-50">
                          {pitchSemitones > 0 ? `+${pitchSemitones}` : pitchSemitones} st
                        </span>
                        {pitchSemitones !== 0 && (
                          <button
                            type="button"
                            onClick={() => setPitchSemitones(0)}
                            aria-label="Restablecer tono"
                            className="text-slate-600 hover:text-indigo-700 dark:text-slate-300 dark:hover:text-indigo-300"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      id="pitch-slider"
                      type="range"
                      min={-6}
                      max={6}
                      step={1}
                      value={pitchSemitones}
                      onChange={(e) => setPitchSemitones(parseInt(e.target.value, 10))}
                      className="studio-slider mt-2 w-full rounded-full"
                    />
                    <div className="mt-1 flex justify-between font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
                      <span>-6 Grave</span>
                      <span>0 Neutral</span>
                      <span>+6 Agudo</span>
                    </div>
                  </div>

                  {/* Apply / Update Preview Button right below Speed & Pitch */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50">
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      {isPreviewStale
                        ? 'Ajustes modificados: actualiza el previo para aplicarlos.'
                        : 'Aplica velocidad y tono al previo de audio.'}
                    </span>
                    <button
                      type="button"
                      disabled={isGenerating || isExtractingFile || !text.trim()}
                      onClick={handleUpdatePreview}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 ${
                        isPreviewStale
                          ? 'bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                          : 'bg-indigo-700 text-white hover:bg-indigo-800 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400'
                      }`}
                    >
                      {isGenerating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5" />
                      )}
                      {lastPreviewParams ? 'Actualizar previo' : 'Generar previo'}
                    </button>
                  </div>

                  {/* Format Selector */}
                  <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Formato de archivo descargable
                    </span>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {(
                        [
                          {
                            id: 'mp3',
                            title: 'MP3',
                            desc: '192 kbps · Ligero',
                          },
                          {
                            id: 'wav',
                            title: 'WAV',
                            desc: '24 kHz PCM · Sin pérdida',
                          },
                        ] as const
                      ).map((opt) => {
                        const active = format === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFormat(opt.id)}
                            className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-indigo-700 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/50'
                                : 'border-slate-300 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800'
                            }`}
                          >
                            <span
                              className={`block font-mono text-sm font-semibold ${
                                active
                                  ? 'text-indigo-800 dark:text-indigo-200'
                                  : 'text-slate-950 dark:text-slate-100'
                              }`}
                            >
                              {opt.title}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-slate-600 dark:text-slate-300">
                              {opt.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* Compact Recent History Strip in Studio */}
            {historyItems.length > 0 && (
              <section
                aria-label="Conversiones recientes"
                className="rounded-xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                    <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-50">
                      Conversiones recientes
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300 whitespace-nowrap shrink-0"
                  >
                    Ver todo el historial
                  </button>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {historyItems.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-950 dark:text-slate-50">
                          {item.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <span>{item.voiceName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono uppercase">{item.format}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatDuration(item.durationSec)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadFromHistory(item)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                        >
                          <Play className="h-3 w-3" />
                          Cargar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            triggerAudioDownload(
                              item.audioBlob,
                              `${sanitizeFilename(item.title)}.${item.format}`,
                            )
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200 whitespace-nowrap shrink-0"
                        >
                          <Download className="h-3 w-3" />
                          Descargar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'voices' && (
          <VoiceCatalogView
            voices={VOICE_PRESETS}
            systemVoices={systemVoices}
            selectedEngine={voiceEngine}
            selectedVoiceId={selectedVoiceId}
            selectedSystemVoiceURI={selectedSystemVoiceURI}
            favoriteVoiceIds={favoriteVoiceIds}
            playingSampleId={playingSampleId}
            loadingSampleId={loadingSampleId}
            playingSystemURI={playingSystemURI}
            onPlaySample={(voice) => void handlePlayVoiceSample(voice)}
            onSelectAndUse={(voice) => {
              setVoiceEngine('neural');
              setCustomVoiceEnabled(false);
              setSelectedVoiceId(voice.id);
              setActiveTab('studio');
            }}
            onToggleFavorite={toggleFavoriteVoice}
            onPlaySystemSample={handlePlaySystemSample}
            onSelectSystemAndUse={(sv) => {
              setVoiceEngine('system');
              setCustomVoiceEnabled(false);
              setSelectedSystemVoiceURI(sv.voiceURI);
              setActiveTab('studio');
            }}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            items={historyItems}
            isLoading={isLoadingHistory}
            onDeleteItem={(id) => void handleDeleteHistory(id)}
            onClearAll={() => void handleClearHistory()}
            onLoadInStudio={handleLoadFromHistory}
            onGoToStudio={() => setActiveTab('studio')}
          />
        )}
      </main>
    </div>
  );
}

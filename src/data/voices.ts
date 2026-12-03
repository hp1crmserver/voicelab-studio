export type GeminiVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type AudioFormat = 'mp3' | 'wav';

export type VoiceEngineTier = 'lite' | 'pro';

export interface VoicePreset {
  id: string;
  name: string;
  geminiVoice: GeminiVoiceName;
  engineTier: VoiceEngineTier;
  engineLabel: 'Neuronal HD' | 'Neuronal Estándar';
  region: string;
  langCode: string;
  category: 'spanish' | 'multilingual';
  gender: 'Femenina' | 'Masculina';
  toneDescriptor: string;
  styleDirective: string;
  sampleText: string;
}

export interface SystemVoiceItem {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
  isSpanish: boolean;
  isNeuralHint: boolean;
  gender: 'Femenina' | 'Masculina' | 'unknown';
}

export interface StylePreset {
  id: string;
  label: string;
  directive: string;
}

export interface SampleScript {
  id: string;
  title: string;
  text: string;
}

export const VOICE_PRESETS: VoicePreset[] = [
  {
    id: 'es-es-sofia',
    name: 'Sofía',
    geminiVoice: 'Kore',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (España)',
    langCode: 'es-ES',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Clara, cálida y articulada',
    styleDirective:
      'Locutora nativa de España (castellano peninsular), dicción nítida, entonación natural y equilibrada.',
    sampleText:
      'Hola, soy Sofía. Esta es una muestra en castellano peninsular pensada para narraciones, presentaciones y guiones profesionales.',
  },
  {
    id: 'es-es-carmen',
    name: 'Carmen',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (España)',
    langCode: 'es-ES',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Expresiva, literaria y envolvente',
    styleDirective:
      'Actriz de voz neuronal española con timbre cálido, matices emocionales sutiles y ritmo de audiolibro de alta fidelidad.',
    sampleText:
      'Soy Carmen. Mi voz neuronal está diseñada para audiolibros, relatos y producciones que requieren gran expresividad y matiz.',
  },
  {
    id: 'es-es-alejandro',
    name: 'Alejandro',
    geminiVoice: 'Charon',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (España)',
    langCode: 'es-ES',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Grave e institucional',
    styleDirective:
      'Locutor masculino de España con timbre grave, pausado y autoritativo, ideal para documentales y comunicados.',
    sampleText:
      'Soy Alejandro. Cuando necesites una lectura sobria, profunda y con carácter documental, esta configuración te dará el mejor resultado.',
  },
  {
    id: 'es-es-javier',
    name: 'Javier',
    geminiVoice: 'Puck',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (España)',
    langCode: 'es-ES',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Cercano, ágil y de podcast',
    styleDirective:
      'Presentador español contemporáneo, tono conversacional de estudio de radio y podcast, respiración natural y ritmo fluido.',
    sampleText:
      'Qué tal, soy Javier. Si buscas una locución fresca y natural para tu podcast o canal divulgativo, podemos empezar ahora mismo.',
  },
  {
    id: 'es-mx-mateo',
    name: 'Mateo',
    geminiVoice: 'Puck',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (México)',
    langCode: 'es-MX',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Dinámico y expresivo',
    styleDirective:
      'Locutor nativo de México, acento mexicano natural y cercano, ritmo ágil y expresivo.',
    sampleText:
      'Qué tal, soy Mateo. Puedes ajustar mi velocidad y tono antes de exportar tu grabación final en formato MP3 o WAV.',
  },
  {
    id: 'es-mx-camila',
    name: 'Camila',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (México)',
    langCode: 'es-MX',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Luminosa, amable y comercial',
    styleDirective:
      'Locutora neuronal mexicana de estudio profesional, voz brillante y persuasiva, ideal para anuncios y tutoriales.',
    sampleText:
      'Hola, soy Camila. Con gusto doy vida a tus campañas, videos explicativos y mensajes de bienvenida con acento mexicano.',
  },
  {
    id: 'es-ar-valentina',
    name: 'Valentina',
    geminiVoice: 'Zephyr',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (Argentina)',
    langCode: 'es-AR',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Suave y narrativa',
    styleDirective:
      'Locutora nativa de Buenos Aires, acento rioplatense sutil y elegante, cadencia serena.',
    sampleText:
      'Hola, soy Valentina. Te acompaño en tus proyectos de audiolibros, podcasts y piezas editoriales con una entonación natural.',
  },
  {
    id: 'es-ar-tomas',
    name: 'Tomás',
    geminiVoice: 'Fenrir',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Argentina)',
    langCode: 'es-AR',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Cálido, editorial y profundo',
    styleDirective:
      'Locutor neuronal rioplatense de Buenos Aires, voz masculina templada y segura para crónicas, ensayos y narrativas.',
    sampleText:
      'Hola, soy Tomás. Esta voz neuronal combina calidez rioplatense con una dicción limpia para lecturas extensas.',
  },
  {
    id: 'es-co-diego',
    name: 'Diego',
    geminiVoice: 'Fenrir',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (Colombia)',
    langCode: 'es-CO',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Firme, amable y preciso',
    styleDirective:
      'Locutor nativo de Colombia (español bogotano neutro y amable), voz con presencia y claridad.',
    sampleText:
      'Hola, soy Diego. Esta voz ofrece una pronunciación pausada y precisa, ideal para cursos en línea y tutoriales.',
  },
  {
    id: 'es-co-mariana',
    name: 'Mariana',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Colombia)',
    langCode: 'es-CO',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Didáctica, amigable y nítida',
    styleDirective:
      'Locutora neuronal colombiana con entonación armónica y clara, excelente para módulos educativos y atención al cliente.',
    sampleText:
      'Hola, soy Mariana. Estoy lista para narrar tus guiones educativos o guías paso a paso con total claridad.',
  },
  {
    id: 'es-cl-sebastian',
    name: 'Sebastián',
    geminiVoice: 'Charon',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Chile)',
    langCode: 'es-CL',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Equilibrado, sobrio y técnico',
    styleDirective:
      'Locutor neuronal chileno con pronunciación cuidada y neutra, timbre medio-grave ideal para informes y reseñas técnicas.',
    sampleText:
      'Hola, soy Sebastián. Esta voz está calibrada para reportes ejecutivos, documentación técnica y cápsulas informativas.',
  },
  {
    id: 'es-pe-valeria',
    name: 'Valeria',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Perú)',
    langCode: 'es-PE',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Serena, pausada y cristalina',
    styleDirective:
      'Locutora neuronal de Lima, Perú, español andino-costeño limpio, ritmo pausado y articulación sumamente clara.',
    sampleText:
      'Hola, soy Valeria. Aporto un ritmo sereno y una pronunciación muy limpia para tus lecturas institucionales y culturales.',
  },
  {
    id: 'es-latam-lucia',
    name: 'Lucía',
    geminiVoice: 'Zephyr',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (Latam Neutro)',
    langCode: 'es-419',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Versátil y profesional',
    styleDirective:
      'Locutora en español latinoamericano neutro, estilo profesional de estudio, sin regionalismos marcados.',
    sampleText:
      'Bienvenidos. Soy Lucía y mi voz está pensada para contenidos informativos, asistentes y comunicaciones corporativas.',
  },
  {
    id: 'multi-elena',
    name: 'Elena',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Multilingüe (ES / EN)',
    langCode: 'es-ES',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Bilingüe y contemporánea',
    styleDirective:
      'Locutora neuronal bilingüe español-inglés con transición natural entre ambos idiomas y pronunciación cuidada.',
    sampleText:
      'Hola, soy Elena. Puedo leer textos que combinan español e inglés, como presentaciones de producto o podcasts de tecnología.',
  },
  {
    id: 'en-us-marcus',
    name: 'Marcus',
    geminiVoice: 'Charon',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Inglés (EE. UU.)',
    langCode: 'en-US',
    category: 'multilingual',
    gender: 'Masculina',
    toneDescriptor: 'Sereno y directo',
    styleDirective:
      'Native American English studio narrator, clear mid-low tone, measured pacing.',
    sampleText:
      'Hello, I am Marcus. Use this voice whenever your script requires clear, standard American English narration.',
  },
  {
    id: 'en-gb-claire',
    name: 'Claire',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Inglés (Reino Unido)',
    langCode: 'en-GB',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Refinada y editorial',
    styleDirective:
      'Native British English neural narrator (Received Pronunciation), refined, warm, and articulate.',
    sampleText:
      'Hello, I am Claire. Select this neural voice for crisp British English narration and documentary scripts.',
  },
  {
    id: 'pt-br-lucas',
    name: 'Lucas',
    geminiVoice: 'Puck',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Portugués (Brasil)',
    langCode: 'pt-BR',
    category: 'multilingual',
    gender: 'Masculina',
    toneDescriptor: 'Amigable y fluido',
    styleDirective:
      'Locutor neuronal nativo de portugués brasileño, dicción natural, cálida y dinámica.',
    sampleText:
      'Olá, eu sou o Lucas. Esta voz neural oferece uma narração natural e fluida em português para os seus projetos.',
  },
  {
    id: 'fr-fr-camille',
    name: 'Camille',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Francés (Francia)',
    langCode: 'fr-FR',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Elegante y nítida',
    styleDirective:
      'Voix neuronale française naturelle, diction claire et posée pour présentations et récits.',
    sampleText:
      'Bonjour, je suis Camille. Utilisez cette voix neuronale pour vos contenus éditoriaux et présentations en français.',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'natural',
    label: 'Natural',
    directive: 'Lectura natural, fluida y sin exageraciones.',
  },
  {
    id: 'narration',
    label: 'Narración',
    directive: 'Ritmo pausado de narración editorial o documental, con pausas claras en los puntos.',
  },
  {
    id: 'news',
    label: 'Informativo',
    directive: 'Estilo de locutor de noticias profesional, tono objetivo y articulación precisa.',
  },
  {
    id: 'commercial',
    label: 'Comercial',
    directive: 'Entonación entusiasta, energética y persuasiva.',
  },
  {
    id: 'warm',
    label: 'Conversacional',
    directive: 'Tono cercano, relajado y conversacional, como hablando frente a un micrófono de podcast.',
  },
];

export const SAMPLE_SCRIPTS: SampleScript[] = [
  {
    id: 'podcast',
    title: 'Intro de podcast',
    text: 'Bienvenidos a un nuevo episodio. Hoy vamos a descubrir cómo la síntesis de voz neuronal permite transformar cualquier documento o guion escrito en una narración clara, expresiva y lista para descargar en segundos.',
  },
  {
    id: 'tutorial',
    title: 'Cápsula educativa',
    text: 'Antes de exportar la versión definitiva de tu proyecto, escucha la vista previa con atención. Ajusta la velocidad si necesitas un ritmo más ágil o modifica el tono para adaptarlo al carácter de tu audiencia.',
  },
  {
    id: 'noticia',
    title: 'Boletín informativo',
    text: 'Resumen de la jornada: las principales ciudades han reforzado sus corredores de transporte limpio con nuevas estaciones de carga rápida, logrando reducir en un dieciocho por ciento los tiempos de traslado.',
  },
];

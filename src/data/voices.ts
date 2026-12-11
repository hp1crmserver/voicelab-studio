export type GeminiVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export type AudioFormat = 'mp3' | 'wav';

export type VoiceEngineTier = 'lite' | 'pro';

export interface GeminiBaseVoiceOption {
  id: GeminiVoiceName;
  label: string;
  gender: 'Femenina' | 'Masculina';
  timbre: string;
}

export const GEMINI_BASE_VOICES: GeminiBaseVoiceOption[] = [
  {
    id: 'Kore',
    label: 'Kore',
    gender: 'Femenina',
    timbre: 'Timbre femenino brillante, claro y versátil',
  },
  {
    id: 'Zephyr',
    label: 'Zephyr',
    gender: 'Femenina',
    timbre: 'Timbre femenino cálido, suave y expresivo',
  },
  {
    id: 'Puck',
    label: 'Puck',
    gender: 'Masculina',
    timbre: 'Timbre masculino ágil, cercano y dinámico',
  },
  {
    id: 'Charon',
    label: 'Charon',
    gender: 'Masculina',
    timbre: 'Timbre masculino grave, firme y documental',
  },
  {
    id: 'Fenrir',
    label: 'Fenrir',
    gender: 'Masculina',
    timbre: 'Timbre masculino cálido, templado y profundo',
  },
];

export interface VoicePreset {
  id: string;
  name: string;
  geminiVoice: GeminiVoiceName;
  engineTier: VoiceEngineTier;
  engineLabel: 'Neuronal HD' | 'Neuronal Estándar';
  region: string;
  langCode: string;
  category: 'spanish' | 'multilingual';
  isSpecialty?: boolean;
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
  // --- Español (España) ---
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

  // --- Español (México) ---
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

  // --- Español (Argentina y Uruguay) ---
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
    id: 'es-uy-joaquin',
    name: 'Joaquín',
    geminiVoice: 'Charon',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Uruguay)',
    langCode: 'es-UY',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Templado, reflexivo y editorial',
    styleDirective:
      'Locutor neuronal de Montevideo, Uruguay, acento rioplatense suave y pausado, ideal para ensayos, podcasts culturales y documentales.',
    sampleText:
      'Hola, soy Joaquín. Ofrezco una locución serena desde el Río de la Plata para tus crónicas, ensayos y entrevistas.',
  },

  // --- Español (Colombia, Venezuela, Ecuador, Perú y Chile) ---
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
    id: 'es-ve-gabriela',
    name: 'Gabriela',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Venezuela)',
    langCode: 'es-VE',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Expresiva, ágil y persuasiva',
    styleDirective:
      'Locutora neuronal venezolana con dicción fresca, tono amable y ritmo dinámico para comerciales, redes sociales y presentaciones.',
    sampleText:
      'Hola, soy Gabriela. Dale un toque cercano y expresivo a tus guiones comerciales, videos y mensajes de marca.',
  },
  {
    id: 'es-ve-andres',
    name: 'Andrés',
    geminiVoice: 'Fenrir',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (Venezuela)',
    langCode: 'es-VE',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Cordial, pausado y amigable',
    styleDirective:
      'Locutor nativo venezolano con tono cálido, cordial y equilibrado para narraciones y cápsulas explicativas.',
    sampleText:
      'Hola, soy Andrés. Te ayudo a comunicar tus ideas con cercanía, claridad y un ritmo cómodo de escuchar.',
  },
  {
    id: 'es-ec-fernanda',
    name: 'Fernanda',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Ecuador)',
    langCode: 'es-EC',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Serena, didáctica y nítida',
    styleDirective:
      'Locutora neuronal ecuatoriana (español andino limpio y pausado), pronunciación muy cuidada y tono acogedor.',
    sampleText:
      'Hola, soy Fernanda. Mi voz es ideal para capacitaciones, lecturas académicas y contenidos institucionales.',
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

  // --- Español (Caribe, EE. UU. y Latam Neutro) ---
  {
    id: 'es-pr-salome',
    name: 'Salomé',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Caribe)',
    langCode: 'es-PR',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Musical, cálida y vibrante',
    styleDirective:
      'Locutora neuronal caribeña (Puerto Rico / Caribe hispano), cadencia musical, cálida y entusiasta.',
    sampleText:
      'Saludos, soy Salomé. Llevo la calidez y musicalidad del Caribe a tus anuncios, podcasts y narraciones creativas.',
  },
  {
    id: 'es-do-rafael',
    name: 'Rafael',
    geminiVoice: 'Puck',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (Caribe)',
    langCode: 'es-DO',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Alegre, dinámico y cercano',
    styleDirective:
      'Locutor masculino del Caribe hispano, voz amigable, enérgica y conversacional.',
    sampleText:
      'Qué tal, soy Rafael. Perfecto para promociones dinámicas, videos cortos y locuciones con energía positiva.',
  },
  {
    id: 'es-us-isabela',
    name: 'Isabela',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (EE. UU.)',
    langCode: 'es-US',
    category: 'spanish',
    gender: 'Femenina',
    toneDescriptor: 'Contemporánea y bilingüe natural',
    styleDirective:
      'Locutora hispana de Estados Unidos, español neutro estadounidense con pronunciación fluida de nombres y términos en inglés.',
    sampleText:
      'Hola, soy Isabela. Ideal para audiencias hispanas en Estados Unidos y guiones que mezclan nombres o marcas en inglés.',
  },
  {
    id: 'es-us-carlos',
    name: 'Carlos',
    geminiVoice: 'Charon',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Español (EE. UU.)',
    langCode: 'es-US',
    category: 'spanish',
    gender: 'Masculina',
    toneDescriptor: 'Radiofónico, firme y claro',
    styleDirective:
      'Locutor hispano estadounidense de radio y televisión, timbre firme y articulación clara.',
    sampleText:
      'Hola, soy Carlos. Una voz sólida para boletines, promociones de radio y narraciones corporativas biculturales.',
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

  // --- Voces Temáticas / Especializadas (Voice Design HD) ---
  {
    id: 'spec-aurora-cuentos',
    name: 'Aurora · Cuentos',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Infantil / Ficción)',
    langCode: 'es-ES',
    category: 'spanish',
    isSpecialty: true,
    gender: 'Femenina',
    toneDescriptor: 'Dulce, mágica y cuentacuentos',
    styleDirective:
      'Narradora de cuentos infantiles y fantasía en español, voz dulce, imaginativa, con pausas teatrales y matices afectivos.',
    sampleText:
      'Había una vez, más allá de las montañas de cristal, un pequeño bosque donde los árboles guardaban secretos antiguos.',
  },
  {
    id: 'spec-bruno-trailer',
    name: 'Bruno · Tráiler Épico',
    geminiVoice: 'Charon',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Cine / Épico)',
    langCode: 'es-419',
    category: 'spanish',
    isSpecialty: true,
    gender: 'Masculina',
    toneDescriptor: 'Cinematográfica, grave e intensa',
    styleDirective:
      'Voz de tráiler cinematográfico en español, timbre muy profundo, dramático, pausas cargadas de suspenso y gran presencia épica.',
    sampleText:
      'En un mundo donde cada segundo cuenta, una sola decisión cambiará el destino de toda una generación.',
  },
  {
    id: 'spec-nadia-mindful',
    name: 'Nadia · Meditación',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Mindfulness / ASMR)',
    langCode: 'es-419',
    category: 'spanish',
    isSpecialty: true,
    gender: 'Femenina',
    toneDescriptor: 'Susurrante, serena y respirada',
    styleDirective:
      'Guía de meditación y relajación en español, voz muy suave, casi susurrada, ritmo lento y pausas tranquilizadoras.',
    sampleText:
      'Inhala profundamente durante cuatro segundos, suelta los hombros y permite que tu mente descanse en este momento.',
  },
  {
    id: 'spec-hector-deportes',
    name: 'Héctor · Deportes',
    geminiVoice: 'Puck',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Comentarista)',
    langCode: 'es-MX',
    category: 'spanish',
    isSpecialty: true,
    gender: 'Masculina',
    toneDescriptor: 'Vibrante, ágil y enérgica',
    styleDirective:
      'Comentarista y cronista deportivo en español, ritmo vibrante, entusiasmo elevado y proyección vocal dinámica.',
    sampleText:
      '¡Arranca el último tramo de la competencia! La tensión sube al máximo y el marcador sigue completamente abierto.',
  },
  {
    id: 'spec-beatriz-elearning',
    name: 'Beatriz · Ejecutiva',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Corporativo / E-learning)',
    langCode: 'es-ES',
    category: 'spanish',
    isSpecialty: true,
    gender: 'Femenina',
    toneDescriptor: 'Estructurada, segura y corporativa',
    styleDirective:
      'Instructora corporativa y presentadora ejecutiva en español, tono profesional, didáctico, seguro y bien articulado.',
    sampleText:
      'En este módulo revisaremos los tres indicadores clave que permiten optimizar los flujos de trabajo de tu equipo.',
  },
  {
    id: 'spec-enzo-gaming',
    name: 'Enzo · Gaming',
    geminiVoice: 'Puck',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Español (Juvenil / Streaming)',
    langCode: 'es-AR',
    category: 'spanish',
    isSpecialty: true,
    gender: 'Masculina',
    toneDescriptor: 'Juvenil, fresca y entusiasta',
    styleDirective:
      'Creador de contenido juvenil y streamer de videojuegos en español, tono espontáneo, expresivo y ágil.',
    sampleText:
      '¡Qué pasa equipo! Hoy probamos una actualización brutal que cambia por completo la estrategia de la partida.',
  },

  // --- Multilingüe e Idiomas Internacionales ---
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
    id: 'en-us-sophia',
    name: 'Sophia',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Inglés (EE. UU.)',
    langCode: 'en-US',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Brillante y conversacional',
    styleDirective:
      'Native American English female podcast host and narrator, warm, articulate, and contemporary.',
    sampleText:
      'Hi, I am Sophia. Choose this neural voice for natural American English podcasts, explainers, and audiobooks.',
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
    id: 'pt-pt-ines',
    name: 'Inês',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Portugués (Portugal)',
    langCode: 'pt-PT',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Suave y articulada',
    styleDirective:
      'Locutora neuronal nativa de português europeu (Lisboa), dicção clara, elegante e equilibrada.',
    sampleText:
      'Olá, eu sou a Inês. Utilize esta voz neural para narrações e apresentações em português europeu.',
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
  {
    id: 'it-it-giulia',
    name: 'Giulia',
    geminiVoice: 'Kore',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Italiano (Italia)',
    langCode: 'it-IT',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Melódica y expresiva',
    styleDirective:
      'Voce neuronale italiana naturale, intonazione espressiva, calda e chiara per audiolibri e presentazioni.',
    sampleText:
      'Ciao, sono Giulia. Usa questa voce neurale per dare vita ai tuoi testi e progetti editoriali in italiano.',
  },
  {
    id: 'it-it-lorenzo',
    name: 'Lorenzo',
    geminiVoice: 'Fenrir',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Italiano (Italia)',
    langCode: 'it-IT',
    category: 'multilingual',
    gender: 'Masculina',
    toneDescriptor: 'Cálido y editorial',
    styleDirective:
      'Narratore neurale italiano dal timbro profondo, caldo e autorevole per documentari e podcast.',
    sampleText:
      'Ciao, sono Lorenzo. Questa voce è ideale per documentari, racconti e presentazioni aziendali in italiano.',
  },
  {
    id: 'de-de-hannah',
    name: 'Hannah',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Alemán (Alemania)',
    langCode: 'de-DE',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Nítida y profesional',
    styleDirective:
      'Natürliche deutsche Sprecherin, klare Aussprache, ruhiger und professioneller Studio-Klang.',
    sampleText:
      'Hallo, ich bin Hannah. Verwenden Sie diese neuronale Stimme für klare Präsentationen und Hörbücher auf Deutsch.',
  },
  {
    id: 'de-de-lukas',
    name: 'Lukas',
    geminiVoice: 'Charon',
    engineTier: 'lite',
    engineLabel: 'Neuronal Estándar',
    region: 'Alemán (Alemania)',
    langCode: 'de-DE',
    category: 'multilingual',
    gender: 'Masculina',
    toneDescriptor: 'Sobrio y preciso',
    styleDirective:
      'Deutscher Studio-Sprecher mit tiefer, sachlicher und präziser Artikulation.',
    sampleText:
      'Hallo, ich bin Lukas. Ideal für technische Dokumentationen, Nachrichten und sachliche Erklärvideos auf Deutsch.',
  },
  {
    id: 'ja-jp-haruka',
    name: 'Haruka',
    geminiVoice: 'Zephyr',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Japonés (Japón)',
    langCode: 'ja-JP',
    category: 'multilingual',
    gender: 'Femenina',
    toneDescriptor: 'Amable y cristalina',
    styleDirective:
      'Natural Japanese female studio narrator, polite, gentle, and crisp articulation.',
    sampleText:
      'こんにちは、はるかです。自然な日本語のナレーションやプレゼンテーションにご利用いただけます。',
  },
  {
    id: 'ko-kr-minho',
    name: 'Minho',
    geminiVoice: 'Puck',
    engineTier: 'pro',
    engineLabel: 'Neuronal HD',
    region: 'Coreano (Corea del Sur)',
    langCode: 'ko-KR',
    category: 'multilingual',
    gender: 'Masculina',
    toneDescriptor: 'Moderno y equilibrado',
    styleDirective:
      'Natural Korean male studio voice, clear modern pronunciation and balanced pacing.',
    sampleText:
      '안녕하세요, 민호입니다. 자연스럽고 선명한 한국어 내레이션이 필요할 때 이 음성을 선택해 보세요.',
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
  {
    id: 'dramatic',
    label: 'Dramático',
    directive: 'Interpretación teatral y cinematográfica con énfasis expresivo y pausas dramáticas.',
  },
  {
    id: 'relaxed',
    label: 'Relajado',
    directive: 'Lectura muy tranquila, suave y respirada, ideal para relajación o audiolibros íntimos.',
  },
  {
    id: 'didactic',
    label: 'Didáctico',
    directive: 'Tono docente claro y paciente, remarcando ideas clave para facilitar el aprendizaje.',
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

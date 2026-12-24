# VoiceLab-studio (v1.2)

Aplicación web profesional en modo claro y oscuro para convertir texto en audio descargable (**MP3** y **WAV**) con voces neuronales avanzadas, diseño de voz personalizado, soporte multilingüe, detección de voces del sistema, vista previa interactiva con forma de onda, ajuste independiente de velocidad y tono, gestión de favoritos, importación/exportación de proyectos en JSON y almacenamiento persistente en historial.

---

## 📌 Historial de Versiones y Changelog

### 🚀 Versión 1.2 (Actual)
- **Guardar e Importar Proyectos en JSON**: Nuevos botones en la barra superior para guardar todos los ajustes del estudio en un archivo `.voicelab.json` (o `.json`) e importarlo posteriormente restaurando título, texto, motor, voz neuronal o de sistema, voz personalizada, estilo, velocidad, tono, formato y favoritas.
- **Catálogo Ampliado a 40 Voces Neuronales**: Se añadieron acentos regionales en español (Uruguay, Venezuela, Ecuador, Puerto Rico, República Dominicana y EE. UU.), idiomas internacionales (italiano, alemán, portugués europeo, japonés, coreano e inglés) y la nueva pestaña **Temáticas** (`specialty`) con 6 arquetipos de diseño de voz (cuentos infantiles, tráiler épico, meditación/ASMR, comentarista deportivo, corporativo/e-learning y gaming/streaming).
- **Modo de Voz Personalizada (`Personalizada`)**: Creador interactivo de voces únicas basado en `gemini-3.8-flash-tts`. Permite elegir un timbre base (`Kore`, `Zephyr`, `Puck`, `Charon`, `Fenrir`), escribir una descripción detallada de carácter, acento o emoción (hasta 320 caracteres), usar presets rápidos y probar el diseño en tiempo real antes de sintetizar.

### ✨ Versión 1.1
- **Filtros por Género y Favoritas**: Pestañas de filtrado (`Femeninas`, `Masculinas`, `Favoritas`) y botones de estrella interactivos directamente en el catálogo de voces de la página principal y el panel lateral.
- **Optimización de Previsualización y Actualización**: Botón prominente de **Actualizar previo** / **Regenerar** visible inmediatamente bajo los controles de velocidad y tono para recalcular el audio al modificar parámetros.
- **Ajustes de Velocidad y Tono Mejorados**: Sincronización precisa del estado de staleness (`isPreviewStale`), control estricto de velocidad (`0.60x` a `1.60x`) y escala de tono por semitonos (`-6` a `+6` st) con compensación de género en respaldo de navegador.

### 🌟 Versión 1.0 (Lanzamiento inicial)
- Interfaz de estudio de alta fidelidad con diseño responsivo, soporte de modo claro y oscuro y cabecera optimizada.
- Entrada de texto múltiple: escritura manual, pegado rápido e importación de archivos (`.pdf`, `.docx`, `.txt`, `.md`, `.srt`, `.vtt`, `.html`, `.csv`, `.json`).
- Reproductor de audio con forma de onda interactiva y exportación a **MP3 (192 kbps)** vía `@breezystack/lamejs` y **WAV (24 kHz PCM)**.
- Historial persistente en IndexedDB para consultar, reproducir y descargar conversiones anteriores.
- Detección automática de respaldo del navegador con síntesis de voz del sistema ante fallos de red o falta de clave API.

---

## 🛠️ Características Principales

1. **Entrada Múltiple de Texto**:
   - Escritura directa con contadores en tiempo real de caracteres, palabras y duración estimada.
   - Importación mediante arrastrar y soltar o selector de archivos para documentos PDF, Word (DOCX), Markdown, Subtítulos (SRT/VTT), HTML y proyectos JSON.

2. **Motores de Voz Flexibles**:
   - **Neuronales (40 voces)**: Modelos de estudio de última generación con variantes regionales en español, acentos internacionales y voces especializadas.
   - **Personalizada**: Creación de voces por instrucción de texto mediante inteligencia artificial.
   - **Sistema**: Detección de voces instaladas en el sistema operativo / navegador con emparejamiento automático por idioma y género.

3. **Parámetros de Audio Avanzados**:
   - Control deslizante de **Velocidad de lectura** (0.60x – 1.60x).
   - Control deslizante de **Tono de voz** (-6 a +6 semitonos).
   - Selector de **Estilo de interpretación** (Natural, Narración, Noticias, Comercial, Cálido, Dramático, Relajado, Didáctico).
   - Formatos de salida: **MP3** y **WAV**.

---

## 📋 Requisitos del Sistema

- **Node.js `>= 22.18.0`** (para ejecutar el servidor backend Express en producción).
- Clave de API de Gemini (`GEMINI_API_KEY`) para habilitar la síntesis neuronal y el diseño de voz personalizado.

---

## ⚙️ Instalación y Ejecución Local

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Configura tu GEMINI_API_KEY en el archivo .env

# 3. Iniciar en modo desarrollo (Express + Vite en http://localhost:3000)
npm run dev
```

## 📦 Compilación y Producción

```bash
# Comprobación de tipos TypeScript y linter
npm run lint

# Compilar assets del frontend
npm run build

# Iniciar servidor en modo producción
NODE_ENV=production npm start
```

---

## 🚢 Despliegue en GitHub y GitHub Actions

1. **Inicializar y subir repositorio**:
   ```bash
   git init
   git add .
   git commit -m "VoiceLab-studio v1.2: Voces ilimitadas, proyectos JSON y diseño personalizado"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/voicelab-studio.git
   git push -u origin main
   ```

2. **GitHub Actions**:
   El proyecto incluye un flujo de integración continua (`.github/workflows/pages.yml`) para verificar y compilar automáticamente el código en cada `push`.

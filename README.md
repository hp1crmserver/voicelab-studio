# VoiceLab-studio

Aplicación web minimalista en modo claro y oscuro para convertir texto en audio descargable (**MP3** y **WAV**) con voces neuronales en español y multilingües, detección de voces del sistema, vista previa interactiva con forma de onda, ajuste independiente de velocidad y tono, extracción automática de texto desde documentos e historial persistente.

## Características principales

- **Entrada múltiple de texto**: escritura manual, pegado rápido desde portapapeles e importación automática (arrastrar o seleccionar) de archivos `.pdf`, `.docx`, `.txt`, `.md`, `.srt`, `.vtt`, `.html`, `.csv` y `.json`.
- **Variedad de voces**: voces neuronales de estudio (Neuronal HD y Estándar, con variantes regionales de España, México, Argentina, Colombia, Chile, Perú, Latinoamérica Neutro e idiomas internacionales) además de las voces estándar y neuronales detectadas en el navegador/sistema operativo.
- **Vista previa antes de confirmar**: reproducción con forma de onda interactiva y recálculo inmediato al ajustar velocidad (`0.60x` – `1.60x`) y tono (`-6` a `+6` semitonos) antes de exportar.
- **Exportación directa e historial**: descarga directa en **MP3 (192 kbps)** o **WAV (24 kHz PCM)** e historial local persistente en IndexedDB con búsqueda, filtro por formato, reproducción y recarga en el estudio.

## Requisitos

- **Node.js `>= 22.18.0`** (necesario para ejecutar `server.ts` en producción con `node server.ts`).
- Una clave válida de **Gemini API** (`GEMINI_API_KEY`) para sintetizar las voces neuronales de estudio.

## Instalación y ejecución local

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Edita .env y coloca tu GEMINI_API_KEY

# 3. Iniciar en modo desarrollo (Express + Vite en http://localhost:3000)
npm run dev
```

## Compilación y producción

```bash
# Validar tipos TypeScript y compilar el frontend en dist/
npm run lint
npm run build

# Ejecutar el servidor en producción
NODE_ENV=production npm start
```

## Subir a GitHub

```bash
git init
git add .
git commit -m "Configuración inicial de VoiceLab-studio"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/voicelab-studio.git
git push -u origin main
```

El repositorio incluye un flujo de **GitHub Actions** (`.github/workflows/ci.yml`) que verifica automáticamente `npm run lint` y `npm run build` en cada `push` o `pull request`.

## Opciones de despliegue desde GitHub

### 1. Render / Railway / Docker (Full-stack 100% fiel a Google AI Studio)
Para que tu despliegue desde GitHub conserve exactamente las mismas **18 voces neuronales de estudio**, la exportación directa en **MP3/WAV** y la extracción de **PDF/DOCX**, despliega el repositorio con el servidor Node.js incluido (`server.ts`):
- **Render (`render.yaml`)**: Build `npm install && npm run build`, Start `NODE_ENV=production npm start`, variable secreta `GEMINI_API_KEY`.
- **Docker (`Dockerfile`)**:
```bash
docker build -t voicelab-studio .
docker run -p 3000:3000 -e GEMINI_API_KEY="tu_clave" voicelab-studio
```

### 2. GitHub Pages (`.github/workflows/pages.yml`)
1. En tu repositorio ve a **Settings → Pages → Source** y elige **GitHub Actions**.
2. *(Recomendado para voces neuronales idénticas y descarga MP3/WAV)*: si despliegas el servidor en Render/Cloud Run, guarda su URL pública en **Settings → Secrets and variables → Actions → Variables** como `VITE_API_BASE_URL` (por ejemplo `https://tu-app.onrender.com`). El servidor ya incluye CORS habilitado.
3. Si no configuras `VITE_API_BASE_URL`, GitHub Pages funcionará en modo navegador usando las voces locales del sistema con emparejamiento por género e idioma.

## Variables de entorno

| Variable | Descripción | Obligatoria |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Clave de API para la síntesis neuronal | Sí |
| `PORT` | Puerto HTTP del servidor (por defecto `3000`) | No |
| `NODE_ENV` | `development` o `production` | No |
| `APP_URL` | URL pública de despliegue | No |

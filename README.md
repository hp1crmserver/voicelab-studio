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

### 1. GitHub Pages (automático con GitHub Actions)
El flujo `.github/workflows/pages.yml` compila automáticamente el frontend (`npx vite build --base=./`) y genera `404.html` para evitar errores **404 Page not found**:
1. En tu repositorio de GitHub ve a **Settings → Pages**.
2. En **Build and deployment → Source**, selecciona **GitHub Actions**.
3. Al hacer `git push`, el sitio se publicará automáticamente. *(Nota: GitHub Pages es alojamiento estático; las voces neuronales de estudio y la extracción de PDF/DOCX requieren el servidor Node.js en Render o Docker).*

### 2. Render (Blueprint full-stack automático)
El archivo `render.yaml` permite desplegar el frontend y el servidor Node.js directamente conectando tu repositorio de GitHub en Render:
- **Build Command**: `npm install && npm run build`
- **Start Command**: `NODE_ENV=production npm start`
- Agrega la variable secreta `GEMINI_API_KEY` en el panel de entorno.

### 3. Railway / Fly.io / Cloud Run (Docker full-stack)
El archivo `Dockerfile` construye una imagen lista para producción sobre `node:22-slim`:

```bash
docker build -t voicelab-studio .
docker run -p 3000:3000 -e GEMINI_API_KEY="tu_clave" voicelab-studio
```

## Variables de entorno

| Variable | Descripción | Obligatoria |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Clave de API para la síntesis neuronal | Sí |
| `PORT` | Puerto HTTP del servidor (por defecto `3000`) | No |
| `NODE_ENV` | `development` o `production` | No |
| `APP_URL` | URL pública de despliegue | No |

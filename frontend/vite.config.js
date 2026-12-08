import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// La clé Gemini n'est plus dans le frontend : elle est dans backend/.env
// Seules les variables VITE_... du .env sont lisibles avec import.meta.env
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
})

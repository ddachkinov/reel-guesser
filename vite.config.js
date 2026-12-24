import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  // The globe is a separate chunk that loads behind the cover page.
  build: { chunkSizeWarningLimit: 1200 },
})

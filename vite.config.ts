import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createTtsHttpMiddleware } from './server/elevenlabs-tts.mjs';

function elevenLabsDevPlugin() {
  const handleTts = createTtsHttpMiddleware({ rootDir: process.cwd() });
  return {
    name: 'elevenlabs-tts-dev-middleware',
    configureServer(server: { middlewares: { use: (fn: (req: unknown, res: unknown, next: () => void) => void) => void } }) {
      server.middlewares.use((req, res, next) => {
        void handleTts(req, res, next);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), elevenLabsDevPlugin()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
});

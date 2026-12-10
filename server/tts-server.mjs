import http from 'node:http';
import path from 'node:path';
import { createTtsHttpMiddleware, getServerTtsStatus } from './elevenlabs-tts.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.TTS_PORT || 8787);
const handleTts = createTtsHttpMiddleware({ rootDir: ROOT_DIR });

const server = http.createServer(async (req, res) => {
  const handled = await handleTts(req, res);
  if (!handled) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'NOT_FOUND' }));
  }
});

server.listen(PORT, () => {
  const status = getServerTtsStatus();
  console.log(
    `[ElevenLabs TTS Server] Berjalan di http://localhost:${PORT} | Configured: ${status.configured} | Model: ${status.modelId}`
  );
});

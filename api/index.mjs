import { createTtsHttpMiddleware } from '../server/elevenlabs-tts.mjs';

const handleTts = createTtsHttpMiddleware({ rootDir: process.cwd() });

export default async function handler(req, res) {
  const handled = await handleTts(req, res);
  if (!handled) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'NOT_FOUND' }));
  }
}

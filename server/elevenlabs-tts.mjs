import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DEFAULT_ELEVENLABS_MODEL_ID = 'eleven_multilingual_v2';
export const DEFAULT_ELEVENLABS_VOICE_ID = 'Ly3eqwTkQpOSfkzZ1tl0';
export const DEFAULT_ELEVENLABS_VOICE_NAME = 'Rin Kanzaki - Soft & Elegant Japanese';

export const DEFAULT_VOICE_SETTINGS = {
  stability: 0.6,
  similarity_boost: 0.85,
  style: 0.0,
  use_speaker_boost: true,
};

export class TtsNotConfiguredError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TtsNotConfiguredError';
    this.statusCode = 503;
    this.code = 'ELEVENLABS_NOT_CONFIGURED';
  }
}

export function loadServerEnv(rootDir = process.cwd()) {
  const envPath = path.join(rootDir, '.env.local');
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

function defaultCacheRoot(rootDir = process.cwd()) {
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), 'kotoba-note-cache');
  }
  return path.join(rootDir, 'server', '.cache');
}

function voiceConfigPath(rootDir = process.cwd()) {
  return path.join(defaultCacheRoot(rootDir), 'voice-config.json');
}

export function getSavedVoiceSelection(rootDir = process.cwd()) {
  const filePath = voiceConfigPath(rootDir);
  if (!existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
    if (parsed && typeof parsed.voiceId === 'string' && parsed.voiceId.trim()) {
      return {
        voiceId: parsed.voiceId.trim(),
        voiceName: typeof parsed.voiceName === 'string' ? parsed.voiceName : '',
        source: typeof parsed.source === 'string' ? parsed.source : 'account',
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function saveVoiceSelection(
  rootDir = process.cwd(),
  { voiceId, voiceName = '', source = 'account' }
) {
  const cleanId = String(voiceId || '').trim();
  if (!cleanId) {
    const err = new Error('voice_id tidak boleh kosong.');
    err.statusCode = 400;
    throw err;
  }
  const payload = {
    voiceId: cleanId,
    voiceName: String(voiceName || '').trim(),
    source: String(source || 'account'),
    updatedAt: new Date().toISOString(),
  };
  const filePath = voiceConfigPath(rootDir);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  return payload;
}

export function getElevenLabsConfig(env = process.env, rootDir = process.cwd()) {
  const apiKey = env.ELEVENLABS_API_KEY?.trim() || '';
  const saved = getSavedVoiceSelection(rootDir);
  const voiceId =
    saved?.voiceId || env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;
  const voiceName =
    saved?.voiceName ||
    (voiceId === DEFAULT_ELEVENLABS_VOICE_ID ? DEFAULT_ELEVENLABS_VOICE_NAME : '');
  const modelId = env.ELEVENLABS_MODEL_ID?.trim() || DEFAULT_ELEVENLABS_MODEL_ID;
  return {
    apiKey,
    voiceId,
    voiceName,
    modelId,
    voiceSettings: DEFAULT_VOICE_SETTINGS,
  };
}

export function getServerTtsStatus(env = process.env, rootDir = process.cwd()) {
  const cfg = getElevenLabsConfig(env, rootDir);
  return {
    configured: Boolean(cfg.apiKey && cfg.voiceId),
    hasApiKey: Boolean(cfg.apiKey),
    hasVoiceId: Boolean(cfg.voiceId),
    activeVoiceId: cfg.voiceId || null,
    activeVoiceName: cfg.voiceName || null,
    modelId: cfg.modelId,
    voiceSettings: cfg.voiceSettings,
  };
}

export function sanitizeJapaneseSpeechText(rawText) {
  return String(rawText ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function computeTtsCacheKey({
  text,
  voiceId,
  modelId,
  language = 'ja',
  voiceSettings,
}) {
  const payload = JSON.stringify({
    text,
    voiceId,
    modelId,
    language,
    voiceSettings,
  });
  return createHash('sha256').update(payload).digest('hex');
}

function isJapaneseLang(value) {
  const v = String(value || '').toLowerCase();
  return v === 'ja' || v === 'jp' || v === 'japanese' || v.startsWith('ja-');
}

export function pickVoicePreview(rawVoice) {
  const verified = Array.isArray(rawVoice?.verified_languages)
    ? rawVoice.verified_languages
    : [];

  const jaVerified = verified.find(
    (entry) =>
      entry &&
      entry.preview_url &&
      (isJapaneseLang(entry.language) || isJapaneseLang(entry.locale))
  );

  if (jaVerified?.preview_url) {
    return {
      previewUrl: jaVerified.preview_url,
      previewIsJapanese: true,
      previewLanguageLabel: 'ja',
    };
  }

  const fallbackUrl = rawVoice?.preview_url || null;
  const fallbackLang =
    rawVoice?.language ||
    rawVoice?.labels?.language ||
    verified[0]?.language ||
    '';
  const fallbackIsJa = Boolean(fallbackUrl && isJapaneseLang(fallbackLang));

  return {
    previewUrl: fallbackUrl,
    previewIsJapanese: fallbackIsJa,
    previewLanguageLabel: fallbackLang || 'unknown',
  };
}

export function normalizeAccountVoice(rawVoice) {
  const preview = pickVoicePreview(rawVoice);
  const labels = rawVoice?.labels || {};
  const verifiedLangs = Array.isArray(rawVoice?.verified_languages)
    ? rawVoice.verified_languages.map((v) => v?.language).filter(Boolean)
    : [];

  return {
    voiceId: rawVoice.voice_id,
    name: rawVoice.name || 'Tanpa Nama',
    category: rawVoice.category || 'account',
    description: rawVoice.description || '',
    language:
      labels.language ||
      (preview.previewIsJapanese ? 'ja' : verifiedLangs[0] || ''),
    accent: labels.accent || '',
    previewUrl: preview.previewUrl,
    previewIsJapanese: preview.previewIsJapanese,
    previewLanguageLabel: preview.previewLanguageLabel,
  };
}

export function normalizeSharedVoice(rawVoice) {
  const preview = pickVoicePreview(rawVoice);
  return {
    voiceId: rawVoice.voice_id,
    publicOwnerId: rawVoice.public_owner_id || '',
    name: rawVoice.name || 'Tanpa Nama',
    category: rawVoice.category || 'shared',
    description: rawVoice.description || '',
    language: rawVoice.language || '',
    accent: rawVoice.accent || '',
    previewUrl: preview.previewUrl,
    previewIsJapanese: preview.previewIsJapanese,
    previewLanguageLabel: preview.previewLanguageLabel,
  };
}

export function parseElevenLabsApiError(status, rawText, context = 'general') {
  let detailStatus = '';
  let detailMessage = '';
  try {
    const parsed = JSON.parse(rawText || '{}');
    detailStatus = String(parsed?.detail?.status || parsed?.status || '').toLowerCase();
    detailMessage = String(parsed?.detail?.message || parsed?.message || '');
  } catch {
    detailMessage = String(rawText || '');
  }

  const combined = `${detailStatus} ${detailMessage}`.toLowerCase();

  if (status === 401) {
    if (
      detailStatus === 'missing_permissions' ||
      combined.includes('missing_permissions') ||
      combined.includes('voices_write') ||
      combined.includes('text_to_speech')
    ) {
      if (
        context === 'tts' ||
        (combined.includes('text_to_speech') && !combined.includes('voices_write'))
      ) {
        const err = new Error(
          'API key ElevenLabs belum punya izin Text to Speech. Aktifkan izin Text to Speech di ElevenLabs → API Keys, lalu coba lagi.'
        );
        err.statusCode = 401;
        err.code = 'ELEVENLABS_MISSING_TTS_PERMISSION';
        return err;
      }

      const err = new Error(
        'API key ElevenLabs belum punya izin Voices Write. Aktifkan izin ini di ElevenLabs → API Keys, lalu coba lagi.'
      );
      err.statusCode = 401;
      err.code = 'ELEVENLABS_MISSING_VOICES_WRITE';
      return err;
    }

    const err = new Error(
      'API key ElevenLabs tidak valid atau sudah dicabut. Periksa ELEVENLABS_API_KEY di environment backend.'
    );
    err.statusCode = 401;
    err.code = 'ELEVENLABS_INVALID_API_KEY';
    return err;
  }

  if (
    status === 402 ||
    detailStatus === 'payment_required' ||
    combined.includes('paid_plan_required')
  ) {
    const err = new Error(
      'Suara ini berasal dari Voice Library dan memerlukan paket ElevenLabs berbayar untuk dipakai lewat API (HTTP 402). Upgrade paket ElevenLabs atau pilih suara bawaan akun (mis. Alice) di Pengaturan Suara.'
    );
    err.statusCode = 402;
    err.code = 'ELEVENLABS_PAID_PLAN_REQUIRED';
    return err;
  }

  if (
    status === 404 ||
    detailStatus === 'voice_not_found' ||
    combined.includes('voice_not_found')
  ) {
    const err = new Error(
      'Suara yang dipilih belum tersedia di akun ElevenLabs Anda. Tambahkan suara tersebut satu kali lewat dashboard ElevenLabs → Voice Library, lalu coba lagi.'
    );
    err.statusCode = 404;
    err.code = 'ELEVENLABS_VOICE_NOT_AVAILABLE';
    return err;
  }

  const prefix =
    context === 'add'
      ? 'Gagal menambahkan suara ke akun'
      : context === 'voices'
        ? 'Gagal memuat daftar suara'
        : 'Gagal memproses permintaan ElevenLabs';
  const err = new Error(`${prefix} (HTTP ${status}).`);
  err.statusCode = status >= 400 && status < 600 ? status : 502;
  err.code = 'ELEVENLABS_API_ERROR';
  return err;
}

export async function fetchAccountVoices({
  apiKey,
  search = '',
  pageSize = 20,
  nextPageToken = '',
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new TtsNotConfiguredError('ELEVENLABS_API_KEY belum tersedia di server.');
  }
  const params = new URLSearchParams();
  params.set('page_size', String(pageSize));
  if (search.trim()) params.set('search', search.trim());
  if (nextPageToken) params.set('next_page_token', nextPageToken);

  const res = await fetchImpl(
    `https://api.elevenlabs.io/v2/voices?${params.toString()}`,
    {
      method: 'GET',
      headers: { 'xi-api-key': apiKey },
    }
  );
  if (!res.ok) {
    const rawText = await res.text();
    throw parseElevenLabsApiError(res.status, rawText, 'voices');
  }
  const data = await res.json();
  return {
    voices: (data.voices ?? []).map(normalizeAccountVoice),
    hasMore: Boolean(data.has_more),
    nextPageToken: data.next_page_token || null,
  };
}

export async function fetchSharedVoices({
  apiKey,
  language = 'ja',
  search = '',
  page = 0,
  pageSize = 20,
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new TtsNotConfiguredError('ELEVENLABS_API_KEY belum tersedia di server.');
  }
  const params = new URLSearchParams();
  params.set('page_size', String(pageSize));
  params.set('page', String(page));
  if (language && language !== 'all') params.set('language', language);
  if (search.trim()) params.set('search', search.trim());

  const res = await fetchImpl(
    `https://api.elevenlabs.io/v1/shared-voices?${params.toString()}`,
    {
      method: 'GET',
      headers: { 'xi-api-key': apiKey },
    }
  );
  if (!res.ok) {
    const rawText = await res.text();
    throw parseElevenLabsApiError(res.status, rawText, 'voices');
  }
  const data = await res.json();
  return {
    voices: (data.voices ?? []).map(normalizeSharedVoice),
    hasMore: Boolean(data.has_more),
    page,
  };
}

export async function addSharedVoiceToAccount({
  apiKey,
  publicOwnerId,
  voiceId,
  newName,
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new TtsNotConfiguredError('ELEVENLABS_API_KEY belum tersedia di server.');
  }
  if (!publicOwnerId || !voiceId) {
    const err = new Error('publicOwnerId dan voiceId wajib diisi.');
    err.statusCode = 400;
    throw err;
  }
  const res = await fetchImpl(
    `https://api.elevenlabs.io/v1/voices/add/${encodeURIComponent(publicOwnerId)}/${encodeURIComponent(voiceId)}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ new_name: newName || 'Kotoba Note Japanese' }),
    }
  );
  if (!res.ok) {
    const detail = await res.text();
    throw parseElevenLabsApiError(res.status, detail, 'add');
  }
  const data = await res.json();
  if (!data?.voice_id) {
    const err = new Error('Respons ElevenLabs tidak menyertakan voice_id setelah penambahan.');
    err.statusCode = 502;
    err.code = 'ELEVENLABS_MISSING_VOICE_ID';
    throw err;
  }
  return {
    ok: true,
    voiceId: data.voice_id,
  };
}

export async function checkElevenLabsVoiceAccess({
  apiKey,
  voiceId,
  fetchImpl = fetch,
}) {
  if (!apiKey || !voiceId) {
    return { accessible: false, reason: 'Kredensial atau voice_id belum diisi.' };
  }
  const res = await fetchImpl(
    `https://api.elevenlabs.io/v1/voices/${encodeURIComponent(voiceId)}`,
    {
      method: 'GET',
      headers: {
        'xi-api-key': apiKey,
      },
    }
  );
  if (!res.ok) {
    return {
      accessible: false,
      status: res.status,
      reason: `Akses suara ditolak atau tidak ditemukan (HTTP ${res.status}).`,
    };
  }
  const data = await res.json();
  return {
    accessible: true,
    voiceId: data.voice_id || voiceId,
    name: data.name || 'Custom Voice',
    category: data.category || 'unknown',
    fineTuningState: data.fine_tuning?.state,
  };
}

export async function synthesizeElevenLabsSpeech({
  text,
  voiceIdOverride,
  env = process.env,
  rootDir = process.cwd(),
  cacheDir = path.join(defaultCacheRoot(rootDir), 'elevenlabs'),
  fetchImpl = fetch,
}) {
  const cleanText = sanitizeJapaneseSpeechText(text);
  if (!cleanText) {
    const err = new Error('Teks Jepang tidak boleh kosong.');
    err.statusCode = 400;
    throw err;
  }

  const cfg = getElevenLabsConfig(env, rootDir);
  const targetVoiceId = voiceIdOverride?.trim() || cfg.voiceId;
  if (!cfg.apiKey || !targetVoiceId) {
    throw new TtsNotConfiguredError(
      'ELEVENLABS_API_KEY dan suara aktif (voice_id) belum dikonfigurasi di environment server.'
    );
  }

  const cacheKey = computeTtsCacheKey({
    text: cleanText,
    voiceId: targetVoiceId,
    modelId: cfg.modelId,
    language: 'ja',
    voiceSettings: cfg.voiceSettings,
  });

  const cachedPath = path.join(cacheDir, `${cacheKey}.mp3`);
  if (existsSync(cachedPath)) {
    return {
      buffer: readFileSync(cachedPath),
      mimeType: 'audio/mpeg',
      cacheKey,
      cacheHit: true,
      modelId: cfg.modelId,
      voiceId: targetVoiceId,
    };
  }

  const res = await fetchImpl(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoiceId)}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': cfg.apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: cleanText,
        model_id: cfg.modelId,
        language_code: 'ja',
        voice_settings: cfg.voiceSettings,
      }),
    }
  );

  if (!res.ok) {
    const detail = await res.text();
    throw parseElevenLabsApiError(res.status, detail, 'tts');
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(cachedPath, buffer);

  return {
    buffer,
    mimeType: 'audio/mpeg',
    cacheKey,
    cacheHit: false,
    modelId: cfg.modelId,
    voiceId: targetVoiceId,
  };
}

function readJsonBody(req) {
  if (req?.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('Body terlalu besar.'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Format JSON tidak valid.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function createTtsHttpMiddleware({
  rootDir = process.cwd(),
  cacheDir = path.join(defaultCacheRoot(rootDir), 'elevenlabs'),
} = {}) {
  loadServerEnv(rootDir);

  return async function handleTtsRequest(req, res, next) {
    const fullUrl = new URL(req.url || '/', 'http://localhost');
    const urlPath = fullUrl.pathname;

    const handledPaths = new Set([
      '/api/tts',
      '/api/tts/status',
      '/api/tts/test',
      '/api/voices/account',
      '/api/voices/shared',
      '/api/voices/add',
      '/api/voices/select',
    ]);

    if (!handledPaths.has(urlPath)) {
      if (next) next();
      return false;
    }

    try {
      if (urlPath === '/api/tts/status' && req.method === 'GET') {
        sendJson(res, 200, getServerTtsStatus(process.env, rootDir));
        return true;
      }

      if (urlPath === '/api/voices/account' && req.method === 'GET') {
        const cfg = getElevenLabsConfig(process.env, rootDir);
        const result = await fetchAccountVoices({
          apiKey: cfg.apiKey,
          search: fullUrl.searchParams.get('search') || '',
          pageSize: Number(fullUrl.searchParams.get('page_size') || 20),
          nextPageToken: fullUrl.searchParams.get('next_page_token') || '',
        });
        sendJson(res, 200, result);
        return true;
      }

      if (urlPath === '/api/voices/shared' && req.method === 'GET') {
        const cfg = getElevenLabsConfig(process.env, rootDir);
        const result = await fetchSharedVoices({
          apiKey: cfg.apiKey,
          language: fullUrl.searchParams.get('language') ?? 'ja',
          search: fullUrl.searchParams.get('search') || '',
          page: Number(fullUrl.searchParams.get('page') || 0),
          pageSize: Number(fullUrl.searchParams.get('page_size') || 20),
        });
        sendJson(res, 200, result);
        return true;
      }

      if (urlPath === '/api/voices/add' && req.method === 'POST') {
        const cfg = getElevenLabsConfig(process.env, rootDir);
        const body = await readJsonBody(req);
        const result = await addSharedVoiceToAccount({
          apiKey: cfg.apiKey,
          publicOwnerId: body?.publicOwnerId,
          voiceId: body?.voiceId,
          newName: body?.newName,
        });
        sendJson(res, 200, result);
        return true;
      }

      if (urlPath === '/api/voices/select' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const saved = saveVoiceSelection(rootDir, {
          voiceId: body?.voiceId,
          voiceName: body?.voiceName,
          source: body?.source,
        });
        sendJson(res, 200, { ok: true, ...saved });
        return true;
      }

      if ((urlPath === '/api/tts' || urlPath === '/api/tts/test') && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await synthesizeElevenLabsSpeech({
          text: body?.text,
          voiceIdOverride: urlPath === '/api/tts/test' ? body?.voiceId : undefined,
          rootDir,
          cacheDir,
        });
        res.statusCode = 200;
        res.setHeader('Content-Type', result.mimeType);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.setHeader('X-TTS-Provider', 'elevenlabs');
        res.setHeader('X-TTS-Model', result.modelId);
        res.setHeader('X-TTS-Voice-Id', result.voiceId);
        res.setHeader('X-TTS-Cache', result.cacheHit ? 'HIT' : 'MISS');
        res.setHeader('X-TTS-Cache-Key', result.cacheKey);
        res.end(result.buffer);
        return true;
      }

      sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' });
      return true;
    } catch (err) {
      const statusCode = err?.statusCode || 500;
      sendJson(res, statusCode, {
        error: err?.code || 'TTS_ERROR',
        message: err?.message || 'Gagal memproses permintaan suara.',
      });
      return true;
    }
  };
}

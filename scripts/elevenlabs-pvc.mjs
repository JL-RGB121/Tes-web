import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  checkElevenLabsVoiceAccess,
  loadServerEnv,
} from '../server/elevenlabs-tts.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const PVC_STATE_PATH = path.join(ROOT_DIR, 'server', '.cache', 'pvc-state.json');

function loadPvcState() {
  if (!existsSync(PVC_STATE_PATH)) return {};
  try {
    return JSON.parse(readFileSync(PVC_STATE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function savePvcState(state) {
  mkdirSync(path.dirname(PVC_STATE_PATH), { recursive: true });
  writeFileSync(PVC_STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

async function createPvcVoice({ apiKey, name, language = 'ja' }) {
  const res = await fetch('https://api.elevenlabs.io/v1/voices/pvc', {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      language,
      description: 'Pengajar Bahasa Jepang N5 (Kotoba Note)',
    }),
  });
  if (!res.ok) {
    throw new Error(`Gagal membuat PVC (HTTP ${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function uploadPvcSamples({ apiKey, voiceId, filePaths }) {
  const form = new FormData();
  for (const filePath of filePaths) {
    const abs = path.resolve(ROOT_DIR, filePath);
    if (!existsSync(abs)) {
      throw new Error(`Berkas sampel tidak ditemukan: ${abs}`);
    }
    const blob = new Blob([readFileSync(abs)]);
    form.append('files', blob, path.basename(abs));
  }
  const res = await fetch(
    `https://api.elevenlabs.io/v1/voices/pvc/${encodeURIComponent(voiceId)}/samples`,
    {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: form,
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal mengunggah sampel PVC (HTTP ${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function triggerPvcTraining({ apiKey, voiceId, modelId = 'eleven_multilingual_v2' }) {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/voices/pvc/${encodeURIComponent(voiceId)}/train`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model_id: modelId }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal memulai pelatihan PVC (HTTP ${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function main() {
  loadServerEnv(ROOT_DIR);
  const args = process.argv.slice(2);
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const state = loadPvcState();
  const existingVoiceId =
    process.env.ELEVENLABS_VOICE_ID?.trim() || state.voiceId || '';

  if (!apiKey) {
    console.error(
      '[PVC] ELEVENLABS_API_KEY belum tersedia di environment server atau .env.local.'
    );
    process.exitCode = 1;
    return;
  }

  // 1. Jika voice_id sudah tersedia, cek akses terlebih dahulu agar tidak membuat clone kedua.
  if (existingVoiceId) {
    const access = await checkElevenLabsVoiceAccess({
      apiKey,
      voiceId: existingVoiceId,
    });
    if (access.accessible) {
      console.log(
        `[PVC] Suara dapat diakses: ${access.name} (category=${access.category}, state=${access.fineTuningState ?? 'ready'})`
      );
      if (!args.includes('--samples=') && !args.includes('--train')) {
        return;
      }
    } else {
      console.warn(`[PVC] ${access.reason}`);
      if (!args.includes('--create')) {
        process.exitCode = 1;
        return;
      }
    }
  }

  // 2. Buat PVC baru hanya jika diminta eksplisit dan belum ada voice_id tersimpan.
  let voiceId = existingVoiceId;
  if (args.includes('--create')) {
    if (voiceId) {
      console.log('[PVC] voice_id sudah tersimpan, melewati pembuatan clone baru.');
    } else {
      const nameArg = args.find((a) => a.startsWith('--name='));
      const name = nameArg ? nameArg.slice('--name='.length) : 'Kotoba-Note-N5-Teacher';
      const created = await createPvcVoice({ apiKey, name, language: 'ja' });
      voiceId = created.voice_id;
      savePvcState({ voiceId, name, createdAt: new Date().toISOString() });
      console.log('[PVC] Profil PVC dibuat dan voice_id disimpan di server/.cache/pvc-state.json.');
    }
  }

  if (!voiceId) {
    console.log(
      '[PVC] Belum ada voice_id. Jalankan dengan --create --samples=path1.wav,path2.wav atau isi ELEVENLABS_VOICE_ID di .env.local.'
    );
    return;
  }

  // 3. Unggah sampel rekaman suara asli bila diberikan.
  const samplesArg = args.find((a) => a.startsWith('--samples='));
  if (samplesArg) {
    const files = samplesArg
      .slice('--samples='.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (files.length > 0) {
      await uploadPvcSamples({ apiKey, voiceId, filePaths: files });
      console.log(
        `[PVC] ${files.length} berkas sampel berhasil diunggah. Selesaikan verifikasi suara di dashboard ElevenLabs sebelum menjalankan --train.`
      );
    }
  }

  // 4. Jalankan pelatihan model bila diminta (--train).
  if (args.includes('--train')) {
    await triggerPvcTraining({
      apiKey,
      voiceId,
      modelId: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
    });
    console.log('[PVC] Pelatihan PVC dimulai. Gunakan voice_id yang sama di ELEVENLABS_VOICE_ID.');
  }
}

main().catch((err) => {
  console.error('[PVC] Error:', err.message);
  process.exitCode = 1;
});

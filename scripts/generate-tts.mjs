import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const PUBLIC_AUDIO_DIR = path.join(ROOT_DIR, 'public', 'audio');
const MANIFEST_PATH = path.join(ROOT_DIR, 'src', 'data', 'audio-manifest.json');
const SAMPLE_IDS = ['ex-1-1-a', 'ex-2-4-gakkou', 'ex-4-5-ikura'];

function loadEnvLocal() {
  const envPath = path.join(ROOT_DIR, '.env.local');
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

async function loadProjectModules() {
  const tempBundle = path.join(ROOT_DIR, 'node_modules', '.cache', 'tts-data-bundle.mjs');
  mkdirSync(path.dirname(tempBundle), { recursive: true });
  await build({
    stdin: {
      contents: `
        export { CONTENT_PACKS } from './src/data/registry.ts';
        export { mergeContentPacks } from './src/data/authoring.ts';
        export { VOICE_PROFILE } from './src/utils/voiceProfile.ts';
      `,
      resolveDir: ROOT_DIR,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: tempBundle,
    logLevel: 'silent',
  });
  return import(`${pathToFileURL(tempBundle).href}?t=${Date.now()}`);
}

function computeContentHash(example, profile) {
  const payload = JSON.stringify({
    speechText: example.speechText,
    dialogueLines: example.dialogueLines ?? null,
    provider: profile.ttsProvider,
    voice: profile.ttsVoice,
    profileVersion: profile.profileVersion,
  });
  return createHash('sha256').update(payload).digest('hex').slice(0, 8);
}

function buildTtsPrompt(example, profile) {
  if (example.dialogueLines && example.dialogueLines.length > 0) {
    const script = example.dialogueLines
      .map((line) => `${line.speaker}: ${line.japanese}`)
      .join('\n');
    return `${profile.ttsInstruction}\n\nBacakan dialog bahasa Jepang berikut:\n${script}`;
  }
  return `${profile.ttsInstruction}\n\nUcapkan dalam bahasa Jepang:\n${example.speechText}`;
}

async function synthesizeWithGemini({ apiKey, model, voice, lang, prompt }) {
  const url = 'https://generativelanguage.googleapis.com/v1/interactions';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      model,
      input: prompt,
      response_modalities: ['audio'],
      generation_config: {
        speech_config: [{ voice: voice.toLowerCase(), language: lang }],
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini TTS HTTP ${res.status}: ${errBody}`);
  }

  const data = await res.json();
  for (const step of data.steps ?? []) {
    if (step.type === 'model_output') {
      for (const content of step.content ?? []) {
        if (content.type === 'audio' && content.data) {
          return {
            buffer: Buffer.from(content.data, 'base64'),
            mimeType: content.mime_type || 'audio/wav',
          };
        }
      }
    }
  }
  throw new Error('Respons Gemini TTS tidak mengandung output audio.');
}

function extensionFromMime(mimeType) {
  if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return 'mp3';
  if (mimeType.includes('ogg')) return 'ogg';
  return 'wav';
}

async function main() {
  loadEnvLocal();
  const args = process.argv.slice(2);
  const samplesOnly = args.includes('--samples');
  const dryRun = args.includes('--dry-run');
  const idsArg = args.find((a) => a.startsWith('--ids='));

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const { CONTENT_PACKS, mergeContentPacks, VOICE_PROFILE } = await loadProjectModules();
  const merged = mergeContentPacks(CONTENT_PACKS);

  let targetExamples = merged.examples;
  if (samplesOnly) {
    const sampleSet = new Set(SAMPLE_IDS);
    targetExamples = targetExamples.filter((ex) => sampleSet.has(ex.id));
  } else if (idsArg) {
    const idSet = new Set(idsArg.slice('--ids='.length).split(',').map((s) => s.trim()));
    targetExamples = targetExamples.filter((ex) => idSet.has(ex.id));
  }

  const manifest = existsSync(MANIFEST_PATH)
    ? JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'))
    : { provider: VOICE_PROFILE.ttsProvider, voice: VOICE_PROFILE.ttsVoice, profileVersion: VOICE_PROFILE.profileVersion, entries: {} };

  manifest.provider = VOICE_PROFILE.ttsProvider;
  manifest.voice = VOICE_PROFILE.ttsVoice;
  manifest.profileVersion = VOICE_PROFILE.profileVersion;
  manifest.entries = manifest.entries ?? {};

  const toGenerate = [];
  for (const ex of targetExamples) {
    const hash = computeContentHash(ex, VOICE_PROFILE);
    const prev = manifest.entries[ex.id];
    const prevDiskPath = prev?.file ? path.join(ROOT_DIR, 'public', prev.file) : null;
    if (prev && prev.hash === hash && prevDiskPath && existsSync(prevDiskPath)) {
      continue;
    }
    toGenerate.push({ ex, hash });
  }

  console.log(
    `[TTS] Provider: ${VOICE_PROFILE.ttsProvider} | Suara: ${VOICE_PROFILE.ttsVoice} | Profil: ${VOICE_PROFILE.profileVersion}`
  );
  console.log(
    `[TTS] Total materi target: ${targetExamples.length}, perlu dibuat/diperbarui: ${toGenerate.length}`
  );

  if (dryRun) {
    for (const item of toGenerate.slice(0, 10)) {
      console.log(`  - [dry-run] ${item.ex.id} (${item.hash}): ${item.ex.speechText}`);
    }
    if (toGenerate.length > 10) {
      console.log(`  ... dan ${toGenerate.length - 10} materi lainnya.`);
    }
    return;
  }

  if (toGenerate.length === 0) {
    console.log('[TTS] Semua audio target sudah mutakhir. Tidak ada yang perlu dibuat ulang.');
    return;
  }

  if (!apiKey) {
    console.error(
      '[TTS] Kredensial belum tersedia. Isi variabel lingkungan GEMINI_API_KEY (atau GOOGLE_API_KEY) lalu jalankan ulang perintah ini.'
    );
    process.exitCode = 1;
    return;
  }

  mkdirSync(PUBLIC_AUDIO_DIR, { recursive: true });

  for (const { ex, hash } of toGenerate) {
    const prompt = buildTtsPrompt(ex, VOICE_PROFILE);
    const { buffer, mimeType } = await synthesizeWithGemini({
      apiKey,
      model: VOICE_PROFILE.ttsProvider,
      voice: VOICE_PROFILE.ttsVoice,
      lang: VOICE_PROFILE.lang,
      prompt,
    });
    const ext = extensionFromMime(mimeType);
    const filename = `${ex.id}--${hash}.${ext}`;
    const publicRel = `/audio/${filename}`;
    const diskPath = path.join(PUBLIC_AUDIO_DIR, filename);

    // Hapus file versi lama untuk ID yang sama agar folder public/audio tetap bersih.
    const prev = manifest.entries[ex.id];
    if (prev?.file && prev.file !== publicRel) {
      const oldPath = path.join(ROOT_DIR, 'public', prev.file);
      if (existsSync(oldPath)) rmSync(oldPath, { force: true });
    }

    writeFileSync(diskPath, buffer);
    manifest.entries[ex.id] = {
      file: publicRel,
      hash,
      speechText: ex.speechText,
      mimeType,
      generatedAt: new Date().toISOString(),
    };
    writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    console.log(`[TTS] Tersimpan: public${publicRel} (${buffer.length} byte)`);
  }
}

main().catch((err) => {
  console.error('[TTS] Gagal membuat audio:', err.message);
  process.exitCode = 1;
});

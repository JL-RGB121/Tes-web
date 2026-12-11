import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  addSharedVoiceToAccount,
  computeTtsCacheKey,
  DEFAULT_VOICE_SETTINGS,
  fetchAccountVoices,
  fetchSharedVoices,
  getServerTtsStatus,
  pickVoicePreview,
  saveVoiceSelection,
  synthesizeElevenLabsSpeech,
  TtsNotConfiguredError,
} from './elevenlabs-tts.mjs';

describe('Backend ElevenLabs PVC TTS', () => {
  it('melaporkan status default suara bawaan tanpa membocorkan kredensial', () => {
    const tmpRoot = mkdtempSync(path.join(os.tmpdir(), 'el-status-test-'));
    try {
      const status = getServerTtsStatus({}, tmpRoot);
      expect(status.configured).toBe(false);
      expect(status.hasApiKey).toBe(false);
      expect(status.hasVoiceId).toBe(true);
      expect(status.activeVoiceId).toBe('Ly3eqwTkQpOSfkzZ1tl0');
      expect(status.activeVoiceName).toBe('Rin Kanzaki - Soft & Elegant Japanese');
      expect(status.modelId).toBe('eleven_multilingual_v2');
      expect(JSON.stringify(status)).not.toContain('ELEVENLABS_API_KEY');
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('menolak permintaan dengan TtsNotConfiguredError (503) bila env belum diisi', async () => {
    await expect(
      synthesizeElevenLabsSpeech({
        text: 'おはようございます',
        env: {},
      })
    ).rejects.toBeInstanceOf(TtsNotConfiguredError);
  });

  it('mengirim teks Jepang asli ke ElevenLabs dan memakai cache pada pemutaran ulang', async () => {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'el-tts-test-'));
    try {
      const fetchMock = vi.fn(async () => ({
        ok: true,
        status: 200,
        arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
      }));

      const env = {
        ELEVENLABS_API_KEY: 'dummy-test-key',
        ELEVENLABS_VOICE_ID: 'voice-test-123',
        ELEVENLABS_MODEL_ID: 'eleven_multilingual_v2',
      };

      const first = await synthesizeElevenLabsSpeech({
        text: 'おはようございます',
        env,
        cacheDir: tmpDir,
        fetchImpl: fetchMock as unknown as typeof fetch,
      });
      expect(first.cacheHit).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      const sentBody = JSON.parse(String(init.body));
      expect(sentBody.text).toBe('おはようございます');
      expect(sentBody.language_code).toBe('ja');
      expect(sentBody.model_id).toBe('eleven_multilingual_v2');

      // Pemutaran ulang kalimat yang sama tidak memanggil API lagi.
      const repeat = await synthesizeElevenLabsSpeech({
        text: 'おはようございます',
        env,
        cacheDir: tmpDir,
        fetchImpl: fetchMock as unknown as typeof fetch,
      });
      expect(repeat.cacheHit).toBe(true);
      expect(repeat.cacheKey).toBe(first.cacheKey);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Kalimat kedua: わたしはジュマイディルです
      const secondSentence = await synthesizeElevenLabsSpeech({
        text: 'わたしはジュマイディルです',
        env,
        cacheDir: tmpDir,
        fetchImpl: fetchMock as unknown as typeof fetch,
      });
      expect(secondSentence.cacheHit).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // Perubahan voice_id menghasilkan kunci cache baru.
      const keyA = computeTtsCacheKey({
        text: 'わたしはジュマイディルです',
        voiceId: 'voice-A',
        modelId: 'eleven_multilingual_v2',
        voiceSettings: DEFAULT_VOICE_SETTINGS,
      });
      const keyB = computeTtsCacheKey({
        text: 'わたしはジュマイディルです',
        voiceId: 'voice-B',
        modelId: 'eleven_multilingual_v2',
        voiceSettings: DEFAULT_VOICE_SETTINGS,
      });
      expect(keyA).not.toBe(keyB);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('memprioritaskan preview bahasa Jepang dari verified_languages dan menandai bila non-Jepang', () => {
    const jaPref = pickVoicePreview({
      preview_url: 'https://example.com/en.mp3',
      language: 'en',
      verified_languages: [
        { language: 'en', preview_url: 'https://example.com/en.mp3' },
        { language: 'ja', preview_url: 'https://example.com/ja.mp3' },
      ],
    });
    expect(jaPref.previewUrl).toBe('https://example.com/ja.mp3');
    expect(jaPref.previewIsJapanese).toBe(true);

    const nonJa = pickVoicePreview({
      preview_url: 'https://example.com/en.mp3',
      language: 'en',
      verified_languages: [],
    });
    expect(nonJa.previewUrl).toBe('https://example.com/en.mp3');
    expect(nonJa.previewIsJapanese).toBe(false);
    expect(nonJa.previewLanguageLabel).toBe('en');
  });

  it('memuat Suara Akun, Voice Library, menambah suara, dan menyimpan voice_id aktif', async () => {
    const tmpRoot = mkdtempSync(path.join(os.tmpdir(), 'el-voice-cfg-'));
    try {
      const fetchMock = vi.fn(async (url: string) => {
        if (url.includes('/v2/voices')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              voices: [{ voice_id: 'v-acc-1', name: 'Haruka', labels: { language: 'ja', accent: 'Tokyo' }, preview_url: 'https://example.com/h.mp3' }],
              has_more: false,
              next_page_token: null,
            }),
          };
        }
        if (url.includes('/v1/shared-voices')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              voices: [{ voice_id: 'v-lib-1', public_owner_id: 'owner-1', name: 'Kenji', language: 'ja', accent: 'Standard', preview_url: 'https://example.com/k.mp3' }],
              has_more: true,
            }),
          };
        }
        if (url.includes('/v1/voices/add/')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ voice_id: 'v-added-1' }),
          };
        }
        return { ok: false, status: 404, text: async () => 'not found' };
      });

      const acc = await fetchAccountVoices({ apiKey: 'k', fetchImpl: fetchMock as unknown as typeof fetch });
      expect(acc.voices[0].name).toBe('Haruka');

      const shared = await fetchSharedVoices({ apiKey: 'k', language: 'ja', fetchImpl: fetchMock as unknown as typeof fetch });
      expect(shared.voices[0].publicOwnerId).toBe('owner-1');
      expect(shared.hasMore).toBe(true);

      const added = await addSharedVoiceToAccount({
        apiKey: 'k',
        publicOwnerId: 'owner-1',
        voiceId: 'v-lib-1',
        newName: 'Kenji',
        fetchImpl: fetchMock as unknown as typeof fetch,
      });
      expect(added.voiceId).toBe('v-added-1');

      saveVoiceSelection(tmpRoot, { voiceId: added.voiceId, voiceName: 'Kenji', source: 'library' });
      const status = getServerTtsStatus({}, tmpRoot);
      expect(status.activeVoiceId).toBe('v-added-1');
      expect(status.activeVoiceName).toBe('Kenji');
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('membedakan 401 missing_permissions (voices_write) dari API key tidak valid dan mempertahankan suara aktif', async () => {
    const tmpRoot = mkdtempSync(path.join(os.tmpdir(), 'el-perm-test-'));
    try {
      saveVoiceSelection(tmpRoot, { voiceId: 'voice-lama', voiceName: 'Suara Lama', source: 'account' });

      const missingPermFetch = vi.fn(async () => ({
        ok: false,
        status: 401,
        text: async () =>
          JSON.stringify({
            detail: {
              status: 'missing_permissions',
              message: 'The API key you used is missing the permission voices_write to execute this operation.',
            },
          }),
      }));

      await expect(
        addSharedVoiceToAccount({
          apiKey: 'secret-key-xyz',
          publicOwnerId: 'owner-1',
          voiceId: 'v-lib-1',
          newName: 'Rin Kanzaki',
          fetchImpl: missingPermFetch as unknown as typeof fetch,
        })
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'ELEVENLABS_MISSING_VOICES_WRITE',
        message:
          'API key ElevenLabs belum punya izin Voices Write. Aktifkan izin ini di ElevenLabs → API Keys, lalu coba lagi.',
      });

      const invalidKeyFetch = vi.fn(async () => ({
        ok: false,
        status: 401,
        text: async () =>
          JSON.stringify({
            detail: { status: 'invalid_api_key', message: 'Invalid API key' },
          }),
      }));

      await expect(
        addSharedVoiceToAccount({
          apiKey: 'secret-key-xyz',
          publicOwnerId: 'owner-1',
          voiceId: 'v-lib-1',
          newName: 'Rin Kanzaki',
          fetchImpl: invalidKeyFetch as unknown as typeof fetch,
        })
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'ELEVENLABS_INVALID_API_KEY',
      });

      // Suara aktif sebelumnya tetap terjaga setelah gagal izin.
      const status = getServerTtsStatus({}, tmpRoot);
      expect(status.activeVoiceId).toBe('voice-lama');
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});

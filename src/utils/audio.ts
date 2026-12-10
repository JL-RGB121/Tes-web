import audioManifest from '../data/audio-manifest.json';
import type { AudioExample } from '../types/curriculum';
import { VOICE_PROFILE } from './voiceProfile';

interface ManifestEntry {
  file: string;
  hash: string;
}

const MANIFEST_ENTRIES = (audioManifest.entries ?? {}) as Record<string, ManifestEntry>;

export type PlaybackSpeedMode = 'normal' | 'slow';

export interface AudioPlayCallbacks {
  onStart?: (mode: PlaybackSpeedMode) => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface AudioSupportStatus {
  hasAudioFile: boolean;
  hasSpeechSynthesis: boolean;
  hasJapaneseVoice: boolean;
  isJapaneseAudioAvailable: boolean;
  voiceName?: string;
}

let activeAudioElement: HTMLAudioElement | null = null;
let activeFetchController: AbortController | null = null;
let activePlayToken = 0;

/** Cache Blob URL di memori klien per (voiceId + model + bahasa + teks Jepang) agar klik ulang tidak memanggil API lagi. */
const clientTtsBlobCache = new Map<string, string>();
let activeClientVoiceId = 'Xb7hH8MSUJpSbSDYk0k2';
const ACTIVE_CLIENT_MODEL_ID = 'eleven_multilingual_v2';
const ACTIVE_CLIENT_LANG = 'ja';
let elevenLabsBackendDisabled = false;

export function setClientActiveVoiceId(voiceId?: string | null): void {
  const next = voiceId?.trim() || 'Xb7hH8MSUJpSbSDYk0k2';
  if (next !== activeClientVoiceId) {
    activeClientVoiceId = next;
    elevenLabsBackendDisabled = false;
  }
}

export function getClientTtsCacheSize(): number {
  return clientTtsBlobCache.size;
}

export function resetAudioClientStateForTests(): void {
  stopAllAudio();
  for (const url of clientTtsBlobCache.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // Abaikan di lingkungan tanpa URL.revokeObjectURL.
    }
  }
  clientTtsBlobCache.clear();
  elevenLabsBackendDisabled = false;
}

export function invalidateClientTtsCache(): void {
  resetAudioClientStateForTests();
}

export async function playPreviewUrl(
  previewUrl: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: (msg: string) => void }
): Promise<void> {
  stopAllAudio();
  const token = activePlayToken;
  callbacks?.onStart?.();
  try {
    await playAudioUrl(previewUrl, 1.0, token);
    if (token === activePlayToken) {
      callbacks?.onEnd?.();
    }
  } catch (err) {
    if (token === activePlayToken) {
      callbacks?.onError?.(
        err instanceof Error ? err.message : 'Gagal memutar preview suara.'
      );
      callbacks?.onEnd?.();
    }
  }
}

export async function playTestJapaneseSentence(
  voiceId: string,
  text: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: (msg: string) => void }
): Promise<void> {
  stopAllAudio();
  const token = activePlayToken;
  callbacks?.onStart?.();

  const controller = new AbortController();
  activeFetchController = controller;
  try {
    const res = await fetch('/api/tts/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voiceId, text }),
      signal: controller.signal,
    });
    if (token !== activePlayToken) return;
    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(payload.message || `Gagal membuat audio tes (HTTP ${res.status}).`);
    }
    const blob = await res.blob();
    if (token !== activePlayToken) return;
    const objectUrl = URL.createObjectURL(blob);
    try {
      await playAudioUrl(objectUrl, VOICE_PROFILE.normalRate, token);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
    if (token === activePlayToken) {
      callbacks?.onEnd?.();
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    if (token === activePlayToken) {
      callbacks?.onError?.(
        err instanceof Error ? err.message : 'Gagal memutar tes kalimat N5.'
      );
      callbacks?.onEnd?.();
    }
  } finally {
    if (activeFetchController === controller) {
      activeFetchController = null;
    }
  }
}

export function resolveRecordedAudioSrc(example?: AudioExample): string | undefined {
  if (!example) return undefined;
  return (
    example.audioSrc ??
    MANIFEST_ENTRIES[example.id]?.file ??
    VOICE_PROFILE.recordedSamples[example.id]
  );
}

export function stopAllAudio(): void {
  activePlayToken += 1;
  if (activeFetchController) {
    activeFetchController.abort();
    activeFetchController = null;
  }
  if (activeAudioElement) {
    activeAudioElement.pause();
    activeAudioElement.currentTime = 0;
    activeAudioElement = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Abaikan jika browser membatasi cancel.
    }
  }
}

export function getJapaneseVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return undefined;
  }
  const voices = window.speechSynthesis.getVoices();
  const jaVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('ja')
  );
  if (jaVoices.length === 0) return undefined;

  for (const preferred of VOICE_PROFILE.preferredVoiceNames) {
    const match = jaVoices.find((v) =>
      v.name.toLowerCase().includes(preferred.toLowerCase())
    );
    if (match) return match;
  }

  return (
    jaVoices.find((v) => v.lang.toLowerCase() === 'ja-jp' && v.localService) ??
    jaVoices.find((v) => v.lang.toLowerCase() === 'ja-jp') ??
    jaVoices[0]
  );
}

export function getAudioSupportStatus(example?: AudioExample): AudioSupportStatus {
  const hasAudioFile = Boolean(resolveRecordedAudioSrc(example));
  const hasSpeechSynthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const jaVoice = hasSpeechSynthesis ? getJapaneseVoice() : undefined;
  const hasJapaneseVoice = Boolean(jaVoice);
  return {
    hasAudioFile,
    hasSpeechSynthesis,
    hasJapaneseVoice,
    isJapaneseAudioAvailable: hasAudioFile || hasJapaneseVoice,
    voiceName: jaVoice?.name,
  };
}

function playAudioUrl(url: string, rate: number, token: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (token !== activePlayToken) {
      resolve();
      return;
    }
    const audio = new Audio(url);
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    const legacyAudio = audio as HTMLAudioElement & {
      webkitPreservesPitch?: boolean;
      mozPreservesPitch?: boolean;
    };
    legacyAudio.webkitPreservesPitch = true;
    legacyAudio.mozPreservesPitch = true;
    activeAudioElement = audio;

    audio.onended = () => {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      resolve();
    };
    audio.onerror = () => {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      reject(new Error('Gagal memutar berkas audio.'));
    };
    void audio.play().catch(reject);
  });
}

async function fetchElevenLabsAudioUrl(
  japaneseText: string,
  token: number
): Promise<string | null> {
  if (elevenLabsBackendDisabled || typeof fetch === 'undefined') {
    return null;
  }

  const cacheKey = `${activeClientVoiceId}::${ACTIVE_CLIENT_MODEL_ID}::${ACTIVE_CLIENT_LANG}::${japaneseText}`;
  const cachedUrl = clientTtsBlobCache.get(cacheKey);
  if (cachedUrl) {
    return cachedUrl;
  }

  const controller = new AbortController();
  activeFetchController = controller;

  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: japaneseText }),
      signal: controller.signal,
    });

    if (token !== activePlayToken) return null;

    if (res.status === 503) {
      elevenLabsBackendDisabled = true;
      return null;
    }
    if (!res.ok) {
      return null;
    }

    const serverVoiceId = res.headers.get('X-TTS-Voice-Id') || activeClientVoiceId;
    const serverModelId = res.headers.get('X-TTS-Model') || ACTIVE_CLIENT_MODEL_ID;
    activeClientVoiceId = serverVoiceId;

    const blob = await res.blob();
    if (token !== activePlayToken) return null;

    const objectUrl = URL.createObjectURL(blob);
    clientTtsBlobCache.set(
      `${serverVoiceId}::${serverModelId}::${ACTIVE_CLIENT_LANG}::${japaneseText}`,
      objectUrl
    );
    return objectUrl;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return null;
    }
    return null;
  } finally {
    if (activeFetchController === controller) {
      activeFetchController = null;
    }
  }
}

function speakSegment(
  text: string,
  rate: number,
  token: number,
  voice?: SpeechSynthesisVoice
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (token !== activePlayToken) {
      resolve();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      reject(new Error('Browser ini belum mendukung pembaca suara bawaan.'));
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = VOICE_PROFILE.lang;
    utterance.rate = rate;
    utterance.pitch = VOICE_PROFILE.pitch;
    if (voice) {
      utterance.voice = voice;
    }

    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    utterance.onend = finish;
    utterance.onerror = (event) => {
      if (!settled) {
        settled = true;
        if (event.error === 'interrupted' || event.error === 'canceled') {
          resolve();
        } else {
          reject(new Error('Suara Jepang tidak dapat diputar di perangkat ini.'));
        }
      }
    };

    const safetyMs = Math.max(2500, text.length * 420);
    window.setTimeout(finish, safetyMs);
    window.speechSynthesis.speak(utterance);
  });
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function playAudioExample(
  example: AudioExample,
  mode: PlaybackSpeedMode,
  callbacks?: AudioPlayCallbacks
): Promise<void> {
  stopAllAudio();
  const token = activePlayToken;

  const rate =
    mode === 'slow'
      ? (example.slowRate ?? VOICE_PROFILE.slowRate)
      : (example.normalRate ?? VOICE_PROFILE.normalRate);

  callbacks?.onStart?.(mode);

  const segments =
    example.dialogueLines && example.dialogueLines.length > 0
      ? example.dialogueLines.map((line) => line.japanese)
      : [example.speechText];

  // 1. Utamakan berkas audio lokal hasil generasi (mis. public/audio/ohayou.wav) jika tersedia dan bisa diputar.
  const recordedSrc = resolveRecordedAudioSrc(example);
  if (recordedSrc) {
    try {
      await playAudioUrl(recordedSrc, rate, token);
      if (token === activePlayToken) {
        callbacks?.onEnd?.();
      }
      return;
    } catch {
      if (token !== activePlayToken) return;
      // Lanjutkan ke backend TTS atau suara browser ja-JP bila file belum dibuat.
    }
  }

  // 2. Gunakan backend ElevenLabs PVC TTS (hanya mengirim teks Jepang asli, dengan cache klien & server).
  if (!elevenLabsBackendDisabled) {
    try {
      let allPlayedViaBackend = true;
      for (let i = 0; i < segments.length; i += 1) {
        if (token !== activePlayToken) return;
        const blobUrl = await fetchElevenLabsAudioUrl(segments[i], token);
        if (token !== activePlayToken) return;
        if (!blobUrl) {
          allPlayedViaBackend = false;
          break;
        }
        await playAudioUrl(blobUrl, rate, token);
        if (i < segments.length - 1 && token === activePlayToken) {
          await waitMs(
            mode === 'slow'
              ? VOICE_PROFILE.dialoguePauseSlowMs
              : VOICE_PROFILE.dialoguePauseNormalMs
          );
        }
      }
      if (allPlayedViaBackend && token === activePlayToken) {
        callbacks?.onEnd?.();
        return;
      }
    } catch {
      if (token !== activePlayToken) return;
    }
  }

  // 3. Fallback ke suara browser ja-JP sesuai profil terpusat.
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onError?.(
      'Suara Jepang tidak tersedia di browser ini. Gunakan latihan baca pengganti di bawah atau buka di Chrome/Edge terbaru.'
    );
    callbacks?.onEnd?.();
    return;
  }

  const voice = getJapaneseVoice();
  if (!voice) {
    callbacks?.onError?.(
      'Suara bahasa Jepang (ja-JP) belum terpasang di browser/perangkat ini. Gunakan panduan pelafalan atau latihan pengganti tanpa audio.'
    );
    callbacks?.onEnd?.();
    return;
  }

  try {
    for (let i = 0; i < segments.length; i += 1) {
      if (token !== activePlayToken) return;
      await speakSegment(segments[i], rate, token, voice);
      if (i < segments.length - 1 && token === activePlayToken) {
        await waitMs(
          mode === 'slow'
            ? VOICE_PROFILE.dialoguePauseSlowMs
            : VOICE_PROFILE.dialoguePauseNormalMs
        );
      }
    }
    if (token === activePlayToken) {
      callbacks?.onEnd?.();
    }
  } catch (err) {
    if (token === activePlayToken) {
      callbacks?.onError?.(
        err instanceof Error
          ? err.message
          : 'Suara Jepang gagal diputar di perangkat ini.'
      );
      callbacks?.onEnd?.();
    }
  }
}

export async function playKanaSequence(
  kanaList: string[],
  callbacks?: {
    onItemStart?: (kana: string, index: number) => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): Promise<void> {
  stopAllAudio();
  const token = activePlayToken;
  const rate = VOICE_PROFILE.normalRate;

  try {
    for (let i = 0; i < kanaList.length; i += 1) {
      if (token !== activePlayToken) return;
      const kana = kanaList[i];
      callbacks?.onItemStart?.(kana, i);

      let played = false;
      if (!elevenLabsBackendDisabled) {
        const blobUrl = await fetchElevenLabsAudioUrl(kana, token);
        if (token !== activePlayToken) return;
        if (blobUrl) {
          await playAudioUrl(blobUrl, rate, token);
          played = true;
        }
      }

      if (!played) {
        const voice = getJapaneseVoice();
        if (!voice) {
          callbacks?.onError?.(
            'Suara Jepang belum tersedia. Gunakan catatan baca di bawah.'
          );
          callbacks?.onEnd?.();
          return;
        }
        await speakSegment(kana, rate, token, voice);
      }

      if (i < kanaList.length - 1 && token === activePlayToken) {
        await waitMs(450);
      }
    }

    if (token === activePlayToken) {
      callbacks?.onEnd?.();
    }
  } catch (err) {
    if (token === activePlayToken) {
      callbacks?.onError?.(
        err instanceof Error ? err.message : 'Gagal memutar urutan kana.'
      );
      callbacks?.onEnd?.();
    }
  }
}

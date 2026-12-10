/**
 * Pusat pengaturan suara pembelajaran bahasa Jepang.
 * Seluruh pelajaran (huruf, kosakata, kalimat, dialog, dan soal menyimak)
 * otomatis memakai profil ini melalui `src/utils/audio.ts` dan `scripts/generate-tts.mjs`.
 */
export interface VoiceProfileConfig {
  lang: string;
  /** Model & suara AI TTS untuk generator file audio statis. */
  ttsProvider: 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts';
  ttsVoice: string;
  profileVersion: string;
  ttsInstruction: string;
  /** Prioritas nama suara ja-JP browser bila file audio belum dibuat. */
  preferredVoiceNames: string[];
  normalRate: number;
  slowRate: number;
  pitch: number;
  dialoguePauseNormalMs: number;
  dialoguePauseSlowMs: number;
  /**
   * Peta opsional ID contoh (`AudioExample.id`) ke berkas rekaman berizin.
   * File hasil generator otomatis dibaca dari `src/data/audio-manifest.json`.
   */
  recordedSamples: Record<string, string>;
}

export const VOICE_PROFILE: VoiceProfileConfig = {
  lang: 'ja-JP',
  ttsProvider: 'gemini-3.8-flash-tts',
  ttsVoice: 'Kore',
  profileVersion: 'v1',
  ttsInstruction:
    'Ucapkan sebagai pengajar bahasa Jepang pemula yang ramah, lembut, dan jelas. Pertahankan tempo bicara alami, bedakan vokal panjang dan pendek secara akurat, beri jeda jelas pada っ kecil, dan naikkan intonasi secara wajar pada kalimat tanya.',
  preferredVoiceNames: [
    'Microsoft Nanami Online (Natural)',
    'Microsoft Nanami',
    'Google 日本語',
    'Kyoko',
    'O-Ren',
    'Microsoft Haruka',
    'Microsoft Ayumi',
  ],
  normalRate: 0.92,
  slowRate: 0.64,
  pitch: 1.03,
  dialoguePauseNormalMs: 240,
  dialoguePauseSlowMs: 420,
  recordedSamples: {
    'ex-4-1-ohayou': '/audio/ohayou.wav',
    'ex-4-1-jumaidil': '/audio/hajimemashite.wav',
  },
};

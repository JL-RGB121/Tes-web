/**
 * Efek suara jawaban benar dan salah berbasis Web Audio API.
 * Volume diatur lebih rendah daripada suara pelafalan agar tidak mengganggu.
 */

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => undefined);
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freqHz: number,
  startOffsetSec: number,
  durationSec: number,
  peakGain: number
): void {
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqHz, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

/**
 * Efek jawaban benar: bunyi "ting-ting" lembut dua nada naik (~0,3 detik).
 */
export function playCorrectEffect(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, 880, 0, 0.13, 0.09); // A5
    playTone(ctx, 1318.51, 0.11, 0.19, 0.1); // E6 (total ~0,30 dtk)
  } catch {
    // Abaikan kegagalan Web Audio API.
  }
}

/**
 * Efek jawaban salah: dua nada turun pendek dan halus (~0,25 detik).
 */
export function playWrongEffect(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    playTone(ctx, 392, 0, 0.12, 0.085); // G4
    playTone(ctx, 311.13, 0.1, 0.15, 0.085); // Eb4 (total ~0,25 dtk)
  } catch {
    // Abaikan kegagalan Web Audio API.
  }
}

export function playAnswerEffect(isCorrect: boolean, enabled: boolean): void {
  if (!enabled) return;
  if (isCorrect) {
    playCorrectEffect();
  } else {
    playWrongEffect();
  }
}

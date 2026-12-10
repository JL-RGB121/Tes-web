import { useEffect, useState } from 'react';
import { Gauge, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { AudioExample } from '../types/curriculum';
import {
  getAudioSupportStatus,
  playAudioExample,
  stopAllAudio,
  type PlaybackSpeedMode,
} from '../utils/audio';

interface AudioControlsProps {
  example: AudioExample;
  compact?: boolean;
  onUnavailable?: () => void;
}

export function AudioControls({
  example,
  compact = false,
  onUnavailable,
}: AudioControlsProps) {
  const [playingMode, setPlayingMode] = useState<PlaybackSpeedMode | null>(null);
  const [lastMode, setLastMode] = useState<PlaybackSpeedMode>('normal');
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState(() =>
    getAudioSupportStatus(example)
  );

  useEffect(() => {
    setPlayingMode(null);
    setStatusNote(null);
    const nextStatus = getAudioSupportStatus(example);
    setVoiceStatus(nextStatus);
    if (!nextStatus.isJapaneseAudioAvailable) {
      onUnavailable?.();
    }

    const handleVoicesChanged = () => {
      const updated = getAudioSupportStatus(example);
      setVoiceStatus(updated);
      if (!updated.isJapaneseAudioAvailable) {
        onUnavailable?.();
      }
    };

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    }

    return () => {
      stopAllAudio();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.(
          'voiceschanged',
          handleVoicesChanged
        );
      }
    };
  }, [example, onUnavailable]);

  const handlePlay = (mode: PlaybackSpeedMode) => {
    setLastMode(mode);
    setStatusNote(null);
    void playAudioExample(example, mode, {
      onStart: (activeMode) => setPlayingMode(activeMode),
      onEnd: () => setPlayingMode(null),
      onError: (message) => {
        setPlayingMode(null);
        setStatusNote(message);
        onUnavailable?.();
      },
    });
  };

  const showUnavailableGuide = !voiceStatus.isJapaneseAudioAvailable;

  return (
    <div>
      <div className="audio-bar" role="group" aria-label="Kontrol pemutar suara Jepang">
        <button
          type="button"
          className={`audio-btn is-primary ${playingMode === 'normal' ? 'is-playing' : ''}`}
          onClick={() => handlePlay('normal')}
          aria-pressed={playingMode === 'normal'}
        >
          <Volume2 size={18} aria-hidden="true" />
          <span>Dengarkan</span>
        </button>

        <button
          type="button"
          className={`audio-btn ${playingMode === 'slow' ? 'is-playing' : ''}`}
          onClick={() => handlePlay('slow')}
          aria-pressed={playingMode === 'slow'}
        >
          <Gauge size={18} aria-hidden="true" />
          <span>Putar pelan</span>
        </button>

        <button
          type="button"
          className="audio-btn"
          onClick={() => handlePlay(lastMode)}
          aria-label={`Ulangi pemutaran suara (${lastMode === 'slow' ? 'pelan' : 'normal'})`}
        >
          <RotateCcw size={17} aria-hidden="true" />
          <span>Ulangi</span>
        </button>
      </div>

      {playingMode && (
        <p
          aria-live="polite"
          style={{
            margin: '0.5rem 0 0',
            fontSize: '0.84rem',
            fontWeight: 600,
            color: 'var(--accent-indigo)',
          }}
        >
          {playingMode === 'slow'
            ? 'Sedang memutar pelan...'
            : 'Sedang memutar suara...'}
        </p>
      )}

      {statusNote && (
        <p
          role="status"
          style={{
            margin: '0.5rem 0 0',
            fontSize: '0.84rem',
            color: 'var(--err-text)',
          }}
        >
          {statusNote}
        </p>
      )}

      {!statusNote && showUnavailableGuide && (
        <div
          role="note"
          style={{
            marginTop: '0.55rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.45rem',
            fontSize: '0.82rem',
            color: 'var(--hint-text)',
          }}
        >
          <VolumeX size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <span>
            {compact
              ? 'Suara Jepang (ja-JP) tidak terdeteksi di perangkat ini. Gunakan latihan baca pengganti di bawah.'
              : 'Suara Jepang (ja-JP) belum tersedia di browser ini. Anda tetap dapat membaca contoh, romaji, dan catatan pelafalan di bawah (atau aktifkan paket suara Jepang pada pengaturan perangkat).'}
          </span>
        </div>
      )}
    </div>
  );
}

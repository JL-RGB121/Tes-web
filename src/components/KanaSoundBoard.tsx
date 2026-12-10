import { useEffect, useMemo, useState } from 'react';
import { ListMusic, Square, Volume2 } from 'lucide-react';
import type { AudioExample } from '../types/curriculum';
import { playAudioExample, playKanaSequence, stopAllAudio } from '../utils/audio';

export interface KanaSoundItem {
  id: string;
  kana: string;
  romaji: string;
  example: AudioExample;
}

export function extractKanaSoundItems(examples: AudioExample[]): KanaSoundItem[] {
  const items: KanaSoundItem[] = [];
  const seen = new Set<string>();

  for (const ex of examples) {
    if (ex.category === 'kana') {
      if (!seen.has(ex.japanese)) {
        seen.add(ex.japanese);
        items.push({
          id: ex.id,
          kana: ex.japanese,
          romaji: ex.romaji.toUpperCase(),
          example: ex,
        });
      }
      continue;
    }

    // Dukung contoh baris kana yang dipisah '・' (seperti di Modul 2 & 3)
    if (ex.japanese.includes('・') && !ex.japanese.includes('／')) {
      const kanas = ex.japanese.split('・').map((s) => s.trim()).filter(Boolean);
      const romajis = ex.romaji.split(',').map((s) => s.trim()).filter(Boolean);
      if (kanas.length >= 2 && kanas.length === romajis.length) {
        kanas.forEach((kana, idx) => {
          if (!seen.has(kana)) {
            seen.add(kana);
            items.push({
              id: `${ex.id}-${idx}`,
              kana,
              romaji: romajis[idx].toUpperCase(),
              example: {
                id: `${ex.id}-kana-${idx}`,
                japanese: kana,
                kanaReading: kana,
                romaji: romajis[idx],
                indonesian: `Huruf "${romajis[idx]}"`,
                pronunciationNote: ex.pronunciationNote,
                category: 'kana',
                speechText: kana,
              },
            });
          }
        });
      }
    }
  }

  return items;
}

interface KanaSoundBoardProps {
  examples: AudioExample[];
}

export function KanaSoundBoard({ examples }: KanaSoundBoardProps) {
  const items = useMemo(() => extractKanaSoundItems(examples), [examples]);
  const [activeKana, setActiveKana] = useState<string | null>(null);
  const [playingAll, setPlayingAll] = useState(false);

  useEffect(() => {
    setActiveKana(null);
    setPlayingAll(false);
    return () => {
      stopAllAudio();
    };
  }, [items]);

  if (items.length === 0) return null;

  const handlePlaySingle = (item: KanaSoundItem) => {
    setPlayingAll(false);
    void playAudioExample(item.example, 'normal', {
      onStart: () => setActiveKana(item.kana),
      onEnd: () => setActiveKana(null),
      onError: () => setActiveKana(null),
    });
  };

  const handleTogglePlayAll = () => {
    if (playingAll) {
      stopAllAudio();
      setPlayingAll(false);
      setActiveKana(null);
      return;
    }
    setPlayingAll(true);
    void playKanaSequence(
      items.map((item) => item.kana),
      {
        onItemStart: (kana) => setActiveKana(kana),
        onEnd: () => {
          setPlayingAll(false);
          setActiveKana(null);
        },
        onError: () => {
          setPlayingAll(false);
          setActiveKana(null);
        },
      }
    );
  };

  return (
    <div
      className="book-note"
      style={{
        marginBottom: '1rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.65rem',
      }}
      aria-label="Papan tombol pelafalan kana"
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <strong style={{ fontSize: '0.9rem', color: 'var(--ink-primary)' }}>
          Papan Pelafalan Kana (Ketuk huruf untuk mendengar)
        </strong>

        <button
          type="button"
          className={`btn btn-sm ${playingAll ? 'btn-primary' : 'btn-soft'}`}
          onClick={handleTogglePlayAll}
        >
          {playingAll ? (
            <Square size={14} aria-hidden="true" />
          ) : (
            <ListMusic size={15} aria-hidden="true" />
          )}
          <span>{playingAll ? 'Hentikan' : 'Putar Semua'}</span>
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(64px, 1fr))',
          gap: '0.45rem',
        }}
      >
        {items.map((item) => {
          const isActive = activeKana === item.kana;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePlaySingle(item)}
              aria-label={`Dengarkan ${item.romaji} (${item.kana})`}
              aria-pressed={isActive}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.15rem',
                minHeight: 68,
                padding: '0.45rem 0.35rem',
                borderRadius: 'var(--radius-sm)',
                border: isActive
                  ? '2px solid var(--accent-indigo)'
                  : '1.5px solid var(--border-strong)',
                backgroundColor: isActive
                  ? 'var(--bg-indigo-tint)'
                  : 'var(--bg-surface)',
                color: 'var(--ink-primary)',
              }}
            >
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--accent-indigo)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                }}
              >
                <Volume2 size={12} aria-hidden="true" />
                <span>{item.romaji}</span>
              </span>
              <span
                className="jp-text"
                lang="ja"
                style={{ fontSize: '1.45rem', fontWeight: 600, lineHeight: 1.15 }}
              >
                {item.kana}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

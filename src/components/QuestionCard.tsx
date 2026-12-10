import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Delete,
  EyeOff,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { getExampleById } from '../data/catalog';
import type { AudioExample, LessonQuestion, WordTile } from '../types/curriculum';
import { getAudioSupportStatus } from '../utils/audio';
import type { GradedResult, UserAnswerInput } from '../utils/grading';
import { AudioControls } from './AudioControls';

interface QuestionCardProps {
  question: LessonQuestion;
  modeContext: 'guided' | 'final' | 'review';
  answer: UserAnswerInput;
  onChangeAnswer: (next: UserAnswerInput) => void;
  checkedResult?: GradedResult | null;
  onKeyboardSubmit?: () => void;
  disabled?: boolean;
}

function buildNonAudioPromptText(
  question: LessonQuestion,
  ex: AudioExample
): { title: string; body: string; isJapanese?: boolean } {
  if (question.mode === 'kana-card') {
    return {
      title: 'Latihan pengganti (tanpa audio)',
      body: `Pilih huruf yang berbunyi "${ex.romaji}".`,
    };
  }
  if (question.mode === 'word-builder') {
    return {
      title: 'Latihan pengganti (tanpa audio)',
      body: `Susun penulisan Jepang untuk bunyi "${ex.romaji}".`,
    };
  }
  const hasJapaneseOptions = (question.options ?? []).some((opt) =>
    /[\u3040-\u30ff\u4e00-\u9faf]/.test(opt.label)
  );
  if (hasJapaneseOptions) {
    return {
      title: 'Latihan pengganti (tanpa audio)',
      body: `Pilih tulisan Jepang yang tepat untuk "${ex.romaji}" (${ex.indonesian}).`,
    };
  }
  return {
    title: 'Latihan baca pengganti (tanpa audio)',
    body: ex.japanese,
    isJapanese: true,
  };
}

export function QuestionCard({
  question,
  modeContext,
  answer,
  onChangeAnswer,
  checkedResult = null,
  onKeyboardSubmit,
  disabled = false,
}: QuestionCardProps) {
  const [hintOpen, setHintOpen] = useState(false);
  const [nonAudioMode, setNonAudioMode] = useState(false);

  const audioExample = question.audioExampleId
    ? getExampleById(question.audioExampleId)
    : undefined;

  const isLocked = disabled || Boolean(checkedResult);
  const selectedTiles = answer.selectedTiles ?? [];
  const usedTileIds = new Set(selectedTiles.map((tile) => tile.id));

  // Reset hint & mode pengganti setiap kali soal berganti.
  useEffect(() => {
    setHintOpen(false);
    if (audioExample) {
      const support = getAudioSupportStatus(audioExample);
      setNonAudioMode(!support.isJapaneseAudioAvailable);
    } else {
      setNonAudioMode(false);
    }
  }, [question.id, audioExample]);

  const handleAudioUnavailable = useCallback(() => {
    setNonAudioMode(true);
  }, []);

  useEffect(() => {
    if (
      modeContext !== 'final' &&
      checkedResult &&
      !checkedResult.isCorrect &&
      question.hint
    ) {
      setHintOpen(true);
    }
  }, [checkedResult, modeContext, question.hint]);

  const handleSelectOption = (optionId: string) => {
    if (isLocked) return;
    onChangeAnswer({ ...answer, selectedOptionId: optionId });
  };

  const handleAddTile = (tile: WordTile) => {
    if (isLocked) return;
    if (usedTileIds.has(tile.id)) return;
    onChangeAnswer({
      ...answer,
      selectedTiles: [...selectedTiles, tile],
    });
  };

  const handleRemovePlacedTile = (indexToRemove: number) => {
    if (isLocked) return;
    onChangeAnswer({
      ...answer,
      selectedTiles: selectedTiles.filter((_, idx) => idx !== indexToRemove),
    });
  };

  const handleBackspaceTile = () => {
    if (isLocked || selectedTiles.length === 0) return;
    onChangeAnswer({
      ...answer,
      selectedTiles: selectedTiles.slice(0, -1),
    });
  };

  const handleClearTiles = () => {
    if (isLocked || selectedTiles.length === 0) return;
    onChangeAnswer({
      ...answer,
      selectedTiles: [],
    });
  };

  // Dukungan keyboard: angka 1-9 untuk memilih kartu/ubin, Backspace untuk hapus ubin, Enter untuk kirim.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (
        event.key >= '1' &&
        event.key <= '9' &&
        !isLocked
      ) {
        const index = Number(event.key) - 1;
        if (question.mode === 'word-builder') {
          const tile = question.tiles?.[index];
          if (tile && !usedTileIds.has(tile.id)) {
            event.preventDefault();
            handleAddTile(tile);
          }
        } else {
          const opt = question.options?.[index];
          if (opt) {
            event.preventDefault();
            handleSelectOption(opt.id);
          }
        }
        return;
      }

      if (event.key === 'Backspace' && question.mode === 'word-builder' && !isLocked) {
        if (selectedTiles.length > 0) {
          event.preventDefault();
          handleBackspaceTile();
        }
        return;
      }

      if (event.key === 'Escape' && question.mode === 'word-builder' && !isLocked) {
        if (selectedTiles.length > 0) {
          event.preventDefault();
          handleClearTiles();
        }
        return;
      }

      if (event.key === 'Enter' && onKeyboardSubmit) {
        if (target?.tagName === 'BUTTON') return;
        event.preventDefault();
        onKeyboardSubmit();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const canShowTranscriptAfterAnswer = Boolean(checkedResult);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Penanda fase soal */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        <span
          className={`status-pill ${
            modeContext === 'final' ? 'status-available' : 'status-progress'
          }`}
        >
          {modeContext === 'guided' && 'Latihan Terbimbing • Dengan Petunjuk'}
          {modeContext === 'final' && 'Tugas Akhir • Mandiri Tanpa Petunjuk'}
          {modeContext === 'review' && 'Ulasan Materi • Latihan Ulang'}
        </span>

        {modeContext === 'guided' && question.hint && (
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => setHintOpen((prev) => !prev)}
            aria-expanded={hintOpen}
          >
            <Lightbulb size={16} aria-hidden="true" />
            <span>{hintOpen ? 'Tutup petunjuk' : 'Lihat petunjuk'}</span>
          </button>
        )}
      </div>

      {/* Instruksi soal */}
      <h2
        style={{
          margin: 0,
          fontSize: '1.18rem',
          fontWeight: 700,
          lineHeight: 1.45,
          color: 'var(--ink-primary)',
        }}
      >
        {question.promptIndonesian}
      </h2>

      {/* Petunjuk terpandu (hanya untuk guided / review, tidak pernah muncul saat tugas akhir berlangsung) */}
      {modeContext !== 'final' && hintOpen && question.hint && (
        <div className="feedback-box is-hint" role="note">
          <Lightbulb size={19} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div>
            <strong style={{ display: 'block', marginBottom: '0.15rem' }}>
              Petunjuk
            </strong>
            <span style={{ fontSize: '0.92rem' }}>{question.hint}</span>
          </div>
        </div>
      )}

      {/* Isyarat visual (misalnya pukul 07.00, arti kata, atau kata untuk dibaca) */}
      {question.visualCue && (
        <div
          className="book-note"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '0.2rem',
          }}
        >
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--ink-muted)',
            }}
          >
            {question.visualCue.label}
          </span>
          <span
            className="jp-text"
            style={{
              fontSize:
                question.visualCue.value.length <= 10
                  ? 'clamp(1.75rem, 6vw, 2.35rem)'
                  : '1.25rem',
              fontWeight: 700,
              lineHeight: 1.35,
              color: 'var(--ink-primary)',
            }}
            lang="ja"
          >
            {question.visualCue.value}
          </span>
          {question.visualCue.subtext && (
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              {question.visualCue.subtext}
            </span>
          )}
        </div>
      )}

      {/* Pemutar suara untuk soal menyimak */}
      {audioExample && (
        <div
          style={{
            padding: '0.95rem 1rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-warm)',
            backgroundColor: 'var(--bg-paper)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
          }}
        >
          {question.hideTranscriptDuringAttempt &&
            !canShowTranscriptAfterAnswer &&
            !nonAudioMode && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.84rem',
                  color: 'var(--ink-secondary)',
                  fontWeight: 500,
                }}
              >
                <EyeOff size={16} aria-hidden="true" />
                <span>
                  Romaji dan transkrip disembunyikan selama soal berlangsung.
                </span>
              </div>
            )}

          <AudioControls
            example={audioExample}
            compact
            onUnavailable={handleAudioUnavailable}
          />

          {question.hideTranscriptDuringAttempt &&
            !canShowTranscriptAfterAnswer &&
            !nonAudioMode && (
              <div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ paddingInline: '0.35rem', minHeight: 34, fontSize: '0.8rem' }}
                  onClick={() => setNonAudioMode(true)}
                >
                  <BookOpen size={14} aria-hidden="true" />
                  <span>Tidak bisa mendengar suara? Pakai latihan pengganti</span>
                </button>
              </div>
            )}

          {question.hideTranscriptDuringAttempt &&
            !canShowTranscriptAfterAnswer &&
            nonAudioMode && (() => {
              const fallback = buildNonAudioPromptText(question, audioExample);
              return (
                <div className="feedback-box is-hint" role="note">
                  <BookOpen size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <strong style={{ fontSize: '0.86rem' }}>{fallback.title}</strong>
                    <div
                      className={fallback.isJapanese ? 'jp-text' : ''}
                      lang={fallback.isJapanese ? 'ja' : undefined}
                      style={{
                        fontSize: fallback.isJapanese ? '1.15rem' : '0.92rem',
                        fontWeight: fallback.isJapanese ? 600 : 500,
                      }}
                    >
                      {fallback.body}
                    </div>
                  </div>
                </div>
              );
            })()}

          {canShowTranscriptAfterAnswer && (
            <div
              style={{
                marginTop: '0.25rem',
                paddingTop: '0.65rem',
                borderTop: '1px solid var(--border-warm)',
                fontSize: '0.9rem',
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--ink-primary)' }} lang="ja" className="jp-text">
                Transkrip: {audioExample.japanese}
              </div>
              <div style={{ color: 'var(--ink-secondary)' }}>
                Romaji: {audioExample.romaji} • {audioExample.indonesian}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mode 1: Kartu Huruf */}
      {question.mode === 'kana-card' && question.options && (
        <div>
          <div className="kana-grid" role="radiogroup" aria-label="Pilihan kartu huruf">
            {question.options.map((opt, idx) => {
              const isSelected = answer.selectedOptionId === opt.id;
              const isRightOpt =
                checkedResult && opt.id === question.correctOptionId;
              const isWrongPicked =
                checkedResult &&
                !checkedResult.isCorrect &&
                isSelected &&
                opt.id !== question.correctOptionId;

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isLocked}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`kana-option-card ${isSelected ? 'is-selected' : ''} ${
                    isRightOpt ? 'is-correct' : ''
                  } ${isWrongPicked ? 'is-wrong' : ''}`}
                >
                  <span
                    className="key-badge"
                    style={{ position: 'absolute', top: 6, left: 6 }}
                    aria-hidden="true"
                  >
                    {idx + 1}
                  </span>
                  <span className="kana-option-glyph" lang="ja">
                    {opt.label}
                  </span>
                  {opt.subLabel && (!question.hideTranscriptDuringAttempt || checkedResult) && (
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                      {opt.subLabel}
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: isRightOpt
                        ? 'var(--ok-text)'
                        : isWrongPicked
                          ? 'var(--err-text)'
                          : isSelected
                            ? 'var(--accent-indigo)'
                            : 'transparent',
                    }}
                  >
                    {isRightOpt
                      ? 'Benar'
                      : isWrongPicked
                        ? 'Bukan ini'
                        : isSelected
                          ? 'Dipilih'
                          : '.'}
                  </span>
                </button>
              );
            })}
          </div>
          <p
            style={{
              margin: '0.55rem 0 0',
              fontSize: '0.8rem',
              color: 'var(--ink-muted)',
            }}
          >
            Ketuk kartu atau tekan angka 1–{question.options.length} pada keyboard.
          </p>
        </div>
      )}

      {/* Mode 2: Pilihan Jawaban */}
      {question.mode === 'multiple-choice' && question.options && (
        <div>
          <div className="choice-list" role="radiogroup" aria-label="Pilihan jawaban">
            {question.options.map((opt, idx) => {
              const isSelected = answer.selectedOptionId === opt.id;
              const isRightOpt =
                checkedResult && opt.id === question.correctOptionId;
              const isWrongPicked =
                checkedResult &&
                !checkedResult.isCorrect &&
                isSelected &&
                opt.id !== question.correctOptionId;

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isLocked}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`choice-option-btn ${isSelected ? 'is-selected' : ''} ${
                    isRightOpt ? 'is-correct' : ''
                  } ${isWrongPicked ? 'is-wrong' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className="key-badge" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <div>
                      <div
                        className="jp-text"
                        style={{ fontSize: '1.05rem', fontWeight: 600 }}
                      >
                        {opt.label}
                      </div>
                      {opt.subLabel &&
                        (!question.hideTranscriptDuringAttempt || checkedResult) && (
                          <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                            {opt.subLabel}
                          </div>
                        )}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      flexShrink: 0,
                      color: isRightOpt
                        ? 'var(--ok-text)'
                        : isWrongPicked
                          ? 'var(--err-text)'
                          : 'var(--accent-indigo)',
                    }}
                  >
                    {isRightOpt
                      ? 'Benar'
                      : isWrongPicked
                        ? 'Belum tepat'
                        : isSelected
                          ? 'Dipilih'
                          : ''}
                  </span>
                </button>
              );
            })}
          </div>
          <p
            style={{
              margin: '0.55rem 0 0',
              fontSize: '0.8rem',
              color: 'var(--ink-muted)',
            }}
          >
            Ketuk pilihan atau tekan angka 1–{question.options.length} pada keyboard.
          </p>
        </div>
      )}

      {/* Mode 3: Susun Kata */}
      {question.mode === 'word-builder' && question.tiles && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.4rem',
              }}
            >
              <span
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'var(--ink-secondary)',
                }}
              >
                Susunan jawaban Anda:
              </span>
              {!isLocked && selectedTiles.length > 0 && (
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleBackspaceTile}
                    title="Hapus satu potongan terakhir (Backspace)"
                  >
                    <Delete size={15} aria-hidden="true" />
                    <span>Hapus satu</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleClearTiles}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Kosongkan</span>
                  </button>
                </div>
              )}
            </div>

            <div
              className={`builder-tray ${selectedTiles.length > 0 ? 'has-items' : ''}`}
              aria-live="polite"
            >
              {selectedTiles.length === 0 ? (
                <span style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
                  Ketuk potongan kata di bawah (atau tekan angka 1–{question.tiles.length}) untuk menyusun jawaban.
                </span>
              ) : (
                selectedTiles.map((tile, idx) => (
                  <button
                    key={`${tile.id}-${idx}`}
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleRemovePlacedTile(idx)}
                    className="tile-chip is-placed"
                    aria-label={`Keluarkan ${tile.text} dari susunan`}
                    lang="ja"
                  >
                    <span>{tile.text}</span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div>
            <div
              style={{
                fontSize: '0.84rem',
                fontWeight: 600,
                color: 'var(--ink-secondary)',
                marginBottom: '0.4rem',
              }}
            >
              Potongan tersedia:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {question.tiles.map((tile, idx) => {
                const isUsed = usedTileIds.has(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    disabled={isLocked || isUsed}
                    onClick={() => handleAddTile(tile)}
                    className="tile-chip"
                    aria-label={`Tambah potongan ${tile.text}`}
                    lang="ja"
                  >
                    <span>{tile.text}</span>
                    {!isUsed && idx < 9 && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontFamily: 'var(--font-ui)',
                          color: 'var(--ink-muted)',
                          marginTop: '0.1rem',
                        }}
                      >
                        [{idx + 1}]
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Umpan balik teks eksplisit setelah diperiksa (Latihan Terbimbing / Ulasan) */}
      {checkedResult && (
        <div
          className={`feedback-box ${checkedResult.isCorrect ? 'is-ok' : 'is-err'}`}
          role="status"
          aria-live="polite"
        >
          {checkedResult.isCorrect ? (
            <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          ) : (
            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <strong>
              {checkedResult.isCorrect
                ? 'Benar — Jawaban Anda sudah tepat.'
                : `Belum tepat — Jawaban Anda: ${checkedResult.userAnswerText}.`}
            </strong>
            {!checkedResult.isCorrect && (
              <div style={{ fontSize: '0.92rem' }}>
                Jawaban yang benar:{' '}
                <strong className="jp-text" lang="ja">
                  {checkedResult.correctAnswerText}
                </strong>
              </div>
            )}
            <p style={{ margin: 0, fontSize: '0.92rem' }}>{question.explanation}</p>
          </div>
        </div>
      )}
    </div>
  );
}

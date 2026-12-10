import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  invalidateClientTtsCache,
  playPreviewUrl,
  playTestJapaneseSentence,
  stopAllAudio,
} from '../utils/audio';

interface VoiceItem {
  voiceId: string;
  publicOwnerId?: string;
  name: string;
  category: string;
  description: string;
  language: string;
  accent: string;
  previewUrl: string | null;
  previewIsJapanese: boolean;
  previewLanguageLabel: string;
}

interface TtsStatusPayload {
  configured: boolean;
  hasApiKey: boolean;
  hasVoiceId: boolean;
  activeVoiceId: string | null;
  activeVoiceName: string | null;
  modelId: string;
}

interface VoiceSettingsPageProps {
  selectedVoiceId: string | null;
  selectedVoiceName: string | null;
  onVoiceApplied: (voiceId: string, voiceName: string) => void;
}

const TEST_SENTENCE_N5 = 'こんにちは。日本語を勉強します。';

export function VoiceSettingsPage({
  selectedVoiceId,
  selectedVoiceName,
  onVoiceApplied,
}: VoiceSettingsPageProps) {
  const [tab, setTab] = useState<'account' | 'library'>('account');
  const [status, setStatus] = useState<TtsStatusPayload | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [libraryLanguage, setLibraryLanguage] = useState<'ja' | 'all'>('ja');

  const [voices, setVoices] = useState<VoiceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [libraryPage, setLibraryPage] = useState(0);

  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);
  const [testingVoiceId, setTestingVoiceId] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [confirmLibraryVoice, setConfirmLibraryVoice] = useState<VoiceItem | null>(
    null
  );
  const [applyingVoiceId, setApplyingVoiceId] = useState<string | null>(null);
  const [accountVoiceIds, setAccountVoiceIds] = useState<Set<string>>(() => new Set());
  const applyingGuardRef = useRef(false);

  const fetchStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/tts/status');
      if (res.ok) {
        const data = (await res.json()) as TtsStatusPayload;
        setStatus(data);
      }
    } catch {
      // Abaikan kegagalan awal status; akan terlihat di daftar suara.
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadAccountVoices = useCallback(
    async (opts?: { append?: boolean; token?: string | null; query?: string }) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const params = new URLSearchParams({ page_size: '20' });
        const q = opts?.query ?? search;
        if (q.trim()) params.set('search', q.trim());
        if (opts?.token) params.set('next_page_token', opts.token);

        const res = await fetch(`/api/voices/account?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || `Gagal memuat suara akun (HTTP ${res.status}).`);
        }
        const loadedVoices = (data.voices ?? []) as VoiceItem[];
        setVoices((prev) => (opts?.append ? [...prev, ...loadedVoices] : loadedVoices));
        setAccountVoiceIds((prev) => {
          const next = new Set(opts?.append ? prev : []);
          for (const v of loadedVoices) next.add(v.voiceId);
          return next;
        });
        setHasMore(Boolean(data.hasMore));
        setNextPageToken(data.nextPageToken ?? null);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Gagal terhubung ke backend suara.'
        );
        if (!opts?.append) setVoices([]);
      } finally {
        setLoading(false);
      }
    },
    [search]
  );

  const loadSharedVoices = useCallback(
    async (opts?: { pageNum?: number; lang?: 'ja' | 'all'; query?: string }) => {
      setLoading(true);
      setErrorMsg(null);
      const targetPage = opts?.pageNum ?? 0;
      const targetLang = opts?.lang ?? libraryLanguage;
      const q = opts?.query ?? search;
      try {
        const params = new URLSearchParams({
          language: targetLang,
          page: String(targetPage),
          page_size: '20',
        });
        if (q.trim()) params.set('search', q.trim());

        const res = await fetch(`/api/voices/shared?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || `Gagal memuat Voice Library (HTTP ${res.status}).`);
        }
        setVoices(data.voices ?? []);
        setHasMore(Boolean(data.hasMore));
        setLibraryPage(targetPage);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Gagal terhubung ke Voice Library.'
        );
        setVoices([]);
      } finally {
        setLoading(false);
      }
    },
    [libraryLanguage, search]
  );

  useEffect(() => {
    void fetchStatus();
    return () => {
      stopAllAudio();
    };
  }, [fetchStatus]);

  useEffect(() => {
    setConfirmLibraryVoice(null);
    if (tab === 'account') {
      void loadAccountVoices({ append: false, token: null });
    } else {
      void loadSharedVoices({ pageNum: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, libraryLanguage]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'account') {
      void loadAccountVoices({ append: false, token: null, query: search });
    } else {
      void loadSharedVoices({ pageNum: 0, query: search });
    }
  };

  const handlePreview = (voice: VoiceItem) => {
    if (!voice.previewUrl) return;
    setActionMsg(null);
    if (playingPreviewId === voice.voiceId) {
      stopAllAudio();
      setPlayingPreviewId(null);
      return;
    }
    void playPreviewUrl(voice.previewUrl, {
      onStart: () => {
        setTestingVoiceId(null);
        setPlayingPreviewId(voice.voiceId);
      },
      onEnd: () => setPlayingPreviewId(null),
      onError: (msg) => {
        setPlayingPreviewId(null);
        setActionMsg({ type: 'err', text: msg });
      },
    });
  };

  const handleTestSentence = (voice: VoiceItem) => {
    setActionMsg(null);
    void playTestJapaneseSentence(voice.voiceId, TEST_SENTENCE_N5, {
      onStart: () => {
        setPlayingPreviewId(null);
        setTestingVoiceId(voice.voiceId);
      },
      onEnd: () => setTestingVoiceId(null),
      onError: (msg) => {
        setTestingVoiceId(null);
        setActionMsg({ type: 'err', text: msg });
      },
    });
  };

  const applySelectedVoice = async (voice: VoiceItem, source: 'account' | 'library') => {
    if (applyingGuardRef.current) return;
    applyingGuardRef.current = true;
    setApplyingVoiceId(voice.voiceId);
    setActionMsg(null);
    try {
      let finalVoiceId = voice.voiceId;
      const alreadyInAccount = source === 'account' || accountVoiceIds.has(voice.voiceId);

      if (!alreadyInAccount) {
        if (!voice.publicOwnerId) {
          throw new Error('Identitas pemilik suara Voice Library tidak tersedia.');
        }
        const addRes = await fetch('/api/voices/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            publicOwnerId: voice.publicOwnerId,
            voiceId: voice.voiceId,
            newName: voice.name,
          }),
        });
        const addData = await addRes.json();
        if (!addRes.ok || !addData?.voiceId) {
          throw new Error(addData?.message || 'Gagal menambahkan suara ke akun ElevenLabs.');
        }
        finalVoiceId = addData.voiceId;
        setAccountVoiceIds((prev) => new Set(prev).add(finalVoiceId));
      }

      const selRes = await fetch('/api/voices/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          voiceId: finalVoiceId,
          voiceName: voice.name,
          source: alreadyInAccount ? 'account' : 'library',
        }),
      });
      const selData = await selRes.json();
      if (!selRes.ok) {
        throw new Error(selData?.message || 'Gagal menyimpan pilihan suara.');
      }

      invalidateClientTtsCache();
      onVoiceApplied(finalVoiceId, voice.name);
      setConfirmLibraryVoice(null);
      setActionMsg({
        type: 'ok',
        text: `Suara "${voice.name}" berhasil disimpan dan aktif untuk audio pelajaran berikutnya.`,
      });
      await fetchStatus();
    } catch (err) {
      setConfirmLibraryVoice(null);
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menerapkan suara.',
      });
    } finally {
      applyingGuardRef.current = false;
      setApplyingVoiceId(null);
    }
  };

  const activeId = status?.activeVoiceId || selectedVoiceId;
  const activeName = status?.activeVoiceName || selectedVoiceName;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Kartu 1: Hubungkan Akun ElevenLabs */}
      <section className="book-card" aria-labelledby="voice-admin-title">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '0.55rem',
          }}
        >
          <span className="status-pill status-available">
            Pengaturan Admin • ElevenLabs
          </span>
          {!statusLoading && (
            <span
              className={`status-pill ${
                status?.hasApiKey ? 'status-completed' : 'status-progress'
              }`}
            >
              {status?.hasApiKey ? 'API Key Terpasang di Server' : 'API Key Belum Diisi'}
            </span>
          )}
        </div>

        <h1 id="voice-admin-title" style={{ margin: '0 0 0.45rem', fontSize: '1.45rem' }}>
          Pilih Suara Jepang
        </h1>
        <p style={{ margin: '0 0 0.9rem', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
          Bandingkan suara pengajar dari akun ElevenLabs Anda atau Voice Library sebelum menetapkannya untuk seluruh pelajaran N5.
        </p>

        {/* Suara yang sedang aktif */}
        <div
          className="book-note"
          style={{
            marginBottom: '0.95rem',
            backgroundColor: 'var(--bg-indigo-tint)',
            borderColor: 'rgba(39, 64, 119, 0.25)',
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-indigo)' }}>
            SUARA AKTIF SAAT INI
          </div>
          <div style={{ fontWeight: 700, marginTop: '0.15rem' }}>
            {activeId
              ? `${activeName || 'Suara Terpilih'} (ID: ${activeId})`
              : 'Belum dipilih — sementara memakai suara cadangan perangkat'}
          </div>
          {status?.hasApiKey &&
            activeId === 'Ly3eqwTkQpOSfkzZ1tl0' &&
            accountVoiceIds.size > 0 &&
            !accountVoiceIds.has('Ly3eqwTkQpOSfkzZ1tl0') && (
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.84rem', color: 'var(--err-text)' }}>
                Rin Kanzaki belum terlihat di daftar Suara Akun. Tambahkan suara ini lewat{' '}
                <a
                  href="https://elevenlabs.io/app/voice-library"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  dashboard Voice Library ElevenLabs
                </a>{' '}
                lalu muat ulang status.
              </p>
            )}
        </div>

        {/* Panduan koneksi akun ElevenLabs */}
        <div className="book-note">
          <strong style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.92rem' }}>
            Cara menghubungkan akun ElevenLabs
          </strong>
          <ol
            style={{
              margin: '0 0 0.65rem',
              paddingLeft: '1.2rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.3rem',
              fontSize: '0.88rem',
              color: 'var(--ink-secondary)',
            }}
          >
            <li>
              Masuk sendiri ke dashboard ElevenLabs dengan akun{' '}
              <strong>jumaidil0508@gmail.com</strong>.
            </li>
            <li>
              Buat API key di menu <em>Developers / API Keys</em> dashboard ElevenLabs.
            </li>
            <li>
              Simpan key sebagai <code>ELEVENLABS_API_KEY</code> di file <code>.env.local</code>{' '}
              (environment backend) atau pengaturan secret hosting. Key dikirim hanya lewat header{' '}
              <code>xi-api-key</code> di backend dan tidak pernah muncul di frontend atau Git.
            </li>
          </ol>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <a
              href="https://elevenlabs.io/app/sign-in"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-soft btn-sm"
            >
              <span>Buka ElevenLabs Sign-In</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                void fetchStatus();
                if (tab === 'account') {
                  void loadAccountVoices({ append: false, token: null });
                } else {
                  void loadSharedVoices({ pageNum: libraryPage });
                }
              }}
            >
              <RefreshCw size={15} aria-hidden="true" />
              <span>Muat ulang status</span>
            </button>
          </div>
        </div>
      </section>

      {/* Kartu 2: Tab Suara Akun & Voice Library */}
      <section className="book-card" aria-label="Daftar suara ElevenLabs">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '0.9rem',
          }}
          role="tablist"
          aria-label="Sumber daftar suara"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'account'}
            className={`btn btn-sm ${tab === 'account' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('account')}
          >
            Suara Akun
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'library'}
            className={`btn btn-sm ${tab === 'library' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setTab('library')}
          >
            Voice Library
          </button>
        </div>

        {/* Pencarian & filter bahasa */}
        <form
          onSubmit={handleSearchSubmit}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '0.85rem',
          }}
        >
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama suara..."
            aria-label="Cari nama suara"
            style={{
              flex: '1 1 190px',
              minHeight: 42,
              padding: '0.45rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-strong)',
              backgroundColor: 'var(--bg-paper)',
              color: 'var(--ink-primary)',
            }}
          />

          {tab === 'library' && (
            <select
              value={libraryLanguage}
              onChange={(e) => setLibraryLanguage(e.target.value as 'ja' | 'all')}
              aria-label="Filter bahasa Voice Library"
              style={{
                minHeight: 42,
                padding: '0.45rem 0.7rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-strong)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--ink-primary)',
              }}
            >
              <option value="ja">Bahasa Jepang (ja)</option>
              <option value="all">Semua bahasa</option>
            </select>
          )}

          <button type="submit" className="btn btn-secondary btn-sm">
            <Search size={15} aria-hidden="true" />
            <span>Cari</span>
          </button>
        </form>

        {/* Catatan biaya kredit untuk Tes Kalimat N5 */}
        <p
          style={{
            margin: '0 0 0.9rem',
            fontSize: '0.82rem',
            color: 'var(--ink-muted)',
          }}
        >
          Catatan: Tombol <strong>Dengar Preview</strong> memutar sampel bawaan tanpa biaya tambahan. Tombol{' '}
          <strong>Tes Kalimat N5</strong> (「{TEST_SENTENCE_N5}」) memanggil TTS ElevenLabs, dapat memakai kredit akun, dan hanya berjalan saat Anda menekannya.
        </p>

        {actionMsg && (
          <div
            className={`feedback-box ${actionMsg.type === 'ok' ? 'is-ok' : 'is-err'}`}
            style={{ marginBottom: '0.9rem' }}
            role="status"
          >
            {actionMsg.type === 'ok' ? (
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            ) : (
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            )}
            <span style={{ fontSize: '0.9rem' }}>{actionMsg.text}</span>
          </div>
        )}

        {/* Konfirmasi penambahan dari Voice Library */}
        {confirmLibraryVoice && (
          <div className="feedback-box is-hint" style={{ marginBottom: '0.95rem' }} role="dialog">
            <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <div style={{ fontSize: '0.92rem' }}>
                Tambahkan suara <strong>{confirmLibraryVoice.name}</strong> dari Voice Library ke akun ElevenLabs Anda lalu aktifkan sebagai suara pengajar?
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={Boolean(applyingVoiceId)}
                  onClick={() => void applySelectedVoice(confirmLibraryVoice, 'library')}
                >
                  <span>
                    {applyingVoiceId === confirmLibraryVoice.voiceId
                      ? 'Menambahkan...'
                      : 'Ya, Tambahkan & Gunakan'}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={Boolean(applyingVoiceId)}
                  onClick={() => setConfirmLibraryVoice(null)}
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.92rem' }}>
            Memuat daftar suara dari ElevenLabs...
          </p>
        )}

        {!loading && errorMsg && (
          <div className="feedback-box is-err" role="alert">
            <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.92rem' }}>{errorMsg}</span>
              <div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    tab === 'account'
                      ? void loadAccountVoices({ append: false, token: null })
                      : void loadSharedVoices({ pageNum: libraryPage })
                  }
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>Coba lagi</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && !errorMsg && voices.length === 0 && (
          <div className="book-note">
            <strong>Daftar suara kosong</strong>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              {tab === 'library' && libraryLanguage === 'ja'
                ? 'Tidak ditemukan suara dengan kata kunci tersebut di filter Bahasa Jepang. Coba pilih "Semua bahasa" atau ubah kata kunci.'
                : 'Belum ada suara yang cocok di daftar ini.'}
            </p>
          </div>
        )}

        {!loading && !errorMsg && voices.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {voices.map((voice) => {
              const isCurrentActive = activeId === voice.voiceId;
              const isPlayingPreview = playingPreviewId === voice.voiceId;
              const isTesting = testingVoiceId === voice.voiceId;

              return (
                <article
                  key={`${tab}-${voice.voiceId}`}
                  className="book-note"
                  style={{
                    borderColor: isCurrentActive
                      ? 'var(--accent-indigo)'
                      : 'var(--border-warm)',
                    backgroundColor: isCurrentActive
                      ? 'var(--bg-indigo-tint)'
                      : 'var(--bg-paper)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.45rem',
                    }}
                  >
                    <strong style={{ fontSize: '1.02rem' }}>{voice.name}</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {isCurrentActive && (
                        <span className="status-pill status-completed">
                          <CheckCircle2 size={13} aria-hidden="true" />
                          <span>Aktif</span>
                        </span>
                      )}
                      {voice.previewUrl && !voice.previewIsJapanese && (
                        <span className="status-pill status-progress">
                          {voice.previewLanguageLabel === 'unknown'
                            ? 'Bahasa preview belum diketahui'
                            : `Preview bukan bahasa Jepang (${voice.previewLanguageLabel})`}
                        </span>
                      )}
                      {voice.previewUrl && voice.previewIsJapanese && (
                        <span className="status-pill status-available">
                          Preview Bahasa Jepang
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                    Bahasa: <strong>{voice.language || 'Tidak tercantum'}</strong> • Aksen:{' '}
                    <strong>{voice.accent || 'Tidak tercantum'}</strong>
                  </div>

                  {voice.description && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.86rem',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {voice.description}
                    </p>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.15rem' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${isPlayingPreview ? 'btn-primary' : 'btn-secondary'}`}
                      disabled={!voice.previewUrl}
                      onClick={() => handlePreview(voice)}
                    >
                      {isPlayingPreview ? (
                        <Square size={14} aria-hidden="true" />
                      ) : (
                        <Volume2 size={15} aria-hidden="true" />
                      )}
                      <span>
                        {!voice.previewUrl
                          ? 'Preview tidak tersedia'
                          : isPlayingPreview
                            ? 'Hentikan Preview'
                            : 'Dengar Preview'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      disabled={isTesting}
                      onClick={() => handleTestSentence(voice)}
                    >
                      <Sparkles size={15} aria-hidden="true" />
                      <span>{isTesting ? 'Membuat tes...' : 'Tes Kalimat N5'}</span>
                    </button>

                    <button
                      type="button"
                      className={`btn btn-sm ${isCurrentActive ? 'btn-secondary' : 'btn-primary'}`}
                      disabled={Boolean(applyingVoiceId) || isCurrentActive}
                      onClick={() => {
                        const alreadyInAccount =
                          tab === 'account' || accountVoiceIds.has(voice.voiceId);
                        if (alreadyInAccount) {
                          void applySelectedVoice(voice, 'account');
                        } else {
                          setConfirmLibraryVoice(voice);
                        }
                      }}
                    >
                      <span>
                        {isCurrentActive
                          ? 'Sedang Digunakan'
                          : applyingVoiceId === voice.voiceId
                            ? 'Menyimpan...'
                            : 'Gunakan Suara Ini'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && !errorMsg && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
              marginTop: '1rem',
              flexWrap: 'wrap',
            }}
          >
            {tab === 'account' && hasMore && nextPageToken && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  void loadAccountVoices({
                    append: true,
                    token: nextPageToken,
                  })
                }
              >
                Muat lebih banyak
              </button>
            )}

            {tab === 'library' && (libraryPage > 0 || hasMore) && (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={libraryPage === 0}
                  onClick={() =>
                    void loadSharedVoices({ pageNum: Math.max(0, libraryPage - 1) })
                  }
                >
                  Halaman sebelumnya
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!hasMore}
                  onClick={() => void loadSharedVoices({ pageNum: libraryPage + 1 })}
                >
                  Halaman berikutnya
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

import React, {useMemo, useState} from 'react';
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Search,
  ThumbsUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  DUSUN_LIST,
  getProfileHeadline,
  type DusunName,
  type JobListing,
  type SkillCategory,
  type WagePreference,
  type WorkerProfile,
} from '../types/gawe';
import {getKecamatanList} from '../data/banjarnegaraWilayah';
import {formatRupiah} from '../lib/utils';

interface Props {
  workers: WorkerProfile[];
  allPublicProfiles: WorkerProfile[];
  myJobs: JobListing[];
  myUid: string;
  loading: boolean;
  onSendDirectOffer: (worker: WorkerProfile, job: JobListing) => Promise<void>;
  onOpenPostJob: () => void;
  onOpenPublicProfile: (worker: WorkerProfile) => void;
}

export const CariTenagaView: React.FC<Props> = ({
  workers,
  allPublicProfiles,
  myJobs,
  myUid,
  loading,
  onSendDirectOffer,
  onOpenPostJob,
  onOpenPublicProfile,
}) => {
  const kecamatanList = useMemo(() => getKecamatanList(), []);
  const [directoryScope, setDirectoryScope] = useState<'siap' | 'semua'>('siap');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | SkillCategory>('Semua');
  const [kecamatanFilter, setKecamatanFilter] = useState<string>('Semua');
  const [dusunFilter, setDusunFilter] = useState<'Semua' | DusunName>('Semua');
  const [workTypeFilter, setWorkTypeFilter] = useState<'Semua' | WagePreference>('Semua');
  const [offeringWorker, setOfferingWorker] = useState<WorkerProfile | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [sendingOffer, setSendingOffer] = useState(false);

  const openJobs = useMemo(
    () =>
      myJobs.filter(
        (j) =>
          j.employerUid === myUid &&
          j.status === 'Terbuka' &&
          (j.acceptedCount || 0) < Math.max(1, j.workersNeeded || 1),
      ),
    [myJobs, myUid],
  );

  const displayedProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const source = directoryScope === 'semua' ? allPublicProfiles : workers;
    return source.filter((w) => {
      if (directoryScope === 'siap') {
        if (w.availabilityStatus !== 'SIAP KERJA') return false;
        if (w.verificationStatus !== 'Terverifikasi') return false;
        if (w.accountIntent === 'pencari_tenaga') return false;
      }
      if (categoryFilter !== 'Semua' && !w.skillCategories.includes(categoryFilter)) {
        return false;
      }
      if (
        kecamatanFilter !== 'Semua' &&
        (w.kecamatan || DEFAULT_KECAMATAN).toLowerCase() !==
          kecamatanFilter.toLowerCase()
      ) {
        return false;
      }
      if (dusunFilter !== 'Semua' && w.dusun !== dusunFilter) return false;
      if (workTypeFilter !== 'Semua' && w.wagePreference !== workTypeFilter) return false;
      if (q) {
        const hay = `${w.fullName} ${w.skills.join(' ')} ${w.experienceNote} ${
          w.kecamatan || DEFAULT_KECAMATAN
        } ${w.desa || DEFAULT_DESA} ${w.dusun} ${w.rtRw} ${w.fullAddress || ''} ${
          w.businessType || ''
        } ${w.neededJobTitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    directoryScope,
    allPublicProfiles,
    workers,
    categoryFilter,
    kecamatanFilter,
    dusunFilter,
    workTypeFilter,
    searchQuery,
  ]);

  const handleOpenOffer = (worker: WorkerProfile) => {
    setOfferingWorker(worker);
    setSelectedJobId(openJobs[0]?.jobId || '');
  };

  const handleConfirmOffer = async () => {
    if (!offeringWorker || !selectedJobId) return;
    const job = openJobs.find((j) => j.jobId === selectedJobId);
    if (!job) return;
    setSendingOffer(true);
    try {
      await onSendDirectOffer(offeringWorker, job);
      setOfferingWorker(null);
    } catch {
      // Error feedback is surfaced via toast in parent handler
    } finally {
      setSendingOffer(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bi-card bi-enter min-w-0 p-4 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Direktori Kabupaten Banjarnegara · 20 Kecamatan · 278 Desa/Kelurahan
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[var(--ink-primary)]">
              Cari Tenaga &amp; Direktori Warga
            </h1>
            <p className="mt-1 max-w-[72ch] text-sm text-[var(--ink-secondary)]">
              Temukan tenaga kerja terverifikasi per wilayah atau lihat seluruh profil
              warga dan Mitra Usaha Kabupaten Banjarnegara.
            </p>
          </div>

          <div className="grid w-full grid-cols-2 items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1 sm:inline-flex sm:w-auto sm:shrink-0">
            <button
              type="button"
              onClick={() => setDirectoryScope('siap')}
              className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3.5 ${
                directoryScope === 'siap'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Siap Kerja ({workers.length})
            </button>
            <button
              type="button"
              onClick={() => setDirectoryScope('semua')}
              className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3.5 ${
                directoryScope === 'semua'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Semua ({allPublicProfiles.length})
            </button>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama warga, keahlian, desa, atau usaha..."
            className="bi-input w-full min-h-[44px] pl-10 pr-3.5 text-sm"
          />
        </div>

        <select
          value={kecamatanFilter}
          onChange={(e) => setKecamatanFilter(e.target.value)}
          className="bi-input min-h-[44px] px-3 text-xs font-semibold"
        >
          <option value="Semua">Semua 20 Kecamatan</option>
          {kecamatanList.map((k) => (
            <option key={k.kecamatanId} value={k.kecamatanName}>
              Kec. {k.kecamatanName}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'Semua' | SkillCategory)}
          className="bi-input min-h-[44px] px-3 text-xs font-semibold"
        >
          <option value="Semua">Semua Bidang Keahlian</option>
          {CATEGORY_LIST.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={dusunFilter}
          onChange={(e) => setDusunFilter(e.target.value as 'Semua' | DusunName)}
          className="bi-input min-h-[44px] px-3 text-xs font-semibold"
        >
          <option value="Semua">Semua Dusun</option>
          {DUSUN_LIST.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={workTypeFilter}
          onChange={(e) => setWorkTypeFilter(e.target.value as 'Semua' | WagePreference)}
          className="bi-input min-h-[44px] px-3 text-xs font-semibold"
        >
          <option value="Semua">Semua Sistem Kerja</option>
          <option value="Harian">Harian</option>
          <option value="Borongan">Borongan</option>
          <option value="Tetap">Tetap</option>
        </select>
      </section>

      {/* Profiles Grid (2 columns BI Layout) */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bi-card h-52 p-5">
              <div className="bi-skeleton h-10 w-1/2 rounded" />
              <div className="bi-skeleton mt-4 h-12 w-full rounded" />
              <div className="bi-skeleton mt-5 h-9 w-full rounded" />
            </div>
          ))}
        </div>
      ) : displayedProfiles.length === 0 ? (
        <div className="bi-card p-8 text-center">
          <Users className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
          <p className="mt-3 font-display text-base font-bold text-[var(--ink-primary)]">
            Tidak ada warga atau mitra yang sesuai filter
          </p>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Coba tampilkan semua wilayah atau bersihkan kata kunci pencarian.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setKecamatanFilter('Semua');
              setCategoryFilter('Semua');
              setDusunFilter('Semua');
              setWorkTypeFilter('Semua');
            }}
            className="mt-3 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Reset Semua Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {displayedProfiles.map((w, idx) => {
            const headline = getProfileHeadline(w);
            const isMitra = w.accountIntent === 'pencari_tenaga';
            const canOffer =
              w.uid !== myUid &&
              !isMitra &&
              w.availabilityStatus === 'SIAP KERJA' &&
              w.verificationStatus === 'Terverifikasi';

            return (
              <article
                key={w.workerId}
                className="bi-card bi-hover-lift bi-enter flex flex-col p-5"
                style={{animationDelay: `${Math.min(idx, 6) * 60}ms`}}
              >
                <div className="flex items-start gap-3">
                  {w.profilePhoto ? (
                    <img
                      src={w.profilePhoto}
                      alt={w.fullName}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] font-display text-base font-bold text-[var(--accent-ink)]">
                      {w.fullName.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate font-display text-base font-bold text-[var(--ink-primary)]">
                        {w.fullName}
                      </h3>
                      {w.verificationStatus === 'Terverifikasi' && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#16A34A]"
                          aria-label="Terverifikasi"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs">
                      <span
                        className={`font-semibold ${
                          headline.isWorkerActive
                            ? 'text-[#D97706]'
                            : isMitra
                              ? 'text-[var(--ink-primary)]'
                              : 'text-[var(--accent)]'
                        }`}
                      >
                        {headline.roleBadge}
                      </span>
                      <span className="text-[var(--border-strong)]" aria-hidden="true">
                        {' '}
                        ·{' '}
                      </span>
                      <span className="text-[var(--ink-secondary)]">
                        {headline.statusDetail}
                      </span>
                    </p>
                  </div>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-xs text-[var(--ink-secondary)]">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                  <span className="line-clamp-1">
                    {w.desa || DEFAULT_DESA}, Kec. {w.kecamatan || DEFAULT_KECAMATAN} ·{' '}
                    {w.dusun} ({w.rtRw})
                    {w.fullAddress ? ` · ${w.fullAddress}` : ''}
                  </span>
                </p>

                <div className="mt-3 flex-1">
                  {isMitra ? (
                    <div className="bi-panel p-3 text-xs">
                      <p className="font-semibold text-[var(--ink-primary)]">
                        {w.businessType || 'Usaha Warga Desa'}
                      </p>
                      {w.neededJobTitle && (
                        <p className="mt-0.5 text-[var(--ink-secondary)]">
                          Butuh: {w.neededJobTitle}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-[var(--ink-primary)]">
                        {w.skills.length > 0 ? w.skills.join(' · ') : 'Keahlian umum desa'}
                      </p>
                      {w.experienceNote && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {w.experienceNote}
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                      {formatRupiah(w.expectedWage)}
                      <span className="font-sans font-normal text-[var(--ink-muted)]">
                        {' '}
                        · {w.wagePreference}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[var(--ink-secondary)] tabular-nums">
                      <ThumbsUp className="h-3.5 w-3.5 text-[#16A34A]" />
                      <span>{w.thumbsUpCount}</span>
                      <span className="text-[var(--border-strong)]">·</span>
                      <span>{w.completedJobsCount} selesai</span>
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPublicProfile(w)}
                      className="bi-btn-secondary inline-flex flex-1 min-h-[40px] items-center justify-center gap-1.5 px-3 text-xs whitespace-nowrap"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Lihat Profil</span>
                    </button>

                    {canOffer && (
                      <button
                        type="button"
                        onClick={() => handleOpenOffer(w)}
                        className="bi-btn-primary inline-flex flex-1 min-h-[40px] items-center justify-center gap-1.5 px-3 text-xs whitespace-nowrap"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Tawarkan Kerja</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Direct Job Offer Modal */}
      {offeringWorker && (
        <div
          className="fixed inset-0 z-[300] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-2xl sm:rounded-lg sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  Tawarkan Pekerjaan ke {offeringWorker.fullName}
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Pilih lowongan aktif Anda agar penawaran tercatat di aktivitas warga.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOfferingWorker(null)}
                aria-label="Tutup modal tawaran"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {openJobs.length === 0 ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-[var(--ink-secondary)]">
                  Anda belum memiliki lowongan aktif. Buat lowongan singkat terlebih
                  dahulu agar penawaran kerja tercatat di SIDAKERJA Banjarnegara.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOfferingWorker(null);
                    onOpenPostJob();
                  }}
                  className="bi-btn-primary inline-flex w-full min-h-[44px] items-center justify-center gap-2 px-4 text-sm"
                >
                  <Briefcase className="h-4 w-4" />
                  <span>Buat Lowongan Baru</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Pilih Lowongan Anda
                  </label>
                  <select
                    value={selectedJobId}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="bi-input mt-1.5 w-full min-h-[44px] px-3 text-sm"
                  >
                    {openJobs.map((j) => (
                      <option key={j.jobId} value={j.jobId}>
                        {j.title} ({j.workType} · {formatRupiah(j.wageEstimate)} ·{' '}
                        {j.acceptedCount || 0}/{Math.max(1, j.workersNeeded || 1)} terisi)
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={sendingOffer}
                  onClick={handleConfirmOffer}
                  className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 text-sm disabled:opacity-60"
                >
                  <span>
                    {sendingOffer ? 'Mengirim Penawaran...' : 'Kirim Penawaran Kerja'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, {useEffect, useMemo, useState} from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  formatDeadlineLabelId,
  getJobApplicationAvailability,
  type JobApplication,
  type JobListing,
  type SkillCategory,
  type WorkType,
  type WorkerProfile,
} from '../types/gawe';
import {
  buildWaLink,
  formatRupiah,
  formatShortDateId,
  normalizeWhatsapp,
} from '../lib/utils';

interface Props {
  jobs: JobListing[];
  myWorker: WorkerProfile | null;
  isMitra?: boolean;
  myApplications: JobApplication[];
  applicantCountsByJob?: Record<string, number>;
  myUid: string;
  readyWorkersCount: number;
  mitraCount: number;
  loading: boolean;
  onApplyOneClick: (job: JobListing) => Promise<void>;
  onOpenPostJob: () => void;
  onOpenJobDetail: (job: JobListing) => void;
  onExtendJob?: (job: JobListing) => void;
  onOpenPublicProfile: (uid: string) => void;
  onSeedDemoData: () => Promise<void>;
  seeding: boolean;
  appliedWaMap: Record<string, string>;
}

export const BerandaView: React.FC<Props> = ({
  jobs,
  myWorker,
  isMitra = myWorker?.accountIntent === 'pencari_tenaga',
  myApplications,
  applicantCountsByJob = {},
  myUid,
  readyWorkersCount,
  mitraCount,
  loading,
  onApplyOneClick,
  onOpenPostJob,
  onOpenJobDetail,
  onExtendJob,
  onOpenPublicProfile,
  onSeedDemoData,
  seeding,
  appliedWaMap,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | SkillCategory>('Semua');
  const [workTypeFilter, setWorkTypeFilter] = useState<'Semua' | WorkType>('Semua');
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const openJobsCount = useMemo(
    () =>
      jobs.filter((j) =>
        getJobApplicationAvailability(j, applicantCountsByJob[j.jobId] || 0, nowMs).isOpen,
      ).length,
    [jobs, applicantCountsByJob, nowMs],
  );

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs
      .filter((job) => {
        if (job.status === 'Selesai') return false;
        if (categoryFilter !== 'Semua' && job.category !== categoryFilter) return false;
        if (workTypeFilter !== 'Semua' && job.workType !== workTypeFilter) return false;
        if (q) {
          const hay = `${job.title} ${job.employerName} ${job.businessType || ''} ${
            job.workplaceAddress || ''
          } ${job.desa || DEFAULT_DESA} ${job.kecamatan || DEFAULT_KECAMATAN} ${
            job.dusun
          } ${job.skillsRequired.join(' ')} ${job.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aOpen = getJobApplicationAvailability(
          a,
          applicantCountsByJob[a.jobId] || 0,
          nowMs,
        ).isOpen;
        const bOpen = getJobApplicationAvailability(
          b,
          applicantCountsByJob[b.jobId] || 0,
          nowMs,
        ).isOpen;
        if (aOpen !== bOpen) return aOpen ? -1 : 1;
        return 0;
      });
  }, [jobs, searchQuery, categoryFilter, workTypeFilter, applicantCountsByJob, nowMs]);

  const appliedMap = useMemo(() => {
    const map = new Map<string, JobApplication>();
    for (const app of myApplications) {
      if (app.status !== 'Menunggu') continue;
      map.set(app.jobId, app);
    }
    return map;
  }, [myApplications]);

  const handleApply = async (job: JobListing) => {
    setApplyingJobId(job.jobId);
    try {
      await onApplyOneClick(job);
    } finally {
      setApplyingJobId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Workspace Header + Asymmetric KPI Summary */}
      <section className="bi-card bi-enter p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Desa {myWorker?.desa || DEFAULT_DESA}, Kec.{' '}
              {myWorker?.kecamatan || DEFAULT_KECAMATAN}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[var(--ink-primary)]">
              Bursa Lowongan Kerja
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Peluang kerja harian, borongan, dan tetap di Kabupaten Banjarnegara.
            </p>
          </div>

          {isMitra && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenPostJob}
                className="bi-btn-primary inline-flex min-h-[42px] items-center gap-2 px-4 py-2 text-xs whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Pasang Lowongan</span>
              </button>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-4 lg:grid-cols-4">
          <div className="bi-panel p-3.5">
            <p className="text-xs text-[var(--ink-muted)]">Lowongan Terbuka</p>
            <p className="mt-1 font-mono text-xl font-bold text-[var(--ink-primary)] tabular-nums">
              {openJobsCount}
            </p>
          </div>
          <div className="bi-panel p-3.5">
            <p className="text-xs text-[var(--ink-muted)]">Warga Siap Kerja</p>
            <p className="mt-1 font-mono text-xl font-bold text-[var(--accent)] tabular-nums">
              {readyWorkersCount}
            </p>
          </div>
          <div className="bi-panel p-3.5">
            <p className="text-xs text-[var(--ink-muted)]">Mitra Usaha</p>
            <p className="mt-1 font-mono text-xl font-bold text-[var(--ink-primary)] tabular-nums">
              {mitraCount}
            </p>
          </div>
          <div className="bi-panel p-3.5">
            <p className="text-xs text-[var(--ink-muted)]">Lamaran Saya</p>
            <p className="mt-1 font-mono text-xl font-bold text-[#16A34A] tabular-nums">
              {myApplications.length}
            </p>
          </div>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pekerjaan, jenis usaha, dusun, atau keahlian..."
              className="bi-input w-full min-h-[44px] pl-10 pr-4 text-sm"
            />
          </div>

          <div className="grid w-full grid-cols-4 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] p-1 sm:flex sm:w-auto sm:shrink-0">
            {(['Semua', 'Harian', 'Borongan', 'Tetap'] as const).map((wt) => (
              <button
                key={wt}
                type="button"
                onClick={() => setWorkTypeFilter(wt)}
                className={`min-h-[34px] truncate rounded-md px-1.5 text-[11px] font-semibold transition whitespace-nowrap sm:px-3 sm:text-xs ${
                  workTypeFilter === wt
                    ? 'bg-[var(--accent)] text-white'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {wt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['Semua', ...CATEGORY_LIST] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition whitespace-nowrap ${
                categoryFilter === cat
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Job Cards Grid (2 Columns BI Layout) */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bi-card h-60 p-5">
              <div className="bi-skeleton h-4 w-1/3 rounded" />
              <div className="bi-skeleton mt-3 h-6 w-2/3 rounded" />
              <div className="bi-skeleton mt-4 h-12 w-full rounded" />
              <div className="bi-skeleton mt-6 h-10 w-full rounded" />
            </div>
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="bi-card p-8 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
          <p className="mt-3 font-display text-base font-bold text-[var(--ink-primary)]">
            Belum ada lowongan sesuai pencarian
          </p>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {isMitra
              ? 'Ubah kata kunci pencarian atau pasang lowongan baru untuk warga Banjarnegara.'
              : 'Ubah kata kunci pencarian atau filter untuk melihat lowongan kerja lain.'}
          </p>
          {(isMitra || jobs.length === 0) && (
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {isMitra && (
                <button
                  type="button"
                  onClick={onOpenPostJob}
                  className="bi-btn-primary inline-flex min-h-[42px] items-center gap-2 px-4 text-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>Pasang Lowongan</span>
                </button>
              )}
              {jobs.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={onSeedDemoData}
                  className="bi-btn-secondary inline-flex min-h-[42px] items-center gap-2 px-4 text-xs disabled:opacity-60"
                >
                  <RotateCcw className="h-4 w-4 text-[var(--accent)]" />
                  <span>
                    {seeding ? 'Memuat Data...' : 'Muat Data Awal SIDAKERJA'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredJobs.map((job, idx) => {
            const existingApp = appliedMap.get(job.jobId);
            const isOwnJob = job.employerUid === myUid;
            const waNumber = normalizeWhatsapp(
              appliedWaMap[job.jobId] || existingApp?.employerWhatsapp || '',
            );
            const optionalPhoto = job.workplacePhoto || job.coverImage || '';
            const isWorking = myWorker?.availabilityStatus === 'SEDANG BEKERJA';
            const avail = getJobApplicationAvailability(
              job,
              applicantCountsByJob[job.jobId] || 0,
              nowMs,
            );
            const isJobClosed = avail.isClosed;

            return (
              <article
                key={job.jobId}
                className="bi-card bi-hover-lift bi-enter flex flex-col p-5"
                style={{animationDelay: `${Math.min(idx, 6) * 60}ms`}}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      {job.desa || DEFAULT_DESA}, Kec.{' '}
                      {job.kecamatan || DEFAULT_KECAMATAN} · {job.dusun} ·{' '}
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {job.workType}
                      </span>{' '}
                      · ±{job.estimatedDays} hari
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenJobDetail(job)}
                      className="mt-1 block text-left"
                    >
                      <h3 className="line-clamp-2 font-display text-base font-bold leading-snug text-[var(--ink-primary)] transition hover:text-[var(--accent)]">
                        {job.title}
                      </h3>
                    </button>
                  </div>

                  {optionalPhoto && (
                    <img
                      src={optionalPhoto}
                      alt={`Lokasi ${job.businessType || job.title}`}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover"
                    />
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <p className="min-w-0 truncate text-[var(--ink-secondary)]">
                    {job.businessType || job.category}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenPublicProfile(job.employerUid)}
                    className="inline-flex max-w-[46%] shrink-0 items-center gap-1 font-semibold text-[var(--ink-primary)] hover:text-[var(--accent)] hover:underline"
                  >
                    <span className="truncate">{job.employerName}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </button>
                </div>

                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {job.description ||
                    `Keahlian: ${job.skillsRequired.slice(0, 3).join(', ')}.`}
                </p>

                <div className="mt-auto pt-4">
                  <div className="border-t border-[var(--border-hairline)] pt-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                        {formatRupiah(job.wageEstimate)}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                        {job.wageUnit} · {job.acceptedCount}/{job.workersNeeded} orang
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-[var(--ink-muted)]">
                      {job.skillsRequired.slice(0, 3).join(' · ')}
                      {job.expectedEndDate
                        ? ` · ~${formatShortDateId(job.expectedEndDate)}`
                        : ''}
                    </p>
                    {(job.applyDeadlineIso || avail.maxApplicants > 0 || isJobClosed) && (
                      <p
                        className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums ${
                          isJobClosed
                            ? 'font-semibold text-[#D97706]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>
                            {isJobClosed
                              ? avail.closedLabel
                              : job.applyDeadlineIso
                                ? `Batas melamar ${formatDeadlineLabelId(job.applyDeadlineIso)}`
                                : 'Lowongan Terbuka'}
                          </span>
                        </span>
                        {avail.maxApplicants > 0 && (
                          <span>
                            · Pelamar {avail.applicantCount}/{avail.maxApplicants}
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="mt-3.5 flex flex-col gap-2">
                    {isOwnJob ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="bi-panel flex flex-1 min-h-[42px] items-center justify-center px-3 text-xs font-semibold text-[var(--ink-secondary)]">
                          {isJobClosed ? avail.closedLabel : 'Lowongan Anda'}
                        </div>
                        {onExtendJob && (
                          <button
                            type="button"
                            onClick={() => onExtendJob(job)}
                            className="bi-btn-primary inline-flex min-h-[42px] shrink-0 items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>{isJobClosed ? 'Buka Lagi' : 'Perpanjang'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenJobDetail(job)}
                          className="bi-btn-secondary inline-flex min-h-[42px] shrink-0 items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Detail</span>
                        </button>
                      </div>
                    ) : myWorker?.accountIntent === 'pencari_tenaga' ? (
                      <div className="flex items-center gap-2">
                        <div className="bi-panel flex flex-1 min-h-[42px] items-center justify-center px-3 text-xs font-medium text-[var(--ink-secondary)]">
                          Mode Mitra Usaha
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenJobDetail(job)}
                          className="bi-btn-secondary inline-flex min-h-[42px] shrink-0 items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Lihat Detail</span>
                        </button>
                      </div>
                    ) : existingApp ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF3] px-3 text-xs font-semibold text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <span>Status: {existingApp.status}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenJobDetail(job)}
                            className="bi-btn-secondary inline-flex min-h-[40px] shrink-0 items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span>Detail</span>
                          </button>
                        </div>
                        {waNumber && (
                          <a
                            href={buildWaLink(
                              waNumber,
                              `Halo ${job.employerName}, saya ${
                                myWorker?.fullName ||
                                `warga Desa ${myWorker?.desa || DEFAULT_DESA}`
                              } yang baru melamar "${job.title}" di SIDAKERJA Desa ${
                                job.desa || DEFAULT_DESA
                              }.`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-3 text-xs font-semibold text-white transition hover:bg-[#15803D]"
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span>Hubungi via WhatsApp</span>
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenJobDetail(job)}
                          className="bi-btn-secondary inline-flex min-h-[44px] shrink-0 items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                        >
                          <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Detail</span>
                        </button>
                        <button
                          type="button"
                          disabled={
                            !myWorker ||
                            isWorking ||
                            isJobClosed ||
                            applyingJobId === job.jobId
                          }
                          onClick={() => handleApply(job)}
                          className="bi-btn-primary inline-flex flex-1 min-h-[44px] items-center justify-center px-4 text-sm whitespace-nowrap disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)] disabled:text-[var(--ink-muted)] disabled:shadow-none"
                        >
                          {applyingJobId === job.jobId
                            ? 'Mengirim Lamaran...'
                            : isJobClosed
                              ? avail.closedLabel
                              : isWorking
                                ? 'Sedang Bekerja'
                                : 'Lamar Pekerjaan'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

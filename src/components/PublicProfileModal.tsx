import React from 'react';
import {
  Briefcase,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Share2,
  ThumbsUp,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  getJobApplicationAvailability,
  getProfileHeadline,
  inferOccupationCategory,
  type JobApplication,
  type JobListing,
  type WorkerProfile,
} from '../types/gawe';
import {buildWaLink, formatRupiah, normalizeWhatsapp} from '../lib/utils';

interface Props {
  worker: WorkerProfile | null;
  whatsappNumber?: string;
  jobs: JobListing[];
  viewerUid?: string;
  myWorker?: WorkerProfile | null;
  myApplications?: JobApplication[];
  applicantCountsByJob?: Record<string, number>;
  canOfferJob?: boolean;
  canApplyJobs?: boolean;
  onClose: () => void;
  onOfferJob?: (worker: WorkerProfile) => void;
  onApplyJob?: (job: JobListing) => void;
  onOpenJobDetail?: (job: JobListing) => void;
  onCopyLink?: (workerId: string) => void;
}

export const PublicProfileModal: React.FC<Props> = ({
  worker,
  whatsappNumber,
  jobs,
  viewerUid,
  myWorker,
  myApplications = [],
  applicantCountsByJob = {},
  canOfferJob = false,
  canApplyJobs = false,
  onClose,
  onOfferJob,
  onApplyJob,
  onOpenJobDetail,
  onCopyLink,
}) => {
  if (!worker) return null;

  const cleanWaDigits = normalizeWhatsapp(whatsappNumber || '');
  const headline = getProfileHeadline(worker);
  const isMitra = worker.accountIntent === 'pencari_tenaga';
  const isSelf = Boolean(viewerUid && viewerUid === worker.uid);
  const isViewerWorking = myWorker?.availabilityStatus === 'SEDANG BEKERJA';
  const occupationLabel = inferOccupationCategory(worker);
  const approxAge =
    worker.birthYear && worker.birthYear > 1920
      ? Math.max(15, new Date().getFullYear() - worker.birthYear)
      : null;
  const workerJobs = jobs.filter(
    (j) => j.employerUid === worker.uid && j.status !== 'Selesai',
  );

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Profil Warga dan Mitra - ${worker.fullName}`}
    >
      <div className="bi-card max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-b-none shadow-2xl sm:rounded-lg">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-3">
          <h2 className="font-display text-sm font-bold text-[var(--ink-primary)]">
            Profil Warga &amp; Mitra SIDAKERJA
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup profil"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="h-14 w-full bg-[#1A1A1A] dark:bg-[#0E0F12]" />

        <div className="px-5 pb-6">
          <div className="-mt-8 flex items-end justify-between gap-3">
            {worker.profilePhoto ? (
              <img
                src={worker.profilePhoto}
                alt={worker.fullName}
                referrerPolicy="no-referrer"
                className="relative h-20 w-20 rounded-lg border-4 border-[var(--surface-card)] bg-[var(--surface-card)] object-cover shadow-md"
              />
            ) : (
              <div className="relative flex h-20 w-20 items-center justify-center rounded-lg border-4 border-[var(--surface-card)] bg-[var(--accent-soft)] font-display text-2xl font-bold text-[var(--accent-ink)] shadow-md">
                {worker.fullName.slice(0, 1).toUpperCase()}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-8 sm:pt-0">
              {onCopyLink && (
                <button
                  type="button"
                  onClick={() => onCopyLink(worker.workerId)}
                  className="bi-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 text-xs"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Bagikan</span>
                </button>
              )}
              {cleanWaDigits && !isSelf && (
                <a
                  href={buildWaLink(
                    cleanWaDigits,
                    `Halo ${worker.fullName}, saya melihat profil Anda di SIDAKERJA ${
                      worker.desa || DEFAULT_DESA
                    }, Kab. Banjarnegara.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 text-xs font-semibold text-white transition hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                {worker.fullName}
              </h2>
              {worker.verificationStatus === 'Terverifikasi' && (
                <CheckCircle2
                  className="h-5 w-5 text-[#16A34A]"
                  aria-label="Terverifikasi Desa"
                />
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span
                className={`font-semibold ${
                  headline.isWorkerActive
                    ? 'text-[#D97706]'
                    : worker.accountIntent === 'pencari_tenaga'
                      ? 'text-[var(--ink-primary)]'
                      : 'text-[var(--accent)]'
                }`}
              >
                {headline.roleBadge}
              </span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--ink-secondary)]">
                {headline.statusDetail}
              </span>
              <span className="text-[var(--border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[var(--ink-secondary)]">
                Status Kerja Saat Ini:{' '}
                <strong className="font-semibold text-[var(--ink-primary)]">
                  {occupationLabel}
                </strong>
              </span>
            </div>

            <p className="mt-2 flex items-start gap-1.5 text-xs text-[var(--ink-secondary)]">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              <span>
                {worker.fullAddress
                  ? `${worker.fullAddress} (${worker.dusun} · ${worker.rtRw}, Desa ${
                      worker.desa || DEFAULT_DESA
                    }, Kec. ${worker.kecamatan || DEFAULT_KECAMATAN})`
                  : `${worker.dusun} (${worker.rtRw}), Desa ${
                      worker.desa || DEFAULT_DESA
                    }, Kec. ${worker.kecamatan || DEFAULT_KECAMATAN}`}
              </span>
            </p>
          </div>

          <div className="bi-panel mt-4 flex flex-wrap items-center justify-around gap-4 py-3 px-4 text-center">
            <div>
              <p className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                {worker.completedJobsCount}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Kerja Selesai</p>
            </div>
            <div className="h-8 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-base font-bold text-[#16A34A] tabular-nums">
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{worker.thumbsUpCount}</span>
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Rekomendasi</p>
            </div>
            <div className="h-8 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
            <div>
              <p className="font-mono text-base font-bold text-[var(--accent)] tabular-nums">
                {workerJobs.length}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Lowongan Aktif</p>
            </div>
          </div>

          {canOfferJob &&
            !isSelf &&
            worker.availabilityStatus === 'SIAP KERJA' &&
            worker.accountIntent !== 'pencari_tenaga' &&
            onOfferJob && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOfferJob(worker);
                }}
                className="bi-btn-primary mt-4 inline-flex w-full min-h-[44px] items-center justify-center gap-2 px-4 text-sm"
              >
                <UserCheck className="h-4 w-4" />
                <span>Tawarkan Pekerjaan Langsung</span>
              </button>
            )}

          {!isMitra ? (
            <>
              <section className="mt-5 space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                  Biodata Pelamar / Warga
                </h3>
                <div className="bi-panel grid grid-cols-1 gap-2.5 p-3.5 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[var(--ink-muted)]">Tahun Lahir / Usia:</span>
                    <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                      {approxAge
                        ? `Lahir ${worker.birthYear} (±${approxAge} tahun)`
                        : `Lahir ${worker.birthYear || '-'}`}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--ink-muted)]">Status Verifikasi Desa:</span>
                    <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                      {worker.verificationStatus}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--ink-muted)]">Status Kerja Saat Ini:</span>
                    <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                      {occupationLabel}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--ink-muted)]">Kontak WhatsApp:</span>
                    <p className="mt-0.5 font-mono font-semibold text-[var(--ink-primary)]">
                      {whatsappNumber ? `+${whatsappNumber.replace(/^\+/, '')}` : '-'}
                    </p>
                  </div>
                  {worker.isAssistedSenior && worker.companionLabel && (
                    <div className="sm:col-span-2">
                      <span className="text-[var(--ink-muted)]">Pendamping Desa:</span>
                      <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                        {worker.companionLabel}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <section className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                  Tentang &amp; Pengalaman Kerja
                </h3>
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {worker.experienceNote ||
                    `Siap bekerja secara harian, borongan, maupun tetap di ${
                      worker.desa || DEFAULT_DESA
                    }, Kab. Banjarnegara.`}
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Preferensi Kerja: <strong>{worker.wagePreference}</strong> · Perkiraan
                  upah{' '}
                  <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                    {formatRupiah(worker.expectedWage)}
                  </strong>
                </p>
              </section>

              {worker.skills.length > 0 && (
                <section className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4">
                  <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                    Keahlian Utama
                  </h3>
                  {worker.skillCategories.length > 0 && (
                    <p className="text-xs font-medium text-[var(--accent)]">
                      {worker.skillCategories.join(' · ')}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {worker.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <section className="mt-5 space-y-3 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                  Data Usaha &amp; Pekerjaan yang Dibutuhkan
                </h3>
              </div>
              <div className="bi-panel flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
                {worker.businessPhoto && (
                  <img
                    src={worker.businessPhoto}
                    alt={worker.businessType}
                    referrerPolicy="no-referrer"
                    className="h-20 w-full shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover sm:w-28"
                  />
                )}
                <div className="min-w-0 space-y-1">
                  <p className="break-words text-sm font-bold text-[var(--ink-primary)]">
                    {worker.businessType ||
                      `Usaha Warga ${worker.desa || DEFAULT_DESA}`}
                  </p>
                  {worker.neededJobTitle && (
                    <p className="text-xs text-[var(--ink-secondary)]">
                      <strong>Pekerjaan Dibutuhkan:</strong> {worker.neededJobTitle}
                    </p>
                  )}
                  <p className="text-xs text-[var(--ink-secondary)]">
                    <strong>Sistem &amp; Estimasi Upah:</strong> {worker.wagePreference} ·{' '}
                    <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
                      {formatRupiah(worker.expectedWage)}
                    </span>
                  </p>
                  {worker.businessAddress && (
                    <p className="text-xs text-[var(--ink-muted)]">
                      Lokasi: {worker.businessAddress}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {workerJobs.length > 0 && (
            <section className="mt-4 space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
              <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                Lowongan Kerja Dibuka ({workerJobs.length})
              </h3>
              <div className="space-y-2">
                {workerJobs.map((job) => {
                  const existingApp = myApplications.find(
                    (a) => a.jobId === job.jobId && a.status === 'Menunggu',
                  );
                  const avail = getJobApplicationAvailability(
                    job,
                    applicantCountsByJob[job.jobId] || 0,
                  );
                  const disableApply =
                    avail.isClosed ||
                    isViewerWorking ||
                    Boolean(existingApp);

                  return (
                    <div
                      key={job.jobId}
                      className="bi-panel flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[var(--ink-primary)]">
                          {job.title}
                        </p>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          {job.workType} ·{' '}
                          <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                            {formatRupiah(job.wageEstimate)}
                          </span>{' '}
                          {job.wageUnit} · {job.dusun} · {job.acceptedCount}/
                          {job.workersNeeded} terisi
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {onOpenJobDetail && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenJobDetail(job);
                            }}
                            className="bi-btn-secondary inline-flex min-h-[38px] shrink-0 items-center justify-center px-3 text-xs whitespace-nowrap"
                          >
                            Detail
                          </button>
                        )}
                        {canApplyJobs && !isSelf && onApplyJob && (
                          <button
                            type="button"
                            disabled={disableApply}
                            onClick={() => {
                              onClose();
                              onApplyJob(job);
                            }}
                            className="bi-btn-primary inline-flex min-h-[38px] shrink-0 items-center justify-center px-3.5 text-xs disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)] disabled:text-[var(--ink-muted)] disabled:shadow-none"
                          >
                            {existingApp
                              ? `Sudah Dilamar (${existingApp.status})`
                              : avail.isClosed
                                ? avail.closedLabel
                                : isViewerWorking
                                  ? 'Sedang Bekerja'
                                  : 'Lamar Sekarang'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

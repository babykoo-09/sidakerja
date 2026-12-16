import React from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  RotateCcw,
  Share2,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  formatDeadlineLabelId,
  getJobApplicationAvailability,
  type JobApplication,
  type JobListing,
  type WorkerProfile,
} from '../types/gawe';
import {getDesaTypeLabel} from '../lib/superadminStats';
import {
  buildWaLink,
  formatRupiah,
  formatShortDateId,
  normalizeWhatsapp,
} from '../lib/utils';

interface Props {
  job: JobListing | null;
  employer?: WorkerProfile | null;
  employerWhatsapp?: string;
  myWorker?: WorkerProfile | null;
  viewerUid?: string;
  myApplication?: JobApplication | null;
  applicantCount?: number;
  isPublicPreview?: boolean;
  applying?: boolean;
  onClose: () => void;
  onOpenEmployerProfile?: (employerUid: string) => void;
  onApplyJob?: (job: JobListing) => Promise<void> | void;
  onExtendJob?: (job: JobListing) => void;
  onCloseJob?: (jobId: string) => Promise<void> | void;
  onRequireLogin?: () => void;
  onCopyLink?: (jobId: string) => void;
}

export const JobDetailModal: React.FC<Props> = ({
  job,
  employer,
  employerWhatsapp,
  myWorker,
  viewerUid,
  myApplication,
  applicantCount = 0,
  isPublicPreview = false,
  applying = false,
  onClose,
  onOpenEmployerProfile,
  onApplyJob,
  onExtendJob,
  onCloseJob,
  onRequireLogin,
  onCopyLink,
}) => {
  if (!job) return null;

  const jobKec = job.kecamatan || DEFAULT_KECAMATAN;
  const jobDesa = job.desa || DEFAULT_DESA;
  const jobDesaType = getDesaTypeLabel(jobKec, jobDesa);
  const optionalPhoto = job.workplacePhoto || job.coverImage || employer?.businessPhoto || '';
  const isOwnJob = Boolean(viewerUid && viewerUid === job.employerUid);
  const isMitra = myWorker?.accountIntent === 'pencari_tenaga';
  const isWorking = myWorker?.availabilityStatus === 'SEDANG BEKERJA';
  const workersNeeded = Math.max(1, job.workersNeeded || 1);
  const acceptedCount = job.acceptedCount || 0;
  const avail = getJobApplicationAvailability(job, applicantCount);
  const isClosed = avail.isClosed;
  const cleanWaDigits = normalizeWhatsapp(
    employerWhatsapp || myApplication?.employerWhatsapp || '',
  );

  const createdLabel =
    typeof job.createdAt === 'string' && job.createdAt
      ? formatShortDateId(job.createdAt)
      : '';

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Pekerjaan - ${job.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bi-card max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-b-none shadow-2xl sm:rounded-lg">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-3">
          <h2 className="font-display text-sm font-bold text-[var(--ink-primary)]">
            Detail Lowongan Pekerjaan
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail pekerjaan"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="h-14 w-full bg-[#1A1A1A] dark:bg-[#0E0F12]" />

        <div className="px-5 pb-6">
          <div className="-mt-8 flex items-end justify-between gap-3">
            {optionalPhoto ? (
              <img
                src={optionalPhoto}
                alt={`Lokasi ${job.businessType || job.title}`}
                referrerPolicy="no-referrer"
                className="relative h-20 w-24 rounded-lg border-4 border-[var(--surface-card)] bg-[var(--surface-card)] object-cover shadow-md"
              />
            ) : (
              <div className="relative flex h-20 w-20 items-center justify-center rounded-lg border-4 border-[var(--surface-card)] bg-[var(--accent-soft)] text-[var(--accent-ink)] shadow-md">
                <Briefcase className="h-8 w-8" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-8 sm:pt-0">
              {onCopyLink && (
                <button
                  type="button"
                  onClick={() => onCopyLink(job.jobId)}
                  className="bi-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Bagikan</span>
                </button>
              )}
              {onOpenEmployerProfile && (
                <button
                  type="button"
                  onClick={() => onOpenEmployerProfile(job.employerUid)}
                  className="bi-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                >
                  <Building2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Profil Mitra</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-3">
            <p className="text-xs font-semibold text-[var(--accent)]">
              {job.category} · {job.workType} ·{' '}
              <span
                className={
                  avail.isOpen ? 'text-[#16A34A]' : 'text-[#D97706]'
                }
              >
                {avail.closedLabel}
              </span>
            </p>

            <h3 className="mt-1 font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
              {job.title}
            </h3>

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              {onOpenEmployerProfile ? (
                <button
                  type="button"
                  onClick={() => onOpenEmployerProfile(job.employerUid)}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)] hover:text-[var(--accent)] hover:underline"
                >
                  <span>{job.employerName}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span className="font-semibold text-[var(--ink-primary)]">
                  {job.employerName}
                </span>
              )}
              {job.businessType && (
                <>
                  <span className="text-[var(--border-strong)]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[var(--ink-secondary)]">{job.businessType}</span>
                </>
              )}
            </div>

            <p className="mt-2 flex items-start gap-1.5 text-xs text-[var(--ink-secondary)]">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
              <span>
                {job.workplaceAddress
                  ? `${job.workplaceAddress} (${job.dusun}, ${jobDesaType} ${jobDesa}, Kec. ${jobKec})`
                  : `${job.dusun}, ${jobDesaType} ${jobDesa}, Kec. ${jobKec}`}
              </span>
            </p>
          </div>

          <div className="bi-panel mt-4 flex flex-wrap items-center justify-around gap-4 px-4 py-3 text-center">
            <div>
              <p className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                {formatRupiah(job.wageEstimate)}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">{job.wageUnit}</p>
            </div>
            <div className="h-8 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-base font-bold text-[var(--accent)] tabular-nums">
                <Users className="h-3.5 w-3.5" />
                <span>
                  {acceptedCount}/{workersNeeded}
                </span>
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Kuota Terisi</p>
            </div>
            <div className="h-8 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>±{job.estimatedDays} hari</span>
              </p>
              <p className="text-xs text-[var(--ink-muted)]">Estimasi Durasi</p>
            </div>
          </div>

          <section className="mt-5 space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <h4 className="font-display text-sm font-bold text-[var(--ink-primary)]">
              Deskripsi Pekerjaan
            </h4>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink-secondary)]">
              {job.description ||
                `Pekerjaan ${job.workType.toLowerCase()} bidang ${job.category} bersama ${job.employerName} di ${jobDesaType} ${jobDesa}.`}
            </p>
          </section>

          <section className="mt-4 space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
            <h4 className="font-display text-sm font-bold text-[var(--ink-primary)]">
              Rincian Penempatan &amp; Jadwal
            </h4>
            <div className="bi-panel grid grid-cols-1 gap-2.5 p-3.5 text-xs sm:grid-cols-2">
              <div>
                <span className="text-[var(--ink-muted)]">Sistem &amp; Upah:</span>
                <p className="mt-0.5 font-semibold text-[var(--ink-primary)] tabular-nums">
                  {job.workType} · {formatRupiah(job.wageEstimate)} ({job.wageUnit})
                </p>
              </div>
              <div>
                <span className="text-[var(--ink-muted)]">Kebutuhan Tenaga:</span>
                <p className="mt-0.5 font-semibold text-[var(--ink-primary)] tabular-nums">
                  {workersNeeded} orang ({Math.max(0, workersNeeded - acceptedCount)} posisi
                  tersedia)
                </p>
              </div>
              <div>
                <span className="text-[var(--ink-muted)]">Wilayah Penempatan:</span>
                <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                  {job.dusun}, {jobDesaType} {jobDesa}, Kec. {jobKec}
                </p>
              </div>
              <div>
                <span className="text-[var(--ink-muted)]">Perkiraan Selesai:</span>
                <p className="mt-0.5 inline-flex items-center gap-1 font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                  <CalendarClock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>
                    {job.expectedEndDate ? formatShortDateId(job.expectedEndDate) : '-'}
                  </span>
                </p>
              </div>
              {job.applyDeadlineIso && (
                <div>
                  <span className="text-[var(--ink-muted)]">Batas Waktu Melamar:</span>
                  <p className="mt-0.5 font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                    {formatDeadlineLabelId(job.applyDeadlineIso)}
                  </p>
                </div>
              )}
              {avail.maxApplicants > 0 && (
                <div>
                  <span className="text-[var(--ink-muted)]">Batas Pelamar:</span>
                  <p className="mt-0.5 font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                    {avail.applicantCount}/{avail.maxApplicants} pelamar
                  </p>
                </div>
              )}
              {createdLabel && (
                <div className="sm:col-span-2">
                  <span className="text-[var(--ink-muted)]">Dipublikasikan:</span>
                  <p className="mt-0.5 font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                    {createdLabel}
                  </p>
                </div>
              )}
            </div>
          </section>

          {job.skillsRequired.length > 0 && (
            <section className="mt-4 space-y-2 border-t border-[var(--border-hairline)] pt-4">
              <h4 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                Keahlian yang Dibutuhkan
              </h4>
              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                {job.skillsRequired.join(' · ')}
              </p>
            </section>
          )}

          <div className="mt-5 border-t border-[var(--border-hairline)] pt-4">
            {isPublicPreview ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireLogin?.();
                  }}
                  className="bi-btn-primary inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 px-4 text-sm whitespace-nowrap"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Masuk &amp; Lamar Pekerjaan</span>
                </button>
              </div>
            ) : isOwnJob ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="bi-panel flex flex-1 min-h-[44px] items-center justify-center px-4 text-xs font-semibold text-[var(--ink-secondary)]">
                  {isClosed ? avail.closedLabel : 'Lowongan Anda Sendiri'}
                </div>
                {onExtendJob && job.status !== 'Selesai' && (
                  <button
                    type="button"
                    onClick={() => onExtendJob(job)}
                    className="bi-btn-primary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-4 text-xs whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isClosed ? 'Buka Lagi / Perpanjang' : 'Atur Batas / Perpanjang'}</span>
                  </button>
                )}
                {onCloseJob && avail.isOpen && (
                  <button
                    type="button"
                    onClick={() => onCloseJob(job.jobId)}
                    className="bi-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                  >
                    <Lock className="h-3.5 w-3.5 text-[#D97706]" />
                    <span>Tutup</span>
                  </button>
                )}
              </div>
            ) : isMitra ? (
              <div className="bi-panel flex min-h-[44px] items-center justify-center px-4 text-xs font-medium text-[var(--ink-secondary)]">
                Mode Mitra Usaha (Pasang Lowongan)
              </div>
            ) : myApplication ? (
              <div className="space-y-2.5">
                <div className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF3] px-3 text-xs font-semibold text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Status Lamaran: {myApplication.status}</span>
                </div>
                {cleanWaDigits && (
                  <a
                    href={buildWaLink(
                      cleanWaDigits,
                      `Halo ${job.employerName}, saya ${
                        myWorker?.fullName ||
                        `warga Desa ${myWorker?.desa || DEFAULT_DESA}`
                      } yang melamar "${job.title}" di SIDAKERJA ${jobDesaType} ${jobDesa}.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 text-xs font-semibold text-white transition hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Hubungi Mitra via WhatsApp</span>
                  </a>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={!myWorker || isWorking || isClosed || applying}
                onClick={() => onApplyJob?.(job)}
                className="bi-btn-primary inline-flex w-full min-h-[44px] items-center justify-center px-4 text-sm disabled:cursor-not-allowed disabled:bg-[var(--surface-subtle)] disabled:text-[var(--ink-muted)] disabled:shadow-none"
              >
                {applying
                  ? 'Mengirim Lamaran...'
                  : isClosed
                    ? avail.closedLabel
                    : isWorking
                      ? 'Sedang Bekerja'
                      : 'Lamar Pekerjaan Sekarang'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

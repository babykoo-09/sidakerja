import React from 'react';
import {AlertCircle, Briefcase, CheckCircle2, MapPin, X} from 'lucide-react';
import {
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  type JobListing,
  type WorkerProfile,
} from '../types/gawe';
import {getDesaTypeLabel} from '../lib/superadminStats';
import {formatRupiah} from '../lib/utils';

interface Props {
  job: JobListing | null;
  myWorker: WorkerProfile | null;
  submitting?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}

export const ApplyConfirmModal: React.FC<Props> = ({
  job,
  myWorker,
  submitting = false,
  onCancel,
  onConfirm,
}) => {
  if (!job) return null;

  const jobKec = job.kecamatan || DEFAULT_KECAMATAN;
  const jobDesa = job.desa || DEFAULT_DESA;
  const jobDesaType = getDesaTypeLabel(jobKec, jobDesa);

  return (
    <div
      className="fixed inset-0 z-[360] flex items-end justify-center bg-[#1A1A1A]/65 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Konfirmasi Pengiriman Lamaran"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onCancel();
      }}
    >
      <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-2xl sm:rounded-lg sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                Konfirmasi Melamar Pekerjaan
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Periksa kembali lowongan sebelum mengirim lamaran.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            aria-label="Tutup konfirmasi lamaran"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div className="bi-panel space-y-1.5 p-3.5 text-xs">
            <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
              {job.title}
            </p>
            <p className="text-[var(--ink-secondary)]">
              Mitra: <strong className="text-[var(--ink-primary)]">{job.employerName}</strong>
            </p>
            <p className="flex items-center gap-1 text-[var(--ink-secondary)]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span>
                {job.dusun}, {jobDesaType} {jobDesa}, Kec. {jobKec}
              </span>
            </p>
            <p className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
              {job.workType} · {formatRupiah(job.wageEstimate)} ({job.wageUnit})
            </p>
          </div>

          {myWorker && (
            <p className="text-xs text-[var(--ink-secondary)]">
              Data pelamar: <strong className="text-[var(--ink-primary)]">{myWorker.fullName}</strong>{' '}
              ({myWorker.dusun}) akan dikirim ke mitra usaha.
            </p>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs text-[var(--ink-secondary)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span>
              Setelah melamar, Anda masih dapat membatalkan lamaran dalam{' '}
              <strong className="text-[var(--ink-primary)]">24 jam</strong> melalui menu
              Aktivitas.
            </span>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="bi-btn-secondary min-h-[42px] px-4 text-xs whitespace-nowrap disabled:opacity-55"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="bi-btn-primary inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 px-4 text-xs whitespace-nowrap disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{submitting ? 'Mengirim Lamaran...' : 'Ya, Kirim Lamaran'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

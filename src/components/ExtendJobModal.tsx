import React, {useEffect, useState} from 'react';
import {CalendarClock, RotateCcw, Users, X} from 'lucide-react';
import {
  buildApplicantCountsByJob,
  formatDeadlineLabelId,
  type JobApplication,
  type JobListing,
} from '../types/gawe';
import type {UpdateJobAvailabilityInput} from '../services/demoStore';

interface Props {
  job: JobListing | null;
  applications: JobApplication[];
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (jobId: string, input: UpdateJobAvailabilityInput) => Promise<void>;
}

function toDatetimeLocalValue(iso?: string, fallbackDays = 7): string {
  const baseMs = iso ? Date.parse(iso) : NaN;
  const target =
    Number.isFinite(baseMs) && baseMs > Date.now()
      ? new Date(baseMs)
      : new Date(Date.now() + fallbackDays * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(
    target.getDate(),
  )}T${pad(target.getHours())}:${pad(target.getMinutes())}`;
}

export const ExtendJobModal: React.FC<Props> = ({
  job,
  applications,
  submitting = false,
  onClose,
  onSubmit,
}) => {
  const [useDeadline, setUseDeadline] = useState(true);
  const [deadlineLocal, setDeadlineLocal] = useState('');
  const [maxApplicants, setMaxApplicants] = useState('');
  const [workersNeeded, setWorkersNeeded] = useState('1');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!job) return;
    setErrorMsg('');
    setUseDeadline(true);
    setDeadlineLocal(toDatetimeLocalValue(job.applyDeadlineIso, 7));
    setMaxApplicants(job.maxApplicants ? String(job.maxApplicants) : '');
    const minNeeded = Math.max(1, job.workersNeeded || 1, (job.acceptedCount || 0) + (job.acceptedCount >= (job.workersNeeded || 1) ? 1 : 0));
    setWorkersNeeded(String(minNeeded));
  }, [job]);

  if (!job) return null;

  const countsByJob = buildApplicantCountsByJob(applications);
  const activeApplicants = countsByJob[job.jobId] || 0;
  const acceptedCount = job.acceptedCount || 0;

  const applyPresetDays = (days: number) => {
    setUseDeadline(true);
    const future = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    setDeadlineLocal(
      `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(
        future.getDate(),
      )}T23:59`,
    );
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    let applyDeadlineIso: string | undefined;
    if (useDeadline) {
      if (!deadlineLocal.trim()) {
        setErrorMsg('Pilih tanggal & jam batas waktu melamar atau pilih Tanpa Batas.');
        return;
      }
      const ms = Date.parse(deadlineLocal);
      if (!Number.isFinite(ms) || ms <= Date.now()) {
        setErrorMsg('Batas waktu baru harus lebih besar dari waktu sekarang.');
        return;
      }
      applyDeadlineIso = new Date(ms).toISOString();
    }

    const parsedWorkersNeeded = Math.max(1, Math.floor(Number(workersNeeded) || 1));
    if (parsedWorkersNeeded <= acceptedCount) {
      setErrorMsg(
        `Sudah ada ${acceptedCount} orang diterima. Naikkan kuota orang menjadi minimal ${acceptedCount + 1}.`,
      );
      return;
    }

    const parsedMaxApplicants =
      maxApplicants.trim() && Number(maxApplicants) > 0
        ? Math.floor(Number(maxApplicants))
        : undefined;
    if (parsedMaxApplicants && parsedMaxApplicants <= activeApplicants) {
      setErrorMsg(
        `Sudah ada ${activeApplicants} pelamar aktif. Naikkan batas pelamar menjadi minimal ${activeApplicants + 1} atau kosongkan.`,
      );
      return;
    }

    try {
      await onSubmit(job.jobId, {
        action: 'extend_reopen',
        applyDeadlineIso,
        maxApplicants: parsedMaxApplicants,
        workersNeeded: parsedWorkersNeeded,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memperbarui lowongan.',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-[340] flex items-end justify-center bg-[#1A1A1A]/65 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Perpanjang dan Buka Kembali Lowongan"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-2xl sm:rounded-lg sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
              Perpanjang &amp; Buka Kembali Lowongan
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] line-clamp-1">
              {job.title}
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup dialog perpanjang lowongan"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
              {errorMsg}
            </div>
          )}

          <div className="bi-panel grid grid-cols-2 gap-3 p-3 text-xs">
            <div>
              <span className="text-[var(--ink-muted)]">Pelamar Aktif:</span>
              <p className="mt-0.5 font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                {activeApplicants} orang
              </p>
            </div>
            <div>
              <span className="text-[var(--ink-muted)]">Pekerja Diterima:</span>
              <p className="mt-0.5 font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                {acceptedCount}/{job.workersNeeded} orang
              </p>
            </div>
            {job.applyDeadlineIso && (
              <div className="col-span-2 border-t border-[var(--border-hairline)] pt-2">
                <span className="text-[var(--ink-muted)]">Batas Waktu Sebelumnya:</span>
                <p className="mt-0.5 font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                  {formatDeadlineLabelId(job.applyDeadlineIso)}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                <CalendarClock className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Batas Waktu Melamar</span>
              </label>
              <button
                type="button"
                onClick={() => setUseDeadline((prev) => !prev)}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                {useDeadline ? 'Ganti Tanpa Batas' : 'Atur Batas Waktu'}
              </button>
            </div>

            {useDeadline ? (
              <>
                <input
                  type="datetime-local"
                  value={deadlineLocal}
                  onChange={(e) => setDeadlineLocal(e.target.value)}
                  className="bi-input w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {[3, 7, 14].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => applyPresetDays(days)}
                      className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
                    >
                      +{days} Hari
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="bi-panel px-3 py-2.5 text-xs text-[var(--ink-secondary)]">
                Tanpa batas waktu — lowongan tetap terbuka sampai kuota terpenuhi atau
                ditutup manual.
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Kuota Diterima (Orang)</span>
              </label>
              <input
                type="number"
                min={Math.max(1, acceptedCount + 1)}
                max={100}
                value={workersNeeded}
                onChange={(e) => setWorkersNeeded(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Batas Maks. Pelamar (Opsional)
              </label>
              <input
                type="number"
                min={Math.max(1, activeApplicants + 1)}
                max={500}
                placeholder="Bebas"
                value={maxApplicants}
                onChange={(e) => setMaxApplicants(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[var(--border-hairline)] pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="bi-btn-secondary inline-flex min-h-[42px] items-center justify-center px-4 text-xs whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bi-btn-primary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-4 text-xs disabled:opacity-60 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{submitting ? 'Menyimpan...' : 'Buka Lagi & Simpan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

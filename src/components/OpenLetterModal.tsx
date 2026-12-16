import React, {useState} from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  MessageCircle,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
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
  application: JobApplication | null;
  job?: JobListing | null;
  employer?: WorkerProfile | null;
  applicant?: WorkerProfile | null;
  viewerIsEmployer?: boolean;
  onClose: () => void;
}

export const OpenLetterModal: React.FC<Props> = ({
  application,
  job,
  employer,
  applicant,
  viewerIsEmployer = false,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!application) return null;

  const isAccepted =
    application.status === 'Diterima' || application.status === 'Selesai';
  const isRejected = application.status === 'Ditolak';

  if (!isAccepted && !isRejected) return null;

  const desa = job?.desa || employer?.desa || applicant?.desa || DEFAULT_DESA;
  const kecamatan =
    job?.kecamatan || employer?.kecamatan || applicant?.kecamatan || DEFAULT_KECAMATAN;
  const desaType = getDesaTypeLabel(kecamatan, desa);
  const businessName = job?.businessType || employer?.businessType || application.employerName;
  const locationText =
    job?.workplaceAddress ||
    `${job?.dusun || application.applicantDusun}, ${desaType} ${desa}, Kec. ${kecamatan}`;

  const decidedIso = (application.decidedAtIso || '').slice(0, 10);
  const decidedDateLabel = decidedIso
    ? formatShortDateId(decidedIso)
    : formatShortDateId(new Date().toISOString().slice(0, 10));

  const letterNumber = `SKJ/${application.jobId.slice(-5).toUpperCase()}/${application.applicationId
    .slice(-4)
    .toUpperCase()}`;

  const decisionReason =
    application.decisionNote ||
    (isAccepted
      ? 'Memenuhi kualifikasi dan kebutuhan tenaga kerja pada posisi terkait.'
      : 'Belum sesuai dengan kebutuhan kualifikasi atau kuota posisi saat ini.');

  const letterPlainText = [
    `SURAT TERBUKA HASIL SELEKSI TENAGA KERJA`,
    `Nomor: ${letterNumber}`,
    `Pemberi Kerja: ${application.employerName} (${businessName})`,
    `Wilayah: ${desaType} ${desa}, Kec. ${kecamatan}, Kab. Banjarnegara`,
    `Tanggal: ${decidedDateLabel}`,
    ``,
    `Kepada Yth. ${application.applicantName}`,
    `Alamat: ${application.applicantDusun}`,
    ``,
    isAccepted
      ? `Dengan hormat, berdasarkan lamaran Saudara/i pada posisi "${application.jobTitle}" (${application.workType}), dengan ini kami menyatakan bahwa lamaran Saudara/i DITERIMA.`
      : `Dengan hormat, terima kasih atas ketertarikan dan lamaran Saudara/i pada posisi "${application.jobTitle}" (${application.workType}). Setelah mempertimbangkan kebutuhan saat ini, dengan berat hati kami sampaikan bahwa lamaran Saudara/i BELUM DAPAT DITERIMA.`,
    ``,
    `Catatan Keputusan: ${decisionReason}`,
    ...(isAccepted && job
      ? [
          `Lokasi Kerja: ${locationText}`,
          `Estimasi Upah: ${formatRupiah(job.wageEstimate)} (${job.wageUnit})`,
          `Perkiraan Selesai: ${formatShortDateId(application.expectedEndDate)}`,
        ]
      : []),
    ``,
    `Hormat kami,`,
    `${application.employerName}`,
    `${businessName} · SIDAKERJA Kab. Banjarnegara`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(letterPlainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const targetWa = viewerIsEmployer
    ? normalizeWhatsapp(application.applicantWhatsapp || '')
    : normalizeWhatsapp(application.employerWhatsapp || '');

  return (
    <div
      className="fixed inset-0 z-[360] flex items-end justify-center bg-[#1A1A1A]/65 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Surat Terbuka - ${application.jobTitle}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bi-card max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-b-none shadow-2xl sm:rounded-lg">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--surface-card)] px-5 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="font-display text-sm font-bold text-[var(--ink-primary)]">
              Surat Terbuka Hasil Lamaran
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup surat terbuka"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Kop Surat */}
          <div className="border-b-2 border-[var(--border-strong)] pb-3 text-center">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--ink-muted)]">
              SIDAKERJA · Kabupaten Banjarnegara
            </p>
            <p className="mt-0.5 font-display text-base font-bold text-[var(--ink-primary)]">
              {businessName}
            </p>
            <p className="text-xs text-[var(--ink-secondary)]">
              {desaType} {desa}, Kecamatan {kecamatan}
            </p>
          </div>

          {/* Decision Status Banner */}
          <div
            className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
              isAccepted
                ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-bold">
              {isAccepted ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span>
                {isAccepted
                  ? 'SURAT TERBUKA PENERIMAAN KERJA'
                  : 'SURAT TERBUKA PENOLAKAN / HASIL SELEKSI'}
              </span>
            </span>
            <span className="font-mono text-[11px] font-semibold tabular-nums">
              {letterNumber}
            </span>
          </div>

          {/* Addressee & Meta */}
          <div className="grid grid-cols-1 gap-2 text-xs text-[var(--ink-secondary)] sm:grid-cols-2">
            <div>
              <p className="text-[var(--ink-muted)]">Kepada Yth.</p>
              <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                {application.applicantName}
              </p>
              <p>{application.applicantDusun}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-[var(--ink-muted)]">Tanggal Diterbitkan</p>
              <p className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                {decidedDateLabel}
              </p>
              <p className="text-[var(--ink-muted)]">
                Posisi: <strong className="text-[var(--ink-primary)]">{application.jobTitle}</strong>
              </p>
            </div>
          </div>

          {/* Formal Letter Body */}
          <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <p>Dengan hormat,</p>

            {isAccepted ? (
              <p>
                Berdasarkan lamaran pekerjaan yang Saudara/i ajukan untuk posisi{' '}
                <strong className="text-[var(--ink-primary)]">{application.jobTitle}</strong>{' '}
                ({application.workType}), kami menyatakan bahwa Saudara/i{' '}
                <strong className="text-[#16A34A]">DITERIMA</strong> untuk bekerja bersama{' '}
                <strong className="text-[var(--ink-primary)]">{businessName}</strong>.
              </p>
            ) : (
              <p>
                Terima kasih atas lamaran pekerjaan yang Saudara/i kirimkan untuk posisi{' '}
                <strong className="text-[var(--ink-primary)]">{application.jobTitle}</strong>{' '}
                ({application.workType}) di{' '}
                <strong className="text-[var(--ink-primary)]">{businessName}</strong>. Setelah
                melakukan peninjauan, kami sampaikan bahwa lamaran Saudara/i{' '}
                <strong className="text-[#DC2626]">BELUM DAPAT DITERIMA</strong> pada periode
                ini.
              </p>
            )}

            <div className="bi-panel space-y-1.5 p-3.5 text-xs">
              <p className="font-semibold text-[var(--ink-primary)]">
                {isAccepted ? 'Rincian Penempatan & Catatan:' : 'Keterangan Keputusan:'}
              </p>
              <p className="text-[var(--ink-secondary)]">{decisionReason}</p>
              {isAccepted && (
                <div className="grid grid-cols-1 gap-1.5 border-t border-[var(--border-hairline)] pt-2 sm:grid-cols-2">
                  <p>
                    <span className="text-[var(--ink-muted)]">Lokasi:</span>{' '}
                    <strong className="text-[var(--ink-primary)]">{locationText}</strong>
                  </p>
                  <p className="font-mono tabular-nums">
                    <span className="text-[var(--ink-muted)]">Upah:</span>{' '}
                    <strong className="text-[var(--ink-primary)]">
                      {job ? `${formatRupiah(job.wageEstimate)} (${job.wageUnit})` : '-'}
                    </strong>
                  </p>
                  <p className="font-mono tabular-nums sm:col-span-2">
                    <span className="text-[var(--ink-muted)]">Perkiraan Selesai:</span>{' '}
                    <strong className="text-[var(--ink-primary)]">
                      {formatShortDateId(application.expectedEndDate)}
                    </strong>
                  </p>
                </div>
              )}
            </div>

            <p>
              {isAccepted
                ? 'Silakan segera melakukan koordinasi jadwal mulai kerja melalui WhatsApp resmi mitra usaha.'
                : 'Kami sangat menghargai niat baik dan keahlian Saudara/i. Tetap pantau lowongan terbuka lainnya di wilayah Banjarnegara melalui SIDAKERJA.'}
            </p>
          </div>

          {/* Signature */}
          <div className="flex flex-col items-end border-t border-[var(--border-hairline)] pt-3 text-right text-xs">
            <p className="text-[var(--ink-muted)]">
              {desaType} {desa}, {decidedDateLabel}
            </p>
            <p className="mt-2 font-display text-sm font-bold text-[var(--ink-primary)]">
              {application.employerName}
            </p>
            <p className="text-[var(--ink-secondary)]">{businessName}</p>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                    <span className="text-[#16A34A]">Surat Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Salin Surat</span>
                  </>
                )}
              </button>

              {targetWa && (
                <a
                  href={buildWaLink(
                    targetWa,
                    viewerIsEmployer
                      ? `Halo ${application.applicantName}, terkait Surat Terbuka (${letterNumber}) untuk posisi "${application.jobTitle}" di SIDAKERJA.`
                      : `Halo ${application.employerName}, saya ${application.applicantName} telah membaca Surat Terbuka (${letterNumber}) untuk posisi "${application.jobTitle}" di SIDAKERJA.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 text-xs font-semibold text-white transition hover:bg-[#15803D] whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{viewerIsEmployer ? 'WhatsApp Pelamar' : 'WhatsApp Mitra'}</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="bi-btn-primary min-h-[40px] px-4 text-xs whitespace-nowrap"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, {useEffect, useState} from 'react';
import {
  Bell,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Lock,
  MapPin,
  MessageCircle,
  RotateCcw,
  ThumbsUp,
  Trash2,
  User,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  formatDeadlineLabelId,
  getJobApplicationAvailability,
  inferOccupationCategory,
  type JobApplication,
  type JobListing,
  type NotificationItem,
  type WorkerProfile,
} from '../types/gawe';
import {
  buildWaLink,
  formatRupiah,
  formatShortDateId,
  normalizeWhatsapp,
} from '../lib/utils';
import {APPLICATION_CANCEL_WINDOW_MS} from '../services/demoStore';
import {OpenLetterModal} from './OpenLetterModal';

interface Props {
  isMitra?: boolean;
  myJobs?: JobListing[];
  applicantCountsByJob?: Record<string, number>;
  sentApplications: JobApplication[];
  receivedApplications: JobApplication[];
  notifications: NotificationItem[];
  workersById: Record<string, WorkerProfile>;
  jobsById: Record<string, JobListing>;
  onAcceptApplicant: (app: JobApplication) => Promise<void>;
  onRejectApplicant: (app: JobApplication, reason?: string) => Promise<void>;
  onCancelApplication: (app: JobApplication) => Promise<void>;
  onAcceptDirectOffer: (app: JobApplication) => Promise<void>;
  onCompleteJob: (
    app: JobApplication,
    thumbsUp: boolean,
    note: string,
  ) => Promise<void>;
  onMarkNotifRead: (notifId: string) => Promise<void>;
  onDeleteNotification: (notifId: string) => Promise<void>;
  onClearNotifications: () => Promise<void>;
  onDeleteActivity: (app: JobApplication) => Promise<void>;
  onDeleteClosedActivities: (scope: 'lamaran' | 'pelamar') => Promise<void>;
  onExtendJob?: (job: JobListing) => void;
  onCloseJob?: (jobId: string) => Promise<void>;
  onOpenJobDetail?: (job: JobListing) => void;
  onOpenPublicProfile: (uidOrWorkerId: string) => void;
}

const OPENED_LETTERS_STORAGE_KEY = 'sidakerja_opened_letters_v1';

function readOpenedLetters(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(OPENED_LETTERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function getOpenLetterKey(app: JobApplication): string {
  return `${app.applicationId}:${app.status}:${app.decidedAtIso || ''}`;
}

export const AktivitasView: React.FC<Props> = ({
  isMitra = false,
  myJobs = [],
  applicantCountsByJob = {},
  sentApplications,
  receivedApplications,
  notifications,
  workersById,
  jobsById,
  onAcceptApplicant,
  onRejectApplicant,
  onCancelApplication,
  onAcceptDirectOffer,
  onCompleteJob,
  onMarkNotifRead,
  onDeleteNotification,
  onClearNotifications,
  onDeleteActivity,
  onDeleteClosedActivities,
  onExtendJob,
  onCloseJob,
  onOpenJobDetail,
  onOpenPublicProfile,
}) => {
  const showPelamarTab = isMitra || receivedApplications.length > 0;
  const showLowonganTab = isMitra || myJobs.length > 0;
  const [subTab, setSubTab] = useState<'lamaran' | 'pelamar' | 'lowongan' | 'notifikasi'>(
    isMitra ? 'pelamar' : 'lamaran',
  );
  const [reviewTarget, setReviewTarget] = useState<JobApplication | null>(null);
  const [thumbsUp, setThumbsUp] = useState(true);
  const [reviewNote, setReviewNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<JobApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<JobApplication | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deleteActivityTarget, setDeleteActivityTarget] = useState<JobApplication | null>(null);
  const [clearScopeTarget, setClearScopeTarget] = useState<'lamaran' | 'pelamar' | null>(null);
  const [confirmClearNotifs, setConfirmClearNotifs] = useState(false);
  const [clearingBusy, setClearingBusy] = useState(false);
  const [letterTarget, setLetterTarget] = useState<{
    app: JobApplication;
    viewerIsEmployer: boolean;
  } | null>(null);
  const [openedLetters, setOpenedLetters] = useState<Record<string, boolean>>(() =>
    readOpenedLetters(),
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const effectiveSubTab =
    subTab === 'pelamar' && !showPelamarTab
      ? 'lamaran'
      : subTab === 'lowongan' && !showLowonganTab
        ? 'lamaran'
        : subTab;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const closedSentCount = sentApplications.filter(
    (a) => a.status !== 'Menunggu' && a.status !== 'Diterima',
  ).length;
  const closedReceivedCount = receivedApplications.filter(
    (a) => a.status !== 'Menunggu' && a.status !== 'Diterima',
  ).length;

  const handleOpenLetter = (app: JobApplication, viewerIsEmployer: boolean) => {
    setLetterTarget({app, viewerIsEmployer});
    const key = getOpenLetterKey(app);
    setOpenedLetters((prev) => {
      if (prev[key]) return prev;
      const next = {...prev, [key]: true};
      try {
        localStorage.setItem(OPENED_LETTERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const getCancelWindow = (app: JobApplication) => {
    const appliedMs = app.appliedAtIso ? Date.parse(app.appliedAtIso) : NaN;
    const validApplied = Number.isFinite(appliedMs);
    const remainingMs = validApplied
      ? Math.max(0, APPLICATION_CANCEL_WINDOW_MS - Math.max(0, nowMs - appliedMs))
      : 0;
    const canCancel =
      app.type === 'LAMARAN' &&
      app.status === 'Menunggu' &&
      validApplied &&
      remainingMs > 0;
    const hoursLeft = Math.floor(remainingMs / (60 * 60 * 1000));
    const minsLeft = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
    const appliedLabel = validApplied
      ? new Date(appliedMs).toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
    return {canCancel, hoursLeft, minsLeft, appliedLabel};
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setBusyId(reviewTarget.applicationId);
    try {
      await onCompleteJob(reviewTarget, thumbsUp, reviewNote);
      setReviewTarget(null);
      setReviewNote('');
      setThumbsUp(true);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setBusyId(cancelTarget.applicationId);
    try {
      await onCancelApplication(cancelTarget);
      setCancelTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.applicationId);
    try {
      await onRejectApplicant(rejectTarget, rejectReason);
      setRejectTarget(null);
      setRejectReason('');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <section className="bi-card bi-enter min-w-0 p-4 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              Aktivitas Kerja Saya
            </h1>
            <p className="mt-1 max-w-[72ch] text-sm text-[var(--ink-secondary)]">
              Pantau lamaran terkirim, pelamar masuk, status pekerja aktif, dan pesan
              WhatsApp otomatis.
            </p>
          </div>

          <div
            className={`grid w-full gap-1 rounded-lg bg-[var(--surface-subtle)] p-1 sm:inline-flex sm:w-auto sm:flex-wrap sm:shrink-0 ${
              showPelamarTab && showLowonganTab
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-2 sm:grid-cols-3'
            }`}
          >
            <button
              type="button"
              onClick={() => setSubTab('lamaran')}
              className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3 ${
                effectiveSubTab === 'lamaran'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Lamaran ({sentApplications.length})
            </button>
            {showPelamarTab && (
              <button
                type="button"
                onClick={() => setSubTab('pelamar')}
                className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3 ${
                  effectiveSubTab === 'pelamar'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Pelamar ({receivedApplications.length})
              </button>
            )}
            {showLowonganTab && (
              <button
                type="button"
                onClick={() => setSubTab('lowongan')}
                className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3 ${
                  effectiveSubTab === 'lowongan'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Lowongan Saya ({myJobs.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSubTab('notifikasi')}
              className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3 ${
                effectiveSubTab === 'notifikasi'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Notifikasi{unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          </div>
        </div>
      </section>

      {/* Sent Applications & Direct Offers */}
      {effectiveSubTab === 'lamaran' && (
        <div className="space-y-3">
          {closedSentCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2.5">
              <p className="text-xs text-[var(--ink-secondary)]">
                Ada <strong className="text-[var(--ink-primary)]">{closedSentCount}</strong>{' '}
                riwayat lamaran selesai/ditolak/dibatalkan.
              </p>
              <button
                type="button"
                onClick={() => setClearScopeTarget('lamaran')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:border-[#7F1D1D] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#FCA5A5] whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan Riwayat</span>
              </button>
            </div>
          )}

          {sentApplications.length === 0 ? (
            <div className="bi-card p-8 text-center">
              <ClipboardList className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--ink-secondary)]">
                Belum ada lamaran kerja atau tawaran langsung yang masuk.
              </p>
            </div>
          ) : (
            sentApplications.map((app) => {
              const isDirectOffer = app.type === 'PENAWARAN_LANGSUNG';
              const job = jobsById[app.jobId];
              const isQuotaFull = job
                ? job.status !== 'Terbuka' ||
                  (job.acceptedCount || 0) >= Math.max(1, job.workersNeeded || 1)
                : false;
              const cleanEmployerWa = normalizeWhatsapp(app.employerWhatsapp || '');
              const cancelInfo = getCancelWindow(app);
              const hasOpenLetter =
                app.status === 'Diterima' ||
                app.status === 'Selesai' ||
                app.status === 'Ditolak';
              const isLetterOpened = Boolean(openedLetters[getOpenLetterKey(app)]);
              const statusToneClass =
                app.status === 'Diterima' || app.status === 'Selesai'
                  ? 'text-[#16A34A]'
                  : app.status === 'Ditolak'
                    ? 'text-[#DC2626]'
                    : app.status === 'Dibatalkan'
                      ? 'text-[var(--ink-muted)]'
                      : 'text-[var(--accent)]';

              return (
                <article
                  key={app.applicationId}
                  className="bi-card bi-enter flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--ink-muted)]">
                      {isDirectOffer ? 'Tawaran Langsung' : 'Lamaran Terkirim'} ·{' '}
                      <span className="font-semibold text-[var(--ink-primary)]">
                        {app.workType}
                      </span>{' '}
                      · Estimasi selesai {formatShortDateId(app.expectedEndDate)}
                      {cancelInfo.appliedLabel ? (
                        <span className="font-mono tabular-nums">
                          {' '}
                          · Dikirim {cancelInfo.appliedLabel}
                        </span>
                      ) : null}
                    </p>
                    <h3 className="mt-1 font-display text-base font-bold text-[var(--ink-primary)]">
                      {app.jobTitle}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-secondary)]">
                      <button
                        type="button"
                        onClick={() => onOpenPublicProfile(app.employerUid)}
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                      >
                        <span>{app.employerName}</span>
                        <ExternalLink className="h-3 w-3" />
                      </button>
                      <span className="text-[var(--border-strong)]">·</span>
                      <span className={`font-semibold ${statusToneClass}`}>
                        Status: {app.status}
                      </span>
                    </div>

                    {!isDirectOffer && app.status === 'Menunggu' && (
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)] tabular-nums">
                        {cancelInfo.canCancel ? (
                          <>
                            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span>
                              Bisa dibatalkan dalam{' '}
                              <strong className="text-[var(--ink-primary)]">
                                {cancelInfo.hoursLeft} jam {cancelInfo.minsLeft} mnt
                              </strong>
                            </span>
                          </>
                        ) : (
                          <>
                            <Lock className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                            <span>
                              Batas pembatalan 24 jam berakhir (lamaran terkunci).
                            </span>
                          </>
                        )}
                      </p>
                    )}

                    {app.status === 'Dibatalkan' && app.canceledAtIso && (
                      <p className="mt-1.5 text-xs text-[var(--ink-muted)] tabular-nums">
                        Dibatalkan pada{' '}
                        {new Date(app.canceledAtIso).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isDirectOffer && app.status === 'Menunggu' && (
                      <button
                        type="button"
                        disabled={busyId === app.applicationId || isQuotaFull}
                        onClick={async () => {
                          setBusyId(app.applicationId);
                          try {
                            await onAcceptDirectOffer(app);
                          } catch {
                            // Error toast handled in parent
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="bi-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{isQuotaFull ? 'Kuota Penuh' : 'Terima Tawaran'}</span>
                      </button>
                    )}

                    {!isDirectOffer && app.status === 'Menunggu' && (
                      cancelInfo.canCancel ? (
                        <button
                          type="button"
                          disabled={busyId === app.applicationId}
                          onClick={() => setCancelTarget(app)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 text-xs font-semibold text-[#B91C1C] transition hover:bg-[#FEE2E2] disabled:opacity-55 dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5] dark:hover:bg-[#7F1D1D]/50 whitespace-nowrap"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Batalkan Lamaran</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          title="Pembatalan hanya berlaku kurang dari 24 jam sejak melamar"
                          className="inline-flex min-h-[40px] cursor-not-allowed items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink-muted)] opacity-75 whitespace-nowrap"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          <span>Terkunci (&gt;24 Jam)</span>
                        </button>
                      )
                    )}

                    {hasOpenLetter && (
                      <button
                        type="button"
                        onClick={() => handleOpenLetter(app, false)}
                        className={
                          isLetterOpened
                            ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--border-hairline)] dark:border-[#3A404D] dark:bg-[#2A2F39] dark:text-[#9CA3AF] dark:hover:bg-[#353B47] whitespace-nowrap'
                            : 'bi-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap'
                        }
                      >
                        <FileText className="h-4 w-4" />
                        <span>Lihat Surat Terbuka</span>
                      </button>
                    )}

                    {cleanEmployerWa && app.status !== 'Dibatalkan' && (
                      <a
                        href={buildWaLink(
                          cleanEmployerWa,
                          `Halo ${app.employerName}, saya ${app.applicantName} terkait pekerjaan "${app.jobTitle}" di SIDAKERJA.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                      >
                        <MessageCircle className="h-4 w-4 text-[#16A34A]" />
                        <span>WhatsApp Mitra</span>
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={busyId === app.applicationId}
                      onClick={() => setDeleteActivityTarget(app)}
                      aria-label={`Hapus aktivitas ${app.jobTitle}`}
                      title="Hapus dari daftar aktivitas"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--ink-muted)] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:border-[#7F1D1D] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#FCA5A5] whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Incoming Applicants */}
      {showPelamarTab && effectiveSubTab === 'pelamar' && (
        <div className="space-y-3">
          {closedReceivedCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2.5">
              <p className="text-xs text-[var(--ink-secondary)]">
                Ada <strong className="text-[var(--ink-primary)]">{closedReceivedCount}</strong>{' '}
                riwayat pelamar selesai/ditolak/dibatalkan.
              </p>
              <button
                type="button"
                onClick={() => setClearScopeTarget('pelamar')}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:border-[#7F1D1D] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#FCA5A5] whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan Riwayat</span>
              </button>
            </div>
          )}

          {receivedApplications.length === 0 ? (
            <div className="bi-card p-8 text-center">
              <ClipboardList className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--ink-secondary)]">
                Belum ada pelamar atau pekerja yang terdaftar pada lowongan Anda.
              </p>
            </div>
          ) : (
            receivedApplications.map((app) => {
              const worker =
                workersById[app.workerId] || workersById[app.applicantUid];
              const job = jobsById[app.jobId];
              const needed = Math.max(1, job?.workersNeeded || 1);
              const accepted = job?.acceptedCount || 0;
              const isJobFullOrClosed = job
                ? job.status !== 'Terbuka' || accepted >= needed
                : false;
              const isApplicantWorking = worker?.availabilityStatus === 'SEDANG BEKERJA';
              const cleanApplicantWa = normalizeWhatsapp(app.applicantWhatsapp || '');
              const photoUrl = worker?.profilePhoto || app.applicantPhoto;
              const skillsList =
                worker && worker.skills.length > 0
                  ? worker.skills
                  : app.applicantSkills;
              const currentYear = new Date().getFullYear();
              const approxAge =
                worker?.birthYear && worker.birthYear > 1920
                  ? Math.max(15, currentYear - worker.birthYear)
                  : null;

              return (
                <article
                  key={app.applicationId}
                  className="bi-card bi-enter space-y-4 p-5"
                >
                  {/* Top Row: Applicant Identity + Applied Job + Actions */}
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt={app.applicantName}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] font-display text-base font-bold text-[var(--accent-ink)]">
                          {app.applicantName.slice(0, 1).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="text-xs text-[var(--ink-muted)]">
                          Melamar pada:{' '}
                          <strong className="text-[var(--ink-primary)]">
                            {app.jobTitle}
                          </strong>{' '}
                          ·{' '}
                          <span
                            className={`font-semibold ${
                              app.status === 'Diterima' || app.status === 'Selesai'
                                ? 'text-[#16A34A]'
                                : app.status === 'Ditolak'
                                  ? 'text-[#DC2626]'
                                  : app.status === 'Dibatalkan'
                                    ? 'text-[var(--ink-muted)]'
                                    : 'text-[var(--accent)]'
                            }`}
                          >
                            {app.status}
                          </span>
                          {job && (
                            <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                              {' '}
                              · Kuota {accepted}/{needed}
                            </span>
                          )}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenPublicProfile(worker?.workerId || app.workerId)
                            }
                            className="inline-flex items-center gap-1.5 font-display text-base font-bold text-[var(--ink-primary)] hover:text-[var(--accent)] hover:underline"
                          >
                            <span>{app.applicantName}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>

                          {worker?.verificationStatus === 'Terverifikasi' && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-0.5 text-xs font-semibold text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Terverifikasi</span>
                            </span>
                          )}

                          {worker && (
                            <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                              <ThumbsUp className="h-3 w-3 text-[#16A34A]" />
                              <span className="font-mono tabular-nums">
                                {worker.thumbsUpCount} rekomendasi ·{' '}
                                {worker.completedJobsCount} selesai
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {worker && (
                        <button
                          type="button"
                          onClick={() => onOpenPublicProfile(worker.workerId)}
                          className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                        >
                          <User className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>Lihat Biodata</span>
                        </button>
                      )}

                      {app.status === 'Menunggu' && app.type === 'LAMARAN' && (
                        <>
                          <button
                            type="button"
                            disabled={
                              busyId === app.applicationId ||
                              isJobFullOrClosed ||
                              isApplicantWorking
                            }
                            onClick={async () => {
                              setBusyId(app.applicationId);
                              try {
                                await onAcceptApplicant(app);
                              } catch {
                                // Error toast handled in parent
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="bi-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                              {isJobFullOrClosed
                                ? 'Kuota Penuh'
                                : isApplicantWorking
                                  ? 'Sedang Bekerja'
                                  : 'Terima'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.applicationId}
                            onClick={() => {
                              setRejectTarget(app);
                              setRejectReason('');
                            }}
                            className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                          >
                            <XCircle className="h-4 w-4 text-[#DC2626]" />
                            <span>Tolak</span>
                          </button>
                        </>
                      )}

                      {(app.status === 'Diterima' ||
                        app.status === 'Selesai' ||
                        app.status === 'Ditolak') && (() => {
                        const employerLetterOpened = Boolean(
                          openedLetters[getOpenLetterKey(app)],
                        );
                        return (
                          <button
                            type="button"
                            onClick={() => handleOpenLetter(app, true)}
                            className={
                              employerLetterOpened
                                ? 'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink-muted)] transition hover:bg-[var(--border-hairline)] dark:border-[#3A404D] dark:bg-[#2A2F39] dark:text-[#9CA3AF] dark:hover:bg-[#353B47] whitespace-nowrap'
                                : 'bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs whitespace-nowrap'
                            }
                          >
                            <FileText
                              className={`h-3.5 w-3.5 ${
                                employerLetterOpened
                                  ? 'text-[var(--ink-muted)]'
                                  : 'text-[var(--accent)]'
                              }`}
                            />
                            <span>Surat Terbuka</span>
                          </button>
                        );
                      })()}

                      {app.status === 'Diterima' && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(app)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#1A1A1A] px-3.5 text-xs font-semibold text-white hover:bg-[#333333] dark:bg-[var(--accent)] whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Tandai Selesai</span>
                        </button>
                      )}

                      {cleanApplicantWa && app.status !== 'Dibatalkan' && (
                        <a
                          href={buildWaLink(
                            cleanApplicantWa,
                            `Halo ${app.applicantName}, saya ${app.employerName} terkait pekerjaan "${app.jobTitle}" di SIDAKERJA.`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-xs font-semibold text-white hover:bg-[#15803D] whitespace-nowrap"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>WhatsApp</span>
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={busyId === app.applicationId}
                        onClick={() => setDeleteActivityTarget(app)}
                        aria-label={`Hapus aktivitas pelamar ${app.applicantName}`}
                        title="Hapus dari daftar aktivitas pelamar"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 text-xs font-semibold text-[var(--ink-muted)] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:border-[#7F1D1D] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#FCA5A5] whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>

                  {/* Biodata & Keahlian Pelamar Panel */}
                  <div className="bi-panel grid grid-cols-1 gap-4 p-4 md:grid-cols-12">
                    <div className="space-y-2 md:col-span-7">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        Biodata Pelamar
                      </p>
                      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                        <div className="flex items-start gap-1.5 text-[var(--ink-secondary)]">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          <span>
                            <strong className="text-[var(--ink-primary)]">
                              Domisili:
                            </strong>{' '}
                            {worker
                              ? `Desa ${worker.desa || DEFAULT_DESA}, Kec. ${
                                  worker.kecamatan || DEFAULT_KECAMATAN
                                } · ${worker.dusun} (${worker.rtRw})`
                              : app.applicantDusun}
                            {worker?.fullAddress ? ` — ${worker.fullAddress}` : ''}
                          </span>
                        </div>

                        <div className="flex items-start gap-1.5 text-[var(--ink-secondary)]">
                          <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          <span>
                            <strong className="text-[var(--ink-primary)]">
                              Usia &amp; Status:
                            </strong>{' '}
                            {worker ? (
                              <>
                                {approxAge
                                  ? `±${approxAge} tahun (Lahir ${worker.birthYear})`
                                  : `Lahir ${worker.birthYear || '-'}`}{' '}
                                · {inferOccupationCategory(worker)}
                              </>
                            ) : (
                              'Warga Pencari Kerja'
                            )}
                          </span>
                        </div>

                        {worker && (
                          <div className="flex items-start gap-1.5 text-[var(--ink-secondary)]">
                            <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            <span>
                              <strong className="text-[var(--ink-primary)]">
                                Preferensi Upah:
                              </strong>{' '}
                              {worker.wagePreference} ·{' '}
                              <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                                {formatRupiah(worker.expectedWage)}
                              </span>
                            </span>
                          </div>
                        )}

                        {cleanApplicantWa && (
                          <div className="flex items-start gap-1.5 text-[var(--ink-secondary)]">
                            <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                            <span>
                              <strong className="text-[var(--ink-primary)]">
                                No. WhatsApp:
                              </strong>{' '}
                              <span className="font-mono">
                                +{cleanApplicantWa}
                              </span>
                            </span>
                          </div>
                        )}
                      </div>

                      {worker?.experienceNote && (
                        <p className="border-t border-[var(--border-hairline)] pt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          <strong className="text-[var(--ink-primary)]">
                            Pengalaman Kerja:
                          </strong>{' '}
                          {worker.experienceNote}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3 md:col-span-5 md:border-t-0 md:border-l md:pt-0 md:pl-4">
                      <div className="flex items-center gap-1.5">
                        <Wrench className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          Bidang &amp; Keahlian Pelamar
                        </p>
                      </div>

                      {worker && worker.skillCategories.length > 0 && (
                        <p className="text-xs font-semibold text-[var(--accent)]">
                          {worker.skillCategories.join(' · ')}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {skillsList.length > 0 ? (
                          skillsList.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[var(--ink-muted)]">
                            Belum mencantumkan rincian keahlian khusus.
                          </span>
                        )}
                      </div>

                      {worker?.isAssistedSenior && worker.companionLabel && (
                        <p className="text-xs text-[var(--ink-muted)]">
                          Pendamping Desa: {worker.companionLabel}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Mitra Job Management (Extend / Reopen / Close) */}
      {showLowonganTab && effectiveSubTab === 'lowongan' && (
        <div className="space-y-3">
          {myJobs.length === 0 ? (
            <div className="bi-card p-8 text-center">
              <Briefcase className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--ink-secondary)]">
                Anda belum mempublikasikan lowongan pekerjaan.
              </p>
            </div>
          ) : (
            myJobs.map((job) => {
              const applicantCount = applicantCountsByJob[job.jobId] || 0;
              const avail = getJobApplicationAvailability(job, applicantCount, nowMs);
              return (
                <article
                  key={job.jobId}
                  className="bi-card bi-enter flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          avail.isOpen ? 'text-[#16A34A]' : 'text-[#D97706]'
                        }`}
                      >
                        {avail.closedLabel}
                      </span>
                      <span className="text-[var(--border-strong)]">·</span>
                      <span className="text-[var(--ink-muted)]">
                        {job.category} · {job.workType}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-[var(--ink-primary)]">
                      {job.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-secondary)] tabular-nums">
                      <span>
                        Kuota diterima:{' '}
                        <strong className="font-mono text-[var(--ink-primary)]">
                          {job.acceptedCount || 0}/{Math.max(1, job.workersNeeded || 1)}
                        </strong>
                      </span>
                      <span>
                        Pelamar aktif:{' '}
                        <strong className="font-mono text-[var(--ink-primary)]">
                          {applicantCount}
                          {avail.maxApplicants > 0 ? `/${avail.maxApplicants}` : ''}
                        </strong>
                      </span>
                      {job.applyDeadlineIso ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>
                            Batas: {formatDeadlineLabelId(job.applyDeadlineIso)}
                          </span>
                        </span>
                      ) : (
                        <span>Tanpa batas waktu</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onOpenJobDetail && (
                      <button
                        type="button"
                        onClick={() => onOpenJobDetail(job)}
                        className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Detail</span>
                      </button>
                    )}

                    {onExtendJob && job.status !== 'Selesai' && (
                      <button
                        type="button"
                        onClick={() => onExtendJob(job)}
                        className="bi-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>
                          {avail.isClosed ? 'Buka Lagi / Perpanjang' : 'Atur Batas / Perpanjang'}
                        </span>
                      </button>
                    )}

                    {onCloseJob && avail.isOpen && (
                      <button
                        type="button"
                        disabled={busyId === job.jobId}
                        onClick={async () => {
                          setBusyId(job.jobId);
                          try {
                            await onCloseJob(job.jobId);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                      >
                        <Lock className="h-3.5 w-3.5 text-[#D97706]" />
                        <span>Tutup</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* WhatsApp & System Notifications */}
      {effectiveSubTab === 'notifikasi' && (
        <div className="space-y-2.5">
          {notifications.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-2.5">
              <p className="text-xs text-[var(--ink-secondary)]">
                Total <strong className="text-[var(--ink-primary)]">{notifications.length}</strong>{' '}
                notifikasi aktivitas.
              </p>
              <button
                type="button"
                onClick={() => setConfirmClearNotifs(true)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:border-[#7F1D1D] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#FCA5A5] whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Semua</span>
              </button>
            </div>
          )}

          {notifications.length === 0 ? (
            <div className="bi-card p-8 text-center">
              <Bell className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
              <p className="mt-3 text-sm font-medium text-[var(--ink-secondary)]">
                Belum ada notifikasi WhatsApp atau pembaruan status kerja.
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.notifId}
                onClick={() => {
                  if (!notif.read) onMarkNotifRead(notif.notifId);
                }}
                className={`rounded-lg border p-4 transition ${
                  notif.read
                    ? 'border-[var(--border-hairline)] bg-[var(--surface-card)]'
                    : 'border-[var(--accent)]/40 bg-[var(--accent-soft)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <h4 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                        {notif.title}
                      </h4>
                      <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                        {notif.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!notif.read && (
                      <span className="text-xs font-semibold text-[var(--accent)]">
                        Baru
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNotification(notif.notifId);
                      }}
                      aria-label={`Hapus notifikasi ${notif.title}`}
                      title="Hapus notifikasi"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink-muted)] transition hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:bg-[#450A0A]/40 dark:hover:text-[#FCA5A5]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {notif.waLink && notif.waLink !== '#' && (
                  <div className="mt-3 pl-6">
                    <a
                      href={notif.waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 text-xs font-semibold text-white hover:bg-[#15803D]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Buka Pesan WhatsApp</span>
                    </a>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Completion & Neighbor Recommendation Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-[300] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-lg sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  Selesaikan Pekerjaan
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Status {reviewTarget.applicantName} akan kembali menjadi Pencari Kerja
                  (Siap Kerja).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label="Tutup modal selesai"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCompleteSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Rekomendasi Tetangga
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setThumbsUp(true)}
                    className={`min-h-[44px] rounded-lg border text-xs font-semibold transition ${
                      thumbsUp
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    Direkomendasikan
                  </button>
                  <button
                    type="button"
                    onClick={() => setThumbsUp(false)}
                    className={`min-h-[44px] rounded-lg border text-xs font-semibold transition ${
                      !thumbsUp
                        ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white dark:border-[var(--accent)] dark:bg-[var(--accent)]'
                        : 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    Selesai Saja
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Catatan Ulasan Singkat (Opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={200}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Contoh: Kerja rapi, tepat waktu, dan amanah."
                  className="bi-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={busyId === reviewTarget.applicationId}
                className="bi-btn-primary w-full min-h-[46px] px-4 text-sm disabled:opacity-60"
              >
                {busyId === reviewTarget.applicationId
                  ? 'Menyimpan...'
                  : 'Konfirmasi Pekerjaan Selesai'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Application Confirmation Modal */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-[320] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi Pembatalan Lamaran"
        >
          <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-lg sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  Batalkan Lamaran Kerja?
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Pembatalan hanya dapat dilakukan kurang dari 24 jam sejak melamar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                aria-label="Tutup modal batal lamaran"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="bi-panel p-3.5 text-xs">
                <p className="font-bold text-[var(--ink-primary)]">
                  {cancelTarget.jobTitle}
                </p>
                <p className="mt-1 text-[var(--ink-secondary)]">
                  Mitra: {cancelTarget.employerName}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                Setelah dibatalkan, lamaran ini tidak lagi diproses oleh mitra dan Anda
                tetap dapat melamar pekerjaan lain yang tersedia.
              </p>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={busyId === cancelTarget.applicationId}
                  onClick={() => setCancelTarget(null)}
                  className="bi-btn-secondary inline-flex min-h-[42px] items-center justify-center px-4 text-xs whitespace-nowrap"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={busyId === cancelTarget.applicationId}
                  onClick={handleConfirmCancel}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-xs font-semibold text-white transition hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap"
                >
                  <XCircle className="h-4 w-4" />
                  <span>
                    {busyId === cancelTarget.applicationId
                      ? 'Membatalkan...'
                      : 'Ya, Batalkan Lamaran'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Applicant Confirmation + Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[320] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi Penolakan Pelamar"
        >
          <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-lg sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  Tolak Lamaran Pelamar
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {rejectTarget.applicantName} · {rejectTarget.jobTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                aria-label="Tutup modal tolak pelamar"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Catatan / Alasan Penolakan (Ditampilkan di Surat Terbuka)
                </label>
                <textarea
                  rows={3}
                  maxLength={240}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Contoh: Kebutuhan posisi sudah terpenuhi atau jadwal kerja belum sesuai."
                  className="bi-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={busyId === rejectTarget.applicationId}
                  onClick={() => setRejectTarget(null)}
                  className="bi-btn-secondary inline-flex min-h-[42px] items-center justify-center px-4 text-xs whitespace-nowrap"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyId === rejectTarget.applicationId}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-xs font-semibold text-white transition hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap"
                >
                  <XCircle className="h-4 w-4" />
                  <span>
                    {busyId === rejectTarget.applicationId
                      ? 'Menyimpan...'
                      : 'Konfirmasi Tolak Lamaran'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Single Activity Modal */}
      {deleteActivityTarget && (
        <div
          className="fixed inset-0 z-[330] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Hapus Aktivitas"
        >
          <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-lg sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                  Hapus Aktivitas Ini?
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {deleteActivityTarget.jobTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteActivityTarget(null)}
                aria-label="Tutup modal hapus aktivitas"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                Aktivitas ini akan dihapus dari daftar aktivitas Anda.
                {deleteActivityTarget.status === 'Menunggu' &&
                  ' Jika ingin membatalkan lamaran aktif secara resmi, gunakan tombol Batalkan Lamaran.'}
              </p>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={busyId === deleteActivityTarget.applicationId}
                  onClick={() => setDeleteActivityTarget(null)}
                  className="bi-btn-secondary inline-flex min-h-[42px] items-center justify-center px-4 text-xs whitespace-nowrap"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={busyId === deleteActivityTarget.applicationId}
                  onClick={async () => {
                    setBusyId(deleteActivityTarget.applicationId);
                    try {
                      await onDeleteActivity(deleteActivityTarget);
                      setDeleteActivityTarget(null);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-xs font-semibold text-white transition hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {busyId === deleteActivityTarget.applicationId
                      ? 'Menghapus...'
                      : 'Ya, Hapus'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clear Closed Activities History Modal */}
      {clearScopeTarget && (
        <div
          className="fixed inset-0 z-[330] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Bersihkan Riwayat Aktivitas"
        >
          <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-lg sm:p-6">
            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Bersihkan Riwayat Aktivitas?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Semua aktivitas yang sudah selesai, ditolak, atau dibatalkan pada tab{' '}
              <strong>{clearScopeTarget === 'lamaran' ? 'Lamaran' : 'Pelamar'}</strong>{' '}
              akan dihapus dari daftar Anda. Aktivitas yang masih menunggu atau berjalan
              tetap dipertahankan.
            </p>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={clearingBusy}
                onClick={() => setClearScopeTarget(null)}
                className="bi-btn-secondary inline-flex min-h-[42px] items-center justify-center px-4 text-xs whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={clearingBusy}
                onClick={async () => {
                  setClearingBusy(true);
                  try {
                    await onDeleteClosedActivities(clearScopeTarget);
                    setClearScopeTarget(null);
                  } finally {
                    setClearingBusy(false);
                  }
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-xs font-semibold text-white transition hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{clearingBusy ? 'Membersihkan...' : 'Ya, Bersihkan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Notifications Modal */}
      {confirmClearNotifs && (
        <div
          className="fixed inset-0 z-[330] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Hapus Semua Notifikasi"
        >
          <div className="bi-card w-full max-w-md rounded-b-none p-5 shadow-xl sm:rounded-lg sm:p-6">
            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Hapus Semua Notifikasi?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Seluruh notifikasi di tab ini akan dihapus secara permanen dari akun Anda.
            </p>
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={clearingBusy}
                onClick={() => setConfirmClearNotifs(false)}
                className="bi-btn-secondary inline-flex min-h-[42px] items-center justify-center px-4 text-xs whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={clearingBusy}
                onClick={async () => {
                  setClearingBusy(true);
                  try {
                    await onClearNotifications();
                    setConfirmClearNotifs(false);
                  } finally {
                    setClearingBusy(false);
                  }
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-4 text-xs font-semibold text-white transition hover:bg-[#B91C1C] disabled:opacity-60 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{clearingBusy ? 'Menghapus...' : 'Ya, Hapus Semua'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Open Letter Modal (Accepted / Rejected) */}
      <OpenLetterModal
        application={letterTarget?.app || null}
        job={letterTarget ? jobsById[letterTarget.app.jobId] || null : null}
        employer={
          letterTarget ? workersById[letterTarget.app.employerUid] || null : null
        }
        applicant={
          letterTarget
            ? workersById[letterTarget.app.workerId] ||
              workersById[letterTarget.app.applicantUid] ||
              null
            : null
        }
        viewerIsEmployer={letterTarget?.viewerIsEmployer}
        onClose={() => setLetterTarget(null)}
      />
    </div>
  );
};

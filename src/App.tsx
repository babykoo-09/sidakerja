import React, {useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  Briefcase,
  ClipboardList,
  LogOut,
  Menu,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  User,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {ErrorBoundary} from './components/ErrorBoundary';
import {AuthGateView} from './components/AuthGateView';
import {BerandaView} from './components/BerandaView';
import {CariTenagaView} from './components/CariTenagaView';
import {AktivitasView} from './components/AktivitasView';
import {ProfilView} from './components/ProfilView';
import {AdminPanelView} from './components/AdminPanelView';
import {SuperadminPanelView} from './components/SuperadminPanelView';
import {DokumentasiView} from './components/DokumentasiView';
import {PostJobSheet} from './components/PostJobSheet';
import {PublicProfileModal} from './components/PublicProfileModal';
import {JobDetailModal} from './components/JobDetailModal';
import {ApplyConfirmModal} from './components/ApplyConfirmModal';
import {ExtendJobModal} from './components/ExtendJobModal';
import {SidakerjaLogo} from './components/SidakerjaLogo';
import {SplashLoadingScreen} from './components/SplashLoadingScreen';
import {PWAInstallButton} from './components/PWAInstallButton';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {useTheme} from './hooks/useTheme';
import {normalizeRegionName} from './lib/superadminStats';
import {
  DEMO_ACCOUNTS,
  demoAcceptApplication,
  demoApplyOneClick,
  demoAuthenticate,
  demoCancelApplication,
  demoClearNotifications,
  demoCompleteJob,
  demoCreateAdminToken,
  demoCreateJob,
  demoDeleteActivity,
  demoDeleteClosedActivities,
  demoDeleteNotification,
  demoRegisterAccount,
  demoRegisterAdminAccount,
  demoRejectApplication,
  demoSaveProfile,
  demoSendDirectOffer,
  demoSwitchAccountIntent,
  demoSyncExpiredJobs,
  demoToggleAdminTokenStatus,
  demoToggleAvailability,
  demoUpdateAdminToken,
  demoUpdateJobAvailability,
  demoUpdateSuperadminCredentials,
  demoUpdateSuperadminPhone,
  demoVerifyCitizen,
  loadDemoDatabase,
  REALTIME_SYNC_CHANNEL,
  resetDemoDatabase,
  saveDemoDatabase,
  STORAGE_KEY,
  type DemoDatabaseState,
  type DemoRoleKey,
  type RegisterAccountInput,
  type RegisterAdminInput,
  type UpdateAdminTokenInput,
  type UpdateJobAvailabilityInput,
  type UpdateSuperadminCredentialsInput,
} from './services/demoStore';
import {
  buildApplicantCountsByJob,
  DEFAULT_DESA,
  DEFAULT_DESA_ID,
  DEFAULT_KECAMATAN,
  DEFAULT_KECAMATAN_ID,
  DEFAULT_SUPERADMIN_WHATSAPP,
  getJobApplicationAvailability,
  getProfileHeadline,
  type AccountIntent,
  type AdminTokenStatus,
  type AdminVillageScope,
  type AppTab,
  type AvailabilityStatus,
  type CreateJobInput,
  type JobApplication,
  type JobListing,
  type SaveWorkerInput,
  type VerificationStatus,
  type WorkerProfile,
} from './types/gawe';

const SESSION_STORAGE_KEY = 'sidakerja_session_uid_v2';

function readStoredSessionUid(): string {
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function writeStoredSessionUid(uid: string): void {
  try {
    if (uid) {
      localStorage.setItem(SESSION_STORAGE_KEY, uid);
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

function SidakerjaShell() {
  const isOnline = useOnlineStatus();
  const {theme, toggleTheme} = useTheme();
  const [dbState, setDbState] = useState<DemoDatabaseState>(() => loadDemoDatabase());
  const [activeUid, setActiveUid] = useState<string>(() => readStoredSessionUid());
  const [activeTab, setActiveTab] = useState<AppTab>('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [postJobOpen, setPostJobOpen] = useState(false);
  const [publicProfileTarget, setPublicProfileTarget] = useState<WorkerProfile | null>(null);
  const [jobDetailTarget, setJobDetailTarget] = useState<JobListing | null>(null);
  const [applyConfirmJob, setApplyConfirmJob] = useState<JobListing | null>(null);
  const [submittingConfirmApply, setSubmittingConfirmApply] = useState(false);
  const [extendJobTarget, setExtendJobTarget] = useState<JobListing | null>(null);
  const [submittingExtendJob, setSubmittingExtendJob] = useState(false);
  const [loginFocusNonce, setLoginFocusNonce] = useState(0);
  const [appliedWaMap, setAppliedWaMap] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const runSync = () => {
      setDbState((prev) => demoSyncExpiredJobs(prev) || prev);
    };
    runSync();
    const intervalId = window.setInterval(runSync, 15_000);
    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setDbState(loadDemoDatabase());
      }
    };
    window.addEventListener('storage', handleStorageSync);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(REALTIME_SYNC_CHANNEL);
        channel.onmessage = () => {
          setDbState(loadDemoDatabase());
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', handleStorageSync);
      if (channel) {
        channel.close();
      }
    };
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedWorkerId = params.get('profil');
      if (sharedWorkerId) {
        const match = dbState.workers.find(
          (w) => w.workerId === sharedWorkerId || w.uid === sharedWorkerId,
        );
        if (match) {
          setPublicProfileTarget(match);
        }
      }
      const sharedJobId = params.get('lowongan');
      if (sharedJobId) {
        const jobMatch = dbState.jobs.find((j) => j.jobId === sharedJobId);
        if (jobMatch) {
          setJobDetailTarget(jobMatch);
        }
      }
    } catch {
      // ignore invalid URL search params
    }
    // Run once on initial mount to resolve shared ?profil= or ?lowongan= link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closePublicProfileModal = () => {
    setPublicProfileTarget(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('profil')) {
        url.searchParams.delete('profil');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  };

  const closeJobDetailModal = () => {
    setJobDetailTarget(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('lowongan')) {
        url.searchParams.delete('lowongan');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3600);
  };

  const activeAccount = useMemo(
    () => dbState.accounts.find((a) => a.uid === activeUid) || null,
    [dbState.accounts, activeUid],
  );

  const superadminAccount = useMemo(
    () => dbState.accounts.find((a) => a.isSuperadmin) || null,
    [dbState.accounts],
  );

  const superadminWhatsapp = superadminAccount?.phone || DEFAULT_SUPERADMIN_WHATSAPP;
  const superadminUsername = superadminAccount?.username || 'superadmin';

  const isSuperadmin = Boolean(activeAccount?.isSuperadmin);
  const isAdmin = Boolean(activeAccount?.isAdmin && !isSuperadmin);

  const lockedAdminScope: AdminVillageScope | null = useMemo(() => {
    if (!isAdmin || !activeAccount) return null;
    return {
      kecamatanId: activeAccount.adminKecamatanId || DEFAULT_KECAMATAN_ID,
      kecamatan: activeAccount.adminKecamatan || DEFAULT_KECAMATAN,
      desaId: activeAccount.adminDesaId || DEFAULT_DESA_ID,
      desa: activeAccount.adminDesa || DEFAULT_DESA,
    };
  }, [isAdmin, activeAccount]);

  // Derived worker profile for current non-admin user
  const myWorker = useMemo(() => {
    if (!activeAccount || isAdmin || isSuperadmin) return null;
    return (
      dbState.workers.find((w) => w.uid === activeAccount.uid) ||
      dbState.workers.find((w) => w.workerId === activeAccount.uid) ||
      null
    );
  }, [dbState.workers, activeAccount, isAdmin, isSuperadmin]);

  const isMitra = myWorker?.accountIntent === 'pencari_tenaga';

  useEffect(() => {
    if (!activeAccount) return;
    if (isSuperadmin) {
      setActiveTab('superadmin');
    } else if (isAdmin) {
      setActiveTab('admin');
    } else if (
      activeTab === 'admin' ||
      activeTab === 'superadmin' ||
      (!isMitra && activeTab === 'tenaga')
    ) {
      setActiveTab('beranda');
    }
    if (!isMitra && postJobOpen) {
      setPostJobOpen(false);
    }
  }, [activeAccount, isAdmin, isSuperadmin, isMitra, activeTab, postJobOpen]);

  const mySecret = useMemo(() => {
    if (!myWorker) return null;
    return dbState.secrets[myWorker.workerId] || null;
  }, [dbState.secrets, myWorker]);

  const workersById = useMemo(() => {
    const map: Record<string, WorkerProfile> = {};
    for (const w of dbState.workers) {
      map[w.workerId] = w;
      map[w.uid] = w;
    }
    return map;
  }, [dbState.workers]);

  const jobsById = useMemo(() => {
    const map: Record<string, JobListing> = {};
    for (const j of dbState.jobs) {
      map[j.jobId] = j;
    }
    return map;
  }, [dbState.jobs]);

  const readyVerifiedWorkers = useMemo(
    () =>
      dbState.workers.filter(
        (w) =>
          w.accountIntent !== 'pencari_tenaga' &&
          w.availabilityStatus === 'SIAP KERJA' &&
          w.verificationStatus === 'Terverifikasi',
      ),
    [dbState.workers],
  );

  const mitraCount = useMemo(
    () => dbState.workers.filter((w) => w.accountIntent === 'pencari_tenaga').length,
    [dbState.workers],
  );

  const applicantCountsByJob = useMemo(
    () => buildApplicantCountsByJob(dbState.applications),
    [dbState.applications],
  );

  const myJobs = useMemo(() => {
    if (!activeAccount) return [];
    return dbState.jobs.filter((j) => j.employerUid === activeAccount.uid);
  }, [dbState.jobs, activeAccount]);

  const mySentApplications = useMemo(() => {
    if (!activeAccount) return [];
    return dbState.applications.filter((a) => a.applicantUid === activeAccount.uid);
  }, [dbState.applications, activeAccount]);

  const visibleSentApplications = useMemo(() => {
    if (!activeAccount) return [];
    return mySentApplications.filter(
      (a) => !(a.hiddenForUids || []).includes(activeAccount.uid),
    );
  }, [mySentApplications, activeAccount]);

  const myReceivedApplications = useMemo(() => {
    if (!activeAccount) return [];
    return dbState.applications.filter(
      (a) =>
        a.employerUid === activeAccount.uid &&
        !(a.hiddenForUids || []).includes(activeAccount.uid),
    );
  }, [dbState.applications, activeAccount]);

  const myNotifications = useMemo(() => {
    if (!activeAccount) return [];
    return dbState.notifications.filter((n) => n.recipientUid === activeAccount.uid);
  }, [dbState.notifications, activeAccount]);

  const unreadNotifCount = useMemo(
    () => myNotifications.filter((n) => !n.read).length,
    [myNotifications],
  );

  // Scoped data strictly isolated to the logged-in Admin Desa's village
  const scopedAdminWorkers = useMemo(() => {
    if (!lockedAdminScope) return [];
    const targetKec = normalizeRegionName(lockedAdminScope.kecamatan);
    const targetDesa = normalizeRegionName(lockedAdminScope.desa);
    return dbState.workers.filter(
      (w) =>
        normalizeRegionName(w.kecamatan || DEFAULT_KECAMATAN) === targetKec &&
        normalizeRegionName(w.desa || DEFAULT_DESA) === targetDesa,
    );
  }, [dbState.workers, lockedAdminScope]);

  const scopedAdminSecrets = useMemo(() => {
    if (!lockedAdminScope) return {};
    const ids = new Set(scopedAdminWorkers.map((w) => w.workerId));
    const result: DemoDatabaseState['secrets'] = {};
    for (const [id, sec] of Object.entries(dbState.secrets)) {
      if (ids.has(id)) {
        result[id] = sec;
      }
    }
    return result;
  }, [dbState.secrets, scopedAdminWorkers, lockedAdminScope]);

  const scopedAdminJobs = useMemo(() => {
    if (!lockedAdminScope) return [];
    const targetKec = normalizeRegionName(lockedAdminScope.kecamatan);
    const targetDesa = normalizeRegionName(lockedAdminScope.desa);
    return dbState.jobs.filter(
      (j) =>
        normalizeRegionName(j.kecamatan || DEFAULT_KECAMATAN) === targetKec &&
        normalizeRegionName(j.desa || DEFAULT_DESA) === targetDesa,
    );
  }, [dbState.jobs, lockedAdminScope]);

  // Auth Handlers
  const handleLogin = (
    identifier: string,
    password: string,
    options?: {requireSuperadmin?: boolean},
  ) => {
    const acc = demoAuthenticate(dbState, identifier, password);
    if (!acc) {
      throw new Error('Username / nomor WhatsApp atau kata sandi tidak sesuai.');
    }
    if (options?.requireSuperadmin && !acc.isSuperadmin) {
      throw new Error('Akun tersebut tidak memiliki hak akses Superadmin Kabupaten.');
    }
    writeStoredSessionUid(acc.uid);
    setActiveUid(acc.uid);
    setActiveTab(acc.isSuperadmin ? 'superadmin' : acc.isAdmin ? 'admin' : 'beranda');
    showToast(`Selamat datang, ${acc.displayName}.`);
  };

  const handleRegister = (input: RegisterAccountInput) => {
    const {nextState, account} = demoRegisterAccount(dbState, input);
    setDbState(nextState);
    writeStoredSessionUid(account.uid);
    setActiveUid(account.uid);
    setActiveTab('beranda');
    showToast(
      `Akun ${account.displayName} berhasil terdaftar di ${input.desa}, Kec. ${input.kecamatan}.`,
    );
  };

  const handleRegisterAdmin = (input: RegisterAdminInput) => {
    const {nextState, account} = demoRegisterAdminAccount(dbState, input);
    setDbState(nextState);
    writeStoredSessionUid(account.uid);
    setActiveUid(account.uid);
    setActiveTab('admin');
    showToast(
      `Admin Desa ${account.adminDesa} (${account.displayName}) berhasil diaktifkan.`,
    );
  };

  const handleQuickDemo = (role: DemoRoleKey) => {
    const preset = DEMO_ACCOUNTS.find((a) => a.key === role);
    if (!preset) return;
    const acc =
      dbState.accounts.find((a) => a.uid === preset.uid) ||
      demoAuthenticate(dbState, preset.username, preset.password);
    if (!acc) {
      const fresh = resetDemoDatabase();
      setDbState(fresh);
      writeStoredSessionUid(preset.uid);
      setActiveUid(preset.uid);
      setActiveTab(
        preset.isSuperadmin ? 'superadmin' : preset.isAdmin ? 'admin' : 'beranda',
      );
      showToast(`Masuk mode demo: ${preset.label}.`);
      return;
    }
    writeStoredSessionUid(acc.uid);
    setActiveUid(acc.uid);
    setActiveTab(acc.isSuperadmin ? 'superadmin' : acc.isAdmin ? 'admin' : 'beranda');
    showToast(`Masuk sebagai ${acc.displayName}.`);
  };

  const handleSignOut = async () => {
    writeStoredSessionUid('');
    setActiveUid('');
    setPublicProfileTarget(null);
    setPostJobOpen(false);
    setActiveTab('beranda');
  };

  const handleResetDemoData = async () => {
    setSeeding(true);
    try {
      const fresh = resetDemoDatabase();
      setDbState(fresh);
      if (activeUid && !fresh.accounts.some((a) => a.uid === activeUid)) {
        writeStoredSessionUid('');
        setActiveUid('');
        setActiveTab('beranda');
      }
      showToast('Data awal SIDAKERJA Kabupaten Banjarnegara berhasil dimuat ulang.');
    } finally {
      setSeeding(false);
    }
  };

  // Worker & Job Actions
  const handleApplyOneClick = async (job: JobListing) => {
    if (!activeAccount || !myWorker) return;
    if (myWorker.accountIntent === 'pencari_tenaga') {
      showToast('Akun Mitra Usaha tidak dapat melamar lowongan kerja.');
      return;
    }
    if (myWorker.availabilityStatus === 'SEDANG BEKERJA') {
      showToast('Status Anda sedang bekerja. Selesaikan pekerjaan aktif terlebih dahulu.');
      return;
    }
    setApplyConfirmJob(job);
  };

  const handleConfirmApply = async () => {
    if (!activeAccount || !myWorker || !applyConfirmJob) return;
    const job = applyConfirmJob;
    const myWa = mySecret?.whatsappNumber || activeAccount.phone || '';
    setSubmittingConfirmApply(true);
    try {
      const {nextState, employerWhatsapp} = demoApplyOneClick(
        dbState,
        activeAccount.uid,
        job,
        myWorker,
        myWa,
      );
      setDbState(nextState);
      if (employerWhatsapp) {
        setAppliedWaMap((prev) => ({...prev, [job.jobId]: employerWhatsapp}));
      }
      setApplyConfirmJob(null);
      showToast(`Lamaran untuk "${job.title}" berhasil dikirim.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim lamaran.');
    } finally {
      setSubmittingConfirmApply(false);
    }
  };

  const handleCancelApplication = async (app: JobApplication) => {
    if (!activeAccount) return;
    try {
      const nextState = demoCancelApplication(dbState, activeAccount.uid, app);
      setDbState(nextState);
      showToast(`Lamaran untuk "${app.jobTitle}" berhasil dibatalkan.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membatalkan lamaran.');
    }
  };

  const handleCreateJob = async (input: CreateJobInput) => {
    if (!activeAccount) return;
    if (myWorker && myWorker.accountIntent !== 'pencari_tenaga') {
      throw new Error('Fitur Pasang Lowongan hanya tersedia untuk akun Mitra Usaha.');
    }
    const nextState = demoCreateJob(dbState, activeAccount.uid, input);
    setDbState(nextState);
    showToast(`Lowongan "${input.title}" berhasil dipublikasikan.`);
  };

  const handleSendDirectOffer = async (worker: WorkerProfile, job: JobListing) => {
    if (!activeAccount) return;
    const myWa = mySecret?.whatsappNumber || activeAccount.phone || '';
    try {
      const nextState = demoSendDirectOffer(
        dbState,
        activeAccount.uid,
        worker,
        job,
        myWa,
      );
      setDbState(nextState);
      showToast(`Penawaran pekerjaan dikirim ke ${worker.fullName}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim penawaran.');
    }
  };

  const handleAcceptApplicant = async (app: JobApplication) => {
    if (!activeAccount) return;
    const myWa = mySecret?.whatsappNumber || activeAccount.phone || '';
    try {
      const nextState = demoAcceptApplication(dbState, activeAccount.uid, app, myWa);
      setDbState(nextState);
      showToast(`${app.applicantName} diterima untuk "${app.jobTitle}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menerima pelamar.');
    }
  };

  const handleRejectApplicant = async (app: JobApplication, reason?: string) => {
    if (!activeAccount) return;
    try {
      const nextState = demoRejectApplication(
        dbState,
        activeAccount.uid,
        app,
        reason,
      );
      setDbState(nextState);
      showToast(
        `Lamaran ${app.applicantName} ditolak dan Surat Terbuka telah diterbitkan.`,
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menolak pelamar.');
    }
  };

  const handleAcceptDirectOffer = async (app: JobApplication) => {
    if (!activeAccount) return;
    try {
      const nextState = demoAcceptApplication(
        dbState,
        app.employerUid,
        app,
        app.employerWhatsapp,
      );
      setDbState(nextState);
      showToast(`Tawaran kerja "${app.jobTitle}" diterima.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menerima tawaran.');
    }
  };

  const handleCompleteJob = async (
    app: JobApplication,
    thumbsUp: boolean,
    note: string,
  ) => {
    if (!activeAccount) return;
    const nextState = demoCompleteJob(
      dbState,
      activeAccount.uid,
      app,
      thumbsUp,
      note,
    );
    setDbState(nextState);
    showToast(`Pekerjaan "${app.jobTitle}" ditandai selesai.`);
  };

  const handleMarkNotifRead = async (notifId: string) => {
    const notifications = dbState.notifications.map((n) =>
      n.notifId === notifId ? {...n, read: true} : n,
    );
    const nextState = {...dbState, notifications};
    saveDemoDatabase(nextState);
    setDbState(nextState);
  };

  const handleDeleteNotification = async (notifId: string) => {
    if (!activeAccount) return;
    const nextState = demoDeleteNotification(dbState, activeAccount.uid, notifId);
    setDbState(nextState);
    showToast('Notifikasi dihapus.');
  };

  const handleClearNotifications = async () => {
    if (!activeAccount) return;
    const nextState = demoClearNotifications(dbState, activeAccount.uid);
    setDbState(nextState);
    showToast('Semua notifikasi telah dihapus.');
  };

  const handleDeleteActivity = async (app: JobApplication) => {
    if (!activeAccount) return;
    const nextState = demoDeleteActivity(
      dbState,
      activeAccount.uid,
      app.applicationId,
    );
    setDbState(nextState);
    showToast('Aktivitas dihapus dari daftar Anda.');
  };

  const handleDeleteClosedActivities = async (scope: 'lamaran' | 'pelamar') => {
    if (!activeAccount) return;
    const nextState = demoDeleteClosedActivities(dbState, activeAccount.uid, scope);
    setDbState(nextState);
    showToast('Riwayat aktivitas yang sudah selesai telah dibersihkan.');
  };

  const handleExtendOrReopenJob = async (
    jobId: string,
    input: UpdateJobAvailabilityInput,
  ) => {
    if (!activeAccount) return;
    setSubmittingExtendJob(true);
    try {
      const nextState = demoUpdateJobAvailability(
        dbState,
        activeAccount.uid,
        jobId,
        input,
      );
      setDbState(nextState);
      showToast(
        input.action === 'close'
          ? 'Lowongan berhasil ditutup.'
          : 'Batas waktu & status lowongan berhasil diperpanjang/dibuka kembali.',
      );
    } finally {
      setSubmittingExtendJob(false);
    }
  };

  const handleCloseJob = async (jobId: string) => {
    if (!activeAccount) return;
    try {
      await handleExtendOrReopenJob(jobId, {action: 'close'});
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menutup lowongan.');
    }
  };

  const handleSwitchIntent = (nextIntent: AccountIntent) => {
    if (!myWorker) return;
    const nextState = demoSwitchAccountIntent(dbState, myWorker.workerId, nextIntent);
    setDbState(nextState);
    showToast(
      nextIntent === 'pencari_tenaga'
        ? 'Peran diubah ke Mitra Usaha.'
        : 'Peran diubah ke Pencari Kerja.',
    );
  };

  const handleToggleAvailability = async (nextStatus: AvailabilityStatus) => {
    if (!myWorker) return;
    const nextState = demoToggleAvailability(dbState, myWorker.workerId, nextStatus);
    setDbState(nextState);
    showToast(`Status kerja diperbarui menjadi ${nextStatus}.`);
  };

  const handleSaveProfile = async (input: SaveWorkerInput) => {
    if (!activeAccount) return;
    const nextState = demoSaveProfile(dbState, activeAccount.uid, input);
    setDbState(nextState);
    showToast('Perubahan profil berhasil disimpan.');
  };

  // Admin & Superadmin Handlers (enforcing strict village lock for Admin Desa)
  const handleVerifyCitizen = async (
    worker: WorkerProfile,
    status: VerificationStatus,
  ) => {
    if (!activeAccount) return;
    if (isAdmin && lockedAdminScope) {
      const sameKec =
        normalizeRegionName(worker.kecamatan || DEFAULT_KECAMATAN) ===
        normalizeRegionName(lockedAdminScope.kecamatan);
      const sameDesa =
        normalizeRegionName(worker.desa || DEFAULT_DESA) ===
        normalizeRegionName(lockedAdminScope.desa);
      if (!sameKec || !sameDesa) {
        showToast(
          `Akses ditolak: Admin Desa ${lockedAdminScope.desa} hanya dapat memverifikasi warga desanya sendiri.`,
        );
        return;
      }
    }
    const nextState = demoVerifyCitizen(dbState, activeAccount.uid, worker, status);
    setDbState(nextState);
    showToast(`Verifikasi ${worker.fullName} diperbarui: ${status}.`);
  };

  const handleSaveAssistedSenior = async (input: SaveWorkerInput) => {
    if (!activeAccount) return;
    const enforcedInput: SaveWorkerInput =
      isAdmin && lockedAdminScope
        ? {
            ...input,
            kecamatan: lockedAdminScope.kecamatan,
            desa: lockedAdminScope.desa,
          }
        : input;
    const nextState = demoSaveProfile(dbState, activeAccount.uid, enforcedInput);
    setDbState(nextState);
    showToast(
      `Warga senior ${enforcedInput.fullName} berhasil didaftarkan & diverifikasi.`,
    );
  };

  const handleCreateAdminToken = (
    kecamatanName: string,
    desaName: string,
    customCode?: string,
    note?: string,
  ) => {
    const {nextState, token} = demoCreateAdminToken(
      dbState,
      activeAccount?.uid || 'sidakerja_superadmin',
      kecamatanName,
      desaName,
      customCode,
      note,
    );
    setDbState(nextState);
    showToast(`Token ${token.code} untuk ${token.desa} berhasil diterbitkan.`);
    return token;
  };

  const handleUpdateAdminToken = (
    tokenId: string,
    updates: UpdateAdminTokenInput,
  ) => {
    const {nextState, token} = demoUpdateAdminToken(dbState, tokenId, updates);
    setDbState(nextState);
    showToast(`Token ${token.desa} diperbarui (${token.code}).`);
    return token;
  };

  const handleToggleTokenStatus = (tokenId: string, nextStatus: AdminTokenStatus) => {
    const nextState = demoToggleAdminTokenStatus(dbState, tokenId, nextStatus);
    setDbState(nextState);
    showToast(`Status token diubah menjadi ${nextStatus}.`);
  };

  const handleUpdateSuperadminWhatsapp = (phone: string) => {
    const nextState = demoUpdateSuperadminPhone(dbState, phone);
    setDbState(nextState);
    showToast('Nomor WhatsApp Superadmin berhasil diperbarui.');
  };

  const handleUpdateSuperadminCredentials = (
    input: UpdateSuperadminCredentialsInput,
  ) => {
    const {nextState, account} = demoUpdateSuperadminCredentials(dbState, input);
    setDbState(nextState);
    showToast(`Akun Superadmin (@${account.username}) berhasil diperbarui.`);
    return account;
  };

  const handleCopyPublicProfileLink = async (workerId: string) => {
    try {
      const shareUrl = `${window.location.origin}/?profil=${encodeURIComponent(workerId)}`;
      await navigator.clipboard.writeText(shareUrl);
      showToast('Tautan profil warga disalin ke papan klip.');
    } catch {
      showToast('Tautan profil siap dibagikan.');
    }
  };

  const handleCopyJobLink = async (jobId: string) => {
    try {
      const shareUrl = `${window.location.origin}/?lowongan=${encodeURIComponent(jobId)}`;
      await navigator.clipboard.writeText(shareUrl);
      showToast('Tautan lowongan kerja disalin ke papan klip.');
    } catch {
      showToast('Tautan lowongan siap dibagikan.');
    }
  };

  const offlineBanner = !isOnline ? (
    <div
      role="status"
      className="fixed bottom-16 left-3 right-3 z-[500] flex items-center gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs font-semibold text-[#92400E] shadow-md dark:border-[#78350F] dark:bg-[#451A03] dark:text-[#FDE68A] sm:bottom-4 sm:right-auto sm:max-w-md"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-[#D97706]" />
      <span>Mode Offline · Perubahan tersimpan lokal di peramban</span>
    </div>
  ) : null;

  const toastBanner = toast ? (
    <div
      role="status"
      className="fixed top-16 left-3 right-3 z-[500] rounded-lg border border-[var(--border-strong)] bg-[#1A1A1A] px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:bg-[#23262F] sm:top-20 sm:left-auto sm:right-4 sm:max-w-sm"
    >
      {toast}
    </div>
  ) : null;

  const openJobsPreview = useMemo(
    () =>
      dbState.jobs.filter(
        (j) =>
          getJobApplicationAvailability(j, applicantCountsByJob[j.jobId] || 0).isOpen,
      ),
    [dbState.jobs, applicantCountsByJob],
  );

  const activeJobDetail = jobDetailTarget
    ? jobsById[jobDetailTarget.jobId] || jobDetailTarget
    : null;
  const activeJobEmployer = activeJobDetail
    ? workersById[activeJobDetail.employerUid] || null
    : null;

  // 1. Auth Gate (No Active Session)
  if (!activeAccount) {
    return (
      <>
        <AuthGateView
          onLogin={handleLogin}
          onRegister={handleRegister}
          onRegisterAdmin={handleRegisterAdmin}
          onQuickDemo={handleQuickDemo}
          onOpenJobDetail={(job) => setJobDetailTarget(job)}
          loginFocusNonce={loginFocusNonce}
          superadminWhatsapp={superadminWhatsapp}
          superadminUsername={superadminUsername}
          siteSettings={dbState.siteSettings}
          openJobsPreview={openJobsPreview}
          allJobsPreview={dbState.jobs}
          workersPreview={dbState.workers}
          applicationsPreview={dbState.applications}
          adminTokensPreview={dbState.adminTokens}
          liveStats={{
            openJobs: openJobsPreview.length,
            readyWorkers: readyVerifiedWorkers.length,
            mitraCount,
            totalTokens: dbState.adminTokens.length,
          }}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <PublicProfileModal
          worker={publicProfileTarget}
          whatsappNumber={
            publicProfileTarget
              ? dbState.secrets[publicProfileTarget.workerId]?.whatsappNumber
              : undefined
          }
          jobs={dbState.jobs}
          onClose={closePublicProfileModal}
          onOpenJobDetail={(job) => setJobDetailTarget(job)}
          onCopyLink={handleCopyPublicProfileLink}
        />
        <JobDetailModal
          job={activeJobDetail}
          employer={activeJobEmployer}
          applicantCount={
            activeJobDetail ? applicantCountsByJob[activeJobDetail.jobId] || 0 : 0
          }
          isPublicPreview
          onClose={closeJobDetailModal}
          onOpenEmployerProfile={(employerUid) => {
            closeJobDetailModal();
            const target = workersById[employerUid];
            if (target) setPublicProfileTarget(target);
          }}
          onRequireLogin={() => setLoginFocusNonce((n) => n + 1)}
          onCopyLink={handleCopyJobLink}
        />
        {offlineBanner}
        {toastBanner}
      </>
    );
  }

  // 2. Superadmin Portal (Own full-screen Sidebar + Header)
  if (isSuperadmin) {
    return (
      <>
        <SuperadminPanelView
          adminName={activeAccount.displayName || 'Superadmin Kabupaten'}
          superadminUsername={superadminUsername}
          superadminWhatsapp={superadminWhatsapp}
          accounts={dbState.accounts}
          workers={dbState.workers}
          workerSecrets={dbState.secrets}
          jobs={dbState.jobs}
          applications={dbState.applications}
          adminTokens={dbState.adminTokens}
          onCreateAdminToken={handleCreateAdminToken}
          onUpdateAdminToken={handleUpdateAdminToken}
          onToggleTokenStatus={handleToggleTokenStatus}
          onUpdateSuperadminWhatsapp={handleUpdateSuperadminWhatsapp}
          onUpdateSuperadminCredentials={handleUpdateSuperadminCredentials}
          onVerifyCitizen={handleVerifyCitizen}
          onOpenPublicProfile={(w) => setPublicProfileTarget(w)}
          onSignOut={handleSignOut}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <PublicProfileModal
          worker={publicProfileTarget}
          whatsappNumber={
            publicProfileTarget
              ? dbState.secrets[publicProfileTarget.workerId]?.whatsappNumber
              : undefined
          }
          jobs={dbState.jobs}
          viewerUid={activeAccount.uid}
          onClose={closePublicProfileModal}
          onCopyLink={handleCopyPublicProfileLink}
        />
        {offlineBanner}
        {toastBanner}
      </>
    );
  }

  // 3. Admin Desa Portal (Own full-screen Sidebar + Charts + WhatsApp Superadmin)
  if (isAdmin && lockedAdminScope) {
    return (
      <>
        <AdminPanelView
          villageScope={lockedAdminScope}
          allWorkers={scopedAdminWorkers}
          workerSecrets={scopedAdminSecrets}
          jobs={scopedAdminJobs}
          allApplications={dbState.applications}
          adminName={activeAccount.displayName || `Admin Desa ${lockedAdminScope.desa}`}
          adminTitle={activeAccount.adminTitle}
          superadminName={superadminAccount?.displayName}
          superadminWhatsapp={superadminWhatsapp}
          onVerifyCitizen={handleVerifyCitizen}
          onSaveAssistedSenior={handleSaveAssistedSenior}
          onSignOut={handleSignOut}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        {offlineBanner}
        {toastBanner}
      </>
    );
  }

  // 4. Regular Warga / Mitra Portal (Responsive Sidebar + 4 Views)
  const headline = myWorker ? getProfileHeadline(myWorker) : null;
  const openJobsCount = openJobsPreview.length;

  const userTabLabels: Record<'beranda' | 'tenaga' | 'aktivitas' | 'profil' | 'panduan', string> = {
    beranda: 'Lowongan Kerja',
    tenaga: 'Cari Tenaga',
    aktivitas: 'Aktivitas Kerja',
    profil: 'Profil & Status',
    panduan: 'Buku Panduan',
  };
  const currentTabLabel =
    userTabLabels[activeTab as keyof typeof userTabLabels] || 'Lowongan Kerja';

  const userNavItems: Array<{
    key: 'beranda' | 'tenaga' | 'aktivitas' | 'profil' | 'panduan';
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      key: 'beranda',
      label: 'Lowongan Kerja',
      icon: <Briefcase className="h-4 w-4 shrink-0" />,
      badge: openJobsCount,
    },
    ...(isMitra
      ? [
          {
            key: 'tenaga' as const,
            label: 'Cari Tenaga',
            icon: <Users className="h-4 w-4 shrink-0" />,
            badge: readyVerifiedWorkers.length,
          },
        ]
      : []),
    {
      key: 'aktivitas',
      label: 'Aktivitas',
      icon: <ClipboardList className="h-4 w-4 shrink-0" />,
      badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
    },
    {
      key: 'profil',
      label: 'Profil & Status',
      icon: <User className="h-4 w-4 shrink-0" />,
    },
    {
      key: 'panduan',
      label: 'Buku Panduan',
      icon: <BookOpen className="h-4 w-4 shrink-0" />,
    },
  ];

  const UserSidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--surface-card)] text-[var(--ink-primary)]">
      <div>
        <div className="border-b border-[var(--border-hairline)] px-5 py-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('beranda');
              setMobileMenuOpen(false);
            }}
            className="flex items-center text-left"
          >
            <SidakerjaLogo variant="sidebar" />
          </button>
          <p className="mt-2.5 truncate text-sm font-semibold text-[var(--ink-primary)]">
            Desa {myWorker?.desa || DEFAULT_DESA}
          </p>
          <p className="mt-0.5 truncate text-[13.5px] text-[var(--ink-muted)]">
            Kec. {myWorker?.kecamatan || DEFAULT_KECAMATAN}
            {myWorker?.dusun ? ` · ${myWorker.dusun}` : ''}
          </p>
        </div>

        <nav aria-label="Menu utama warga dan mitra" className="space-y-1 p-3">
          {userNavItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveTab(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full min-h-[44px] items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm transition whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent)] font-semibold text-white'
                    : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`font-mono text-[13px] tabular-nums ${
                      active ? 'text-white/85' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2.5 border-t border-[var(--border-hairline)] p-4">
        <div className="bi-panel p-3">
          <p className="truncate text-sm font-bold text-[var(--ink-primary)]">
            {activeAccount.displayName}
          </p>
          <p className="truncate text-[13.5px] font-medium text-[var(--accent)]">
            {headline ? headline.roleBadge : `@${activeAccount.username}`}
          </p>
        </div>

        <PWAInstallButton variant="full" />

        <button
          type="button"
          onClick={toggleTheme}
          className="bi-btn-secondary inline-flex w-full min-h-[40px] items-center justify-center gap-2 px-3 text-sm whitespace-nowrap"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 text-[#D97706]" />
              <span>Mode Terang</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[var(--accent)]" />
              <span>Mode Gelap</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={seeding}
          onClick={handleResetDemoData}
          className="bi-btn-secondary inline-flex w-full min-h-[40px] items-center justify-center gap-2 px-3 text-sm disabled:opacity-50 whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4 text-[var(--accent)]" />
          <span>{seeding ? 'Memuat...' : 'Reset Data Demo'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            handleSignOut();
          }}
          className="inline-flex w-full min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-sm font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar / Ganti Akun</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:flex">
      {/* Desktop Fixed Sidebar (260px) */}
      <aside className="hidden lg:block lg:w-[260px] lg:shrink-0 lg:border-r lg:border-[var(--border-hairline)] lg:bg-[var(--surface-card)]">
        <div className="sticky top-0 h-[100dvh] overflow-y-auto">{UserSidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[300] flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 z-[200] bg-[#1A1A1A]/55 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-[300] h-full w-72 max-w-[85vw] bg-[var(--surface-card)] shadow-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu sidebar"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
            >
              <X className="h-5 w-5" />
            </button>
            {UserSidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="min-w-0 flex-1">
        {/* Contextual Top Header */}
        <header className="sticky top-0 z-[100] w-full border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/95 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka navigasi sidebar"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] sm:h-10 sm:w-10 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-[11px] text-[var(--ink-muted)] sm:text-xs">
                  Desa {myWorker?.desa || DEFAULT_DESA} /{' '}
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {currentTabLabel}
                  </span>
                </p>
                <h1 className="truncate font-display text-sm font-bold text-[var(--ink-primary)] sm:text-lg">
                  {currentTabLabel}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <PWAInstallButton variant="compact" mobileIconOnly />
              {isMitra && (
                <button
                  type="button"
                  onClick={() => setPostJobOpen(true)}
                  className="bi-btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-2.5 text-xs whitespace-nowrap sm:min-h-[40px] sm:px-3.5"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">Lowongan</span>
                  <span className="hidden sm:inline">Pasang Lowongan</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full min-w-0 max-w-[1280px] px-3 py-4 sm:px-6 sm:py-6">
          {activeTab === 'beranda' && (
            <BerandaView
              jobs={dbState.jobs}
              myWorker={myWorker}
              isMitra={isMitra}
              myApplications={mySentApplications}
              applicantCountsByJob={applicantCountsByJob}
              myUid={activeAccount.uid}
              readyWorkersCount={readyVerifiedWorkers.length}
              mitraCount={mitraCount}
              loading={false}
              onApplyOneClick={handleApplyOneClick}
              onOpenPostJob={() => setPostJobOpen(true)}
              onOpenJobDetail={(job) => setJobDetailTarget(job)}
              onExtendJob={(job) => setExtendJobTarget(job)}
              onOpenPublicProfile={(uid) => {
                const target = workersById[uid];
                if (target) setPublicProfileTarget(target);
              }}
              onSeedDemoData={handleResetDemoData}
              seeding={seeding}
              appliedWaMap={appliedWaMap}
            />
          )}

          {isMitra && activeTab === 'tenaga' && (
            <CariTenagaView
              workers={readyVerifiedWorkers}
              allPublicProfiles={dbState.workers}
              myJobs={myJobs}
              myUid={activeAccount.uid}
              loading={false}
              onSendDirectOffer={handleSendDirectOffer}
              onOpenPostJob={() => setPostJobOpen(true)}
              onOpenPublicProfile={(w) => setPublicProfileTarget(w)}
            />
          )}

          {activeTab === 'aktivitas' && (
            <AktivitasView
              isMitra={isMitra}
              myJobs={myJobs}
              applicantCountsByJob={applicantCountsByJob}
              sentApplications={visibleSentApplications}
              receivedApplications={myReceivedApplications}
              notifications={myNotifications}
              workersById={workersById}
              jobsById={jobsById}
              onAcceptApplicant={handleAcceptApplicant}
              onRejectApplicant={handleRejectApplicant}
              onCancelApplication={handleCancelApplication}
              onAcceptDirectOffer={handleAcceptDirectOffer}
              onCompleteJob={handleCompleteJob}
              onMarkNotifRead={handleMarkNotifRead}
              onDeleteNotification={handleDeleteNotification}
              onClearNotifications={handleClearNotifications}
              onDeleteActivity={handleDeleteActivity}
              onDeleteClosedActivities={handleDeleteClosedActivities}
              onExtendJob={(job) => setExtendJobTarget(job)}
              onCloseJob={handleCloseJob}
              onOpenJobDetail={(job) => setJobDetailTarget(job)}
              onOpenPublicProfile={(uidOrId) => {
                const target = workersById[uidOrId];
                if (target) setPublicProfileTarget(target);
              }}
            />
          )}

          {activeTab === 'profil' && (
            <ProfilView
              worker={myWorker}
              secret={mySecret}
              userEmail={activeAccount.username}
              onSwitchIntent={handleSwitchIntent}
              onToggleAvailability={handleToggleAvailability}
              onSaveProfile={handleSaveProfile}
              onOpenPublicProfile={() => {
                if (myWorker) setPublicProfileTarget(myWorker);
              }}
              onSignOut={handleSignOut}
            />
          )}

          {activeTab === 'panduan' && (
            <DokumentasiView
              onBackToDashboard={() => setActiveTab('beranda')}
              superadminWhatsapp={superadminWhatsapp}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <PostJobSheet
        open={isMitra && postJobOpen}
        myWorker={myWorker}
        defaultEmployerName={activeAccount.displayName}
        defaultWhatsapp={mySecret?.whatsappNumber || activeAccount.phone}
        availableWorkers={readyVerifiedWorkers}
        onClose={() => setPostJobOpen(false)}
        onCreated={() => setActiveTab('beranda')}
        onCreateJob={handleCreateJob}
      />

      <PublicProfileModal
        worker={publicProfileTarget}
        whatsappNumber={
          publicProfileTarget
            ? dbState.secrets[publicProfileTarget.workerId]?.whatsappNumber
            : undefined
        }
        jobs={dbState.jobs}
        viewerUid={activeAccount.uid}
        myWorker={myWorker}
        myApplications={mySentApplications}
        applicantCountsByJob={applicantCountsByJob}
        canOfferJob={
          isMitra &&
          myJobs.some(
            (j) => j.status === 'Terbuka' && (j.acceptedCount || 0) < j.workersNeeded,
          )
        }
        canApplyJobs={!isMitra}
        onClose={closePublicProfileModal}
        onOfferJob={isMitra ? () => setActiveTab('tenaga') : undefined}
        onApplyJob={async (job) => {
          await handleApplyOneClick(job);
        }}
        onOpenJobDetail={(job) => setJobDetailTarget(job)}
        onCopyLink={handleCopyPublicProfileLink}
      />

      <JobDetailModal
        job={activeJobDetail}
        employer={activeJobEmployer}
        employerWhatsapp={
          activeJobDetail
            ? appliedWaMap[activeJobDetail.jobId] ||
              (activeJobEmployer
                ? dbState.secrets[activeJobEmployer.workerId]?.whatsappNumber
                : undefined)
            : undefined
        }
        myWorker={myWorker}
        viewerUid={activeAccount.uid}
        myApplication={
          activeJobDetail
            ? mySentApplications.find(
                (a) =>
                  a.jobId === activeJobDetail.jobId &&
                  a.status === 'Menunggu',
              ) || null
            : null
        }
        applicantCount={
          activeJobDetail ? applicantCountsByJob[activeJobDetail.jobId] || 0 : 0
        }
        applying={
          submittingConfirmApply &&
          applyConfirmJob?.jobId === activeJobDetail?.jobId
        }
        onClose={closeJobDetailModal}
        onOpenEmployerProfile={(employerUid) => {
          closeJobDetailModal();
          const target = workersById[employerUid];
          if (target) setPublicProfileTarget(target);
        }}
        onApplyJob={async (job) => {
          await handleApplyOneClick(job);
        }}
        onExtendJob={(job) => setExtendJobTarget(job)}
        onCloseJob={handleCloseJob}
        onCopyLink={handleCopyJobLink}
      />

      <ApplyConfirmModal
        job={applyConfirmJob}
        myWorker={myWorker}
        submitting={submittingConfirmApply}
        onCancel={() => {
          if (!submittingConfirmApply) setApplyConfirmJob(null);
        }}
        onConfirm={handleConfirmApply}
      />

      <ExtendJobModal
        job={
          extendJobTarget
            ? jobsById[extendJobTarget.jobId] || extendJobTarget
            : null
        }
        applications={dbState.applications}
        submitting={submittingExtendJob}
        onClose={() => {
          if (!submittingExtendJob) setExtendJobTarget(null);
        }}
        onSubmit={handleExtendOrReopenJob}
      />

      {offlineBanner}
      {toastBanner}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SplashLoadingScreen />
      <SidakerjaShell />
    </ErrorBoundary>
  );
}

import React, {useMemo, useState} from 'react';
import {
  BarChart3,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Send,
  Sun,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {PWAInstallButton} from './PWAInstallButton';
import {
  CATEGORY_LIST,
  CURRENT_WORK_STATUS_OPTIONS,
  DEFAULT_SUPERADMIN_WHATSAPP,
  DUSUN_LIST,
  inferOccupationCategory,
  inferSkillCategories,
  parseManualSkills,
  type AccountIntent,
  type AdminVillageScope,
  type AvailabilityStatus,
  type DusunName,
  type JobApplication,
  type JobListing,
  type SaveWorkerInput,
  type SkillCategory,
  type SmartDesaOccupationCategory,
  type VerificationStatus,
  type WagePreference,
  type WorkerProfile,
  type WorkerSecret,
} from '../types/gawe';
import {
  DISNAKER_BANJARMANGU_SUMMARY,
  SIJENGGUNG_DUSUN_STATS,
  SIJENGGUNG_SMARTDESA_OCCUPATIONS,
  SIJENGGUNG_WILAYAH,
} from '../data/sijenggungData';
import {
  BANJARNEGARA_KECAMATAN_BPS,
  BANJARNEGARA_MACRO_STATS,
} from '../data/banjarnegaraWilayah';
import type {AppTheme} from '../hooks/useTheme';
import {getDesaTypeLabel, normalizeRegionName} from '../lib/superadminStats';
import {exportVillageReportExcel} from '../lib/excelExport';
import {SidakerjaLogo} from './SidakerjaLogo';
import {
  buildWaLink,
  formatRupiah,
  normalizeWhatsapp,
} from '../lib/utils';

type AdminNavTab =
  | 'statistik'
  | 'masyarakat'
  | 'verifikasi'
  | 'whatsapp';

interface Props {
  villageScope: AdminVillageScope;
  allWorkers: WorkerProfile[];
  workerSecrets: Record<string, WorkerSecret>;
  jobs: JobListing[];
  allApplications?: JobApplication[];
  adminName: string;
  adminTitle?: string;
  superadminName?: string;
  superadminWhatsapp?: string;
  onVerifyCitizen: (worker: WorkerProfile, status: VerificationStatus) => Promise<void>;
  onSaveAssistedSenior: (input: SaveWorkerInput) => Promise<void>;
  onSignOut: () => Promise<void>;
  theme: AppTheme;
  onToggleTheme: () => void;
}

const ADMIN_NAV_LABELS: Record<AdminNavTab, string> = {
  statistik: 'Statistik & Grafik',
  masyarakat: 'Data Warga & Mitra',
  verifikasi: 'Verifikasi & Senior',
  whatsapp: 'Hubungi Superadmin',
};

export const AdminPanelView: React.FC<Props> = ({
  villageScope,
  allWorkers,
  workerSecrets,
  jobs,
  allApplications = [],
  adminName,
  adminTitle,
  superadminName = 'Superadmin SIDAKERJA Kab. Banjarnegara',
  superadminWhatsapp = DEFAULT_SUPERADMIN_WHATSAPP,
  onVerifyCitizen,
  onSaveAssistedSenior,
  onSignOut,
  theme,
  onToggleTheme,
}) => {
  const [adminTab, setAdminTab] = useState<AdminNavTab>('statistik');
  const [statSubView, setStatSubView] = useState<'utama' | 'detail'>('utama');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Employment Status Tracker Filters (Warga Bekerja & Menganggur)
  const [employmentFilter, setEmploymentFilter] = useState<
    'Semua' | 'SEDANG BEKERJA' | 'SIAP KERJA'
  >('Semua');
  const [employmentDusun, setEmploymentDusun] = useState<'Semua' | DusunName>('Semua');
  const [employmentSearch, setEmploymentSearch] = useState('');

  // Community Directory Filters
  const [citizenSearch, setCitizenSearch] = useState('');
  const [citizenDusun, setCitizenDusun] = useState<'Semua' | DusunName>('Semua');
  const [citizenStatus, setCitizenStatus] = useState<'Semua' | AvailabilityStatus>('Semua');
  const [citizenWorkType, setCitizenWorkType] = useState<'Semua' | WagePreference>('Semua');
  const [citizenIntent, setCitizenIntent] = useState<'Semua' | AccountIntent>('Semua');
  const [citizenOcc, setCitizenOcc] = useState<'Semua' | SmartDesaOccupationCategory>(
    'Semua',
  );

  const isSijenggung = useMemo(
    () =>
      normalizeRegionName(villageScope.kecamatan) ===
        normalizeRegionName(SIJENGGUNG_WILAYAH.kecamatan) &&
      normalizeRegionName(villageScope.desa) ===
        normalizeRegionName(SIJENGGUNG_WILAYAH.desa),
    [villageScope],
  );

  const [seniorName, setSeniorName] = useState('');
  const [seniorNik, setSeniorNik] = useState('');
  const [seniorDusun, setSeniorDusun] = useState<DusunName>('Dusun 1 (RW 001)');
  const [seniorRtRw, setSeniorRtRw] = useState('RT 01 / RW 001');
  const [seniorAddress, setSeniorAddress] = useState('');
  const [seniorBirthYear, setSeniorBirthYear] = useState('1962');
  const [seniorCategory, setSeniorCategory] =
    useState<SkillCategory>('Pertanian & Perkebunan');
  const [seniorSkillsText, setSeniorSkillsText] = useState('Buruh tani, Merawat ternak');
  const [seniorOcc, setSeniorOcc] =
    useState<SmartDesaOccupationCategory>('Petani/Pekebun');
  const [seniorNote, setSeniorNote] = useState('');
  const [companionLabel, setCompanionLabel] = useState(() =>
    isSijenggung ? 'Kadus 1 (Amin Setianto)' : '',
  );
  const [companionPhone, setCompanionPhone] = useState('');
  const [seniorWagePref, setSeniorWagePref] = useState<WagePreference>('Harian');
  const [seniorWage, setSeniorWage] = useState('90000');
  const [savingSenior, setSavingSenior] = useState(false);
  const [seniorMsg, setSeniorMsg] = useState('');
  const [seniorIsError, setSeniorIsError] = useState(false);

  // WhatsApp Superadmin Composer
  const [waTopic, setWaTopic] = useState<string>('Permintaan Token Admin Desa');
  const [waMessage, setWaMessage] = useState<string>('');
  const [copiedWaMsg, setCopiedWaMsg] = useState(false);

  const isKecBanjarmangu = useMemo(
    () =>
      normalizeRegionName(villageScope.kecamatan) ===
      normalizeRegionName(DISNAKER_BANJARMANGU_SUMMARY.kecamatan),
    [villageScope],
  );

  const desaTypeLabel = useMemo(
    () => getDesaTypeLabel(villageScope.kecamatan, villageScope.desa),
    [villageScope],
  );

  // Live Statistics computed 100% from scoped village allWorkers & jobs
  const stats = useMemo(() => {
    const jobSeekers = allWorkers.filter(
      (w) =>
        w.accountIntent !== 'pencari_tenaga' && w.verificationStatus !== 'Ditolak',
    );
    const mitras = allWorkers.filter(
      (w) =>
        w.accountIntent === 'pencari_tenaga' && w.verificationStatus !== 'Ditolak',
    );
    const verifiedSeekers = jobSeekers.filter(
      (w) => w.verificationStatus === 'Terverifikasi',
    );
    const ready = jobSeekers.filter((w) => w.availabilityStatus === 'SIAP KERJA');
    const working = jobSeekers.filter((w) => w.availabilityStatus === 'SEDANG BEKERJA');
    const verifiedReady = verifiedSeekers.filter(
      (w) => w.availabilityStatus === 'SIAP KERJA',
    );
    const verifiedWorking = verifiedSeekers.filter(
      (w) => w.availabilityStatus === 'SEDANG BEKERJA',
    );
    const pending = allWorkers.filter(
      (w) => w.verificationStatus === 'Menunggu Verifikasi',
    );
    const openJobsList = jobs.filter((j) => j.status === 'Terbuka');
    const totalSlots = openJobsList.reduce((acc, j) => acc + (j.workersNeeded || 0), 0);
    const filledSlots = openJobsList.reduce((acc, j) => acc + (j.acceptedCount || 0), 0);
    const completedJobsFromWorkers = allWorkers.reduce(
      (acc, w) => acc + (w.completedJobsCount || 0),
      0,
    );
    const absorptionPct =
      jobSeekers.length > 0
        ? Math.round((working.length / jobSeekers.length) * 100)
        : 0;
    const readyPct =
      jobSeekers.length > 0 ? Math.max(0, 100 - absorptionPct) : 0;

    return {
      total: jobSeekers.length,
      totalAll: allWorkers.length,
      totalMitras: mitras.length,
      verifiedSeekersCount: verifiedSeekers.length,
      ready: ready.length,
      working: working.length,
      verifiedReady: verifiedReady.length,
      verifiedWorking: verifiedWorking.length,
      readyList: ready,
      workingList: working,
      jobSeekersList: jobSeekers,
      pendingCount: pending.length,
      pendingList: pending,
      openJobs: openJobsList.length,
      totalSlots,
      filledSlots,
      completedJobs: completedJobsFromWorkers,
      absorptionPct,
      readyPct,
    };
  }, [allWorkers, jobs]);

  // Active job mapping for working citizens in this village
  const activeJobAppByWorker = useMemo(() => {
    const map = new Map<string, JobApplication>();
    const villageWorkerIds = new Set(allWorkers.map((w) => w.workerId));
    for (const app of allApplications) {
      if (!villageWorkerIds.has(app.workerId)) continue;
      if (app.status === 'Diterima') {
        const existing = map.get(app.workerId);
        if (!existing) {
          map.set(app.workerId, app);
        }
      }
    }
    return map;
  }, [allApplications, allWorkers]);

  const filteredEmploymentWorkers = useMemo(() => {
    const q = employmentSearch.trim().toLowerCase();
    return stats.jobSeekersList
      .filter((w) => {
        if (employmentFilter !== 'Semua' && w.availabilityStatus !== employmentFilter) {
          return false;
        }
        if (employmentDusun !== 'Semua' && w.dusun !== employmentDusun) {
          return false;
        }
        if (q) {
          const activeApp = activeJobAppByWorker.get(w.workerId);
          const hay = `${w.fullName} ${w.dusun} ${w.rtRw} ${w.skills.join(' ')} ${
            w.occupationCategory || ''
          } ${activeApp?.jobTitle || ''} ${activeApp?.employerName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.availabilityStatus !== b.availabilityStatus) {
          return a.availabilityStatus === 'SEDANG BEKERJA' ? -1 : 1;
        }
        return a.fullName.localeCompare(b.fullName, 'id');
      });
  }, [
    stats.jobSeekersList,
    employmentFilter,
    employmentDusun,
    employmentSearch,
    activeJobAppByWorker,
  ]);

  // Workforce Conversion Funnel
  const villageFunnel = useMemo(() => {
    const base = Math.max(1, stats.total);
    return [
      {
        label: '01 · Warga Tercatat',
        count: stats.total,
        pct: 100,
        color: 'bg-[var(--accent)]',
      },
      {
        label: '02 · Terverifikasi Admin Desa',
        count: stats.verifiedSeekersCount,
        pct: Math.round((stats.verifiedSeekersCount / base) * 100),
        color: 'bg-[#1D74FF]',
      },
      {
        label: '03 · Menganggur / Siap Kerja',
        count: stats.ready,
        pct: Math.round((stats.ready / base) * 100),
        color: 'bg-[#D97706]',
      },
      {
        label: '04 · Terserap / Sedang Bekerja',
        count: stats.working,
        pct: Math.round((stats.working / base) * 100),
        color: 'bg-[#16A34A]',
      },
    ];
  }, [stats]);

  // Chart 1: Donut Composition Data from live allWorkers
  const statusComposition = useMemo(() => {
    const total = allWorkers.length || 1;
    const readyCount = allWorkers.filter(
      (w) =>
        w.accountIntent !== 'pencari_tenaga' &&
        w.verificationStatus !== 'Ditolak' &&
        w.availabilityStatus === 'SIAP KERJA',
    ).length;
    const workingCount = allWorkers.filter(
      (w) =>
        w.accountIntent !== 'pencari_tenaga' &&
        w.verificationStatus !== 'Ditolak' &&
        w.availabilityStatus === 'SEDANG BEKERJA',
    ).length;
    const pendingCount = allWorkers.filter(
      (w) => w.verificationStatus === 'Menunggu Verifikasi',
    ).length;
    const mitraCount = allWorkers.filter(
      (w) =>
        w.accountIntent === 'pencari_tenaga' &&
        w.verificationStatus !== 'Ditolak',
    ).length;

    const segments = [
      {label: 'Sedang Bekerja', count: workingCount, color: '#16A34A'},
      {label: 'Menganggur / Siap Kerja', count: readyCount, color: '#D97706'},
      {label: 'Mitra Usaha', count: mitraCount, color: '#0066FF'},
      {label: 'Antrean Verifikasi', count: pendingCount, color: '#6E7480'},
    ];

    let cumulative = 0;
    const radius = 52;
    const circumference = 2 * Math.PI * radius;

    return {
      totalCount: allWorkers.length,
      circumference,
      radius,
      segments: segments.map((s) => {
        const pct = allWorkers.length > 0 ? Math.round((s.count / total) * 100) : 0;
        const length = allWorkers.length > 0 ? (s.count / total) * circumference : 0;
        const offset = cumulative;
        cumulative += length;
        return {...s, pct, length, offset};
      }),
    };
  }, [allWorkers]);

  // Chart 2: Sector Breakdown from live allWorkers & jobs
  const sectorDistribution = useMemo(() => {
    const rows = CATEGORY_LIST.map((cat) => {
      const workerCount = allWorkers.filter(
        (w) => w.accountIntent !== 'pencari_tenaga' && w.skillCategories.includes(cat),
      ).length;
      const jobCount = jobs.filter(
        (j) => j.category === cat && j.status !== 'Selesai',
      ).length;
      return {category: cat, workerCount, jobCount};
    });
    const maxVal = Math.max(
      1,
      ...rows.map((r) => Math.max(r.workerCount, r.jobCount)),
    );
    return rows.map((r) => ({
      ...r,
      workerPct: Math.round((r.workerCount / maxVal) * 100),
      jobPct: Math.round((r.jobCount / maxVal) * 100),
    }));
  }, [allWorkers, jobs]);

  // Chart 3: Dusun Cohort Comparison from live allWorkers (isolated to this village)
  const dusunComparison = useMemo(() => {
    const baseDusuns = isSijenggung
      ? SIJENGGUNG_DUSUN_STATS.map((item) => ({...item, hasMonograph: true}))
      : DUSUN_LIST.map((d) => ({
          dusun: d,
          rw: '',
          rtList: [] as string[],
          kadusName: '',
          population: 0,
          households: 0,
          hasMonograph: false,
        }));

    const rows = baseDusuns.map((info) => {
      const wargaDusun = allWorkers.filter(
        (w) =>
          w.accountIntent !== 'pencari_tenaga' &&
          w.verificationStatus !== 'Ditolak' &&
          w.dusun === info.dusun,
      );
      const mitraDusun = allWorkers.filter(
        (w) =>
          w.accountIntent === 'pencari_tenaga' &&
          w.verificationStatus !== 'Ditolak' &&
          w.dusun === info.dusun,
      );
      const ready = wargaDusun.filter((w) => w.availabilityStatus === 'SIAP KERJA').length;
      const working = wargaDusun.filter(
        (w) => w.availabilityStatus === 'SEDANG BEKERJA',
      ).length;
      return {
        ...info,
        totalRegistered: wargaDusun.length,
        mitraCount: mitraDusun.length,
        ready,
        working,
      };
    });
    const maxDusunCount = Math.max(
      1,
      ...rows.map((d) => Math.max(d.ready, d.working, d.mitraCount)),
    );
    return rows.map((d) => ({
      ...d,
      readyBarPct: Math.round((d.ready / maxDusunCount) * 100),
      workingBarPct: Math.round((d.working / maxDusunCount) * 100),
      mitraBarPct: Math.round((d.mitraCount / maxDusunCount) * 100),
    }));
  }, [allWorkers, isSijenggung]);

  // Chart 4: Average Wage & Work Type distribution
  const wageAnalytics = useMemo(() => {
    return (['Harian', 'Borongan', 'Tetap'] as WagePreference[]).map((pref) => {
      const matchingWorkers = allWorkers.filter((w) => w.wagePreference === pref);
      const matchingJobs = jobs.filter(
        (j) => j.workType === pref && j.status !== 'Selesai',
      );
      const avgWorkerWage =
        matchingWorkers.length > 0
          ? Math.round(
              matchingWorkers.reduce((s, w) => s + (w.expectedWage || 0), 0) /
                matchingWorkers.length,
            )
          : 0;
      const avgJobWage =
        matchingJobs.length > 0
          ? Math.round(
              matchingJobs.reduce((s, j) => s + (j.wageEstimate || 0), 0) /
                matchingJobs.length,
            )
          : 0;
      return {
        pref,
        workersCount: matchingWorkers.length,
        jobsCount: matchingJobs.length,
        avgWorkerWage,
        avgJobWage,
      };
    });
  }, [allWorkers, jobs]);

  // Monografi vs SIDAKERJA
  const currentWorkStatusComparison = useMemo(() => {
    const liveCounts = new Map<SmartDesaOccupationCategory, number>();
    for (const w of allWorkers) {
      const cat = inferOccupationCategory(w);
      liveCounts.set(cat, (liveCounts.get(cat) || 0) + 1);
    }
    const maxLive = Math.max(1, ...Array.from(liveCounts.values()));
    return SIJENGGUNG_SMARTDESA_OCCUPATIONS.map((row) => {
      const count = liveCounts.get(row.category) || 0;
      return {
        ...row,
        sidakerjaCount: count,
        barPct: Math.round((count / maxLive) * 100),
      };
    });
  }, [allWorkers]);

  const filteredCitizens = useMemo(() => {
    const q = citizenSearch.trim().toLowerCase();
    return allWorkers.filter((w) => {
      const isMitra = w.accountIntent === 'pencari_tenaga';
      if (citizenDusun !== 'Semua' && w.dusun !== citizenDusun) return false;
      if (citizenStatus !== 'Semua') {
        if (isMitra || w.availabilityStatus !== citizenStatus) return false;
      }
      if (citizenWorkType !== 'Semua' && w.wagePreference !== citizenWorkType) return false;
      if (citizenIntent === 'pencari_tenaga' && !isMitra) return false;
      if (citizenIntent === 'pencari_kerja' && isMitra) return false;
      if (citizenOcc !== 'Semua' && inferOccupationCategory(w) !== citizenOcc) {
        return false;
      }
      if (q) {
        const hay = `${w.fullName} ${w.fullAddress || ''} ${w.dusun} ${w.rtRw} ${w.skills.join(
          ' ',
        )} ${w.businessType || ''} ${w.neededJobTitle || ''} ${inferOccupationCategory(
          w,
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allWorkers,
    citizenSearch,
    citizenDusun,
    citizenStatus,
    citizenWorkType,
    citizenIntent,
    citizenOcc,
  ]);

  const buildDefaultWaMessage = (topic: string) => {
    return `Halo ${superadminName},\nSaya ${adminName}${
      adminTitle ? ` (${adminTitle})` : ''
    }, Admin Desa ${villageScope.desa} (${villageScope.desaId}), Kec. ${
      villageScope.kecamatan
    }.\n\nKeperluan: ${topic}\nRingkasan data desa saat ini:\n- Warga pencari/pekerja: ${
      stats.total
    } orang (${stats.working} sedang bekerja, ${stats.ready} menganggur/siap kerja)\n- Mitra usaha: ${
      stats.totalMitras
    } usaha\n- Antrean verifikasi: ${
      stats.pendingCount
    } akun\n\nMohon bantuannya. Terima kasih.`;
  };

  const activeWaMessage = waMessage.trim() ? waMessage : buildDefaultWaMessage(waTopic);

  const cleanSuperadminWa = useMemo(
    () => normalizeWhatsapp(superadminWhatsapp || DEFAULT_SUPERADMIN_WHATSAPP),
    [superadminWhatsapp],
  );

  const formattedSuperadminPhone = useMemo(() => {
    if (!cleanSuperadminWa) return '-';
    return `+${cleanSuperadminWa.slice(0, 2)} ${cleanSuperadminWa.slice(
      2,
      5,
    )}-${cleanSuperadminWa.slice(5, 9)}-${cleanSuperadminWa.slice(9)}`;
  }, [cleanSuperadminWa]);

  const handleSelectTopic = (topic: string) => {
    setWaTopic(topic);
    setWaMessage(buildDefaultWaMessage(topic));
  };

  const handleCopyWaMessage = async () => {
    try {
      await navigator.clipboard.writeText(activeWaMessage);
      setCopiedWaMsg(true);
      window.setTimeout(() => setCopiedWaMsg(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleVerify = async (
    worker: WorkerProfile,
    status: 'Terverifikasi' | 'Ditolak',
  ) => {
    setBusyId(worker.workerId);
    try {
      await onVerifyCitizen(worker, status);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateSenior = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNik = seniorNik.replace(/\D/g, '');
    if (seniorName.trim().length < 2) {
      setSeniorIsError(true);
      setSeniorMsg('Nama lengkap warga senior wajib diisi.');
      return;
    }
    if (cleanNik.length !== 16) {
      setSeniorIsError(true);
      setSeniorMsg(`NIK wajib 16 digit sesuai KTP/KK Desa ${villageScope.desa}.`);
      return;
    }
    const cleanCompanionWa = normalizeWhatsapp(companionPhone);
    if (!cleanCompanionWa || cleanCompanionWa.length < 9) {
      setSeniorIsError(true);
      setSeniorMsg('Nomor WhatsApp pendamping/Kadus wajib diisi minimal 8 digit.');
      return;
    }

    const parsedSeniorSkills = parseManualSkills(seniorSkillsText);
    if (parsedSeniorSkills.length === 0) {
      setSeniorIsError(true);
      setSeniorMsg('Ketik minimal 1 keahlian praktis warga senior.');
      return;
    }

    setSavingSenior(true);
    setSeniorMsg('');
    setSeniorIsError(false);
    try {
      const derivedCats = inferSkillCategories(parsedSeniorSkills);
      const payload: SaveWorkerInput = {
        accountIntent: 'pencari_kerja',
        fullName: seniorName,
        nik: cleanNik,
        whatsappNumber: cleanCompanionWa,
        kecamatan: villageScope.kecamatan,
        desa: villageScope.desa,
        dusun: seniorDusun,
        rtRw: seniorRtRw,
        fullAddress: seniorAddress,
        birthYear: Number(seniorBirthYear) || 1962,
        occupationCategory: seniorOcc,
        skillCategories: derivedCats.length > 0 ? derivedCats : [seniorCategory],
        skills: parsedSeniorSkills,
        experienceNote: seniorNote,
        wagePreference: seniorWagePref,
        expectedWage: Number(seniorWage) || 90000,
        portfolioPhotos: [],
        isAssistedSenior: true,
        companionLabel,
        companionPhone: cleanCompanionWa,
        autoVerifyAsAdmin: true,
      };
      await onSaveAssistedSenior(payload);
      setSeniorName('');
      setSeniorNik('');
      setSeniorAddress('');
      setSeniorNote('');
      setSeniorIsError(false);
      setSeniorMsg(
        `Warga senior Desa ${villageScope.desa} berhasil didaftarkan dan langsung terverifikasi.`,
      );
    } catch (err) {
      setSeniorIsError(true);
      setSeniorMsg(err instanceof Error ? err.message : 'Gagal mendaftarkan warga.');
    } finally {
      setSavingSenior(false);
    }
  };

  const intentLabel = (worker: WorkerProfile) => {
    if (worker.accountIntent === 'pencari_tenaga') return 'Mitra Usaha';
    if (worker.availabilityStatus === 'SEDANG BEKERJA') return 'Pekerja';
    return 'Pencari Kerja';
  };

  const navItems: Array<{
    key: AdminNavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      key: 'statistik',
      label: 'Statistik & Grafik',
      icon: <BarChart3 className="h-4 w-4 shrink-0" />,
    },
    {
      key: 'masyarakat',
      label: 'Data Warga & Mitra',
      icon: <Users className="h-4 w-4 shrink-0" />,
      badge: allWorkers.length,
    },
    {
      key: 'verifikasi',
      label: 'Verifikasi & Senior',
      icon: <UserCheck className="h-4 w-4 shrink-0" />,
      badge: stats.pendingCount > 0 ? stats.pendingCount : undefined,
    },
    {
      key: 'whatsapp',
      label: 'Hubungi Superadmin',
      icon: <MessageCircle className="h-4 w-4 shrink-0" />,
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--surface-card)] text-[var(--ink-primary)]">
      <div>
        <div className="border-b border-[var(--border-hairline)] px-5 py-5">
          <SidakerjaLogo variant="sidebar" />
          <p className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
            <Lock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span className="truncate">Desa {villageScope.desa}</span>
          </p>
          <p className="mt-0.5 text-[13.5px] text-[var(--ink-muted)]">
            Kec. {villageScope.kecamatan} · Kode {villageScope.desaId}
          </p>
        </div>

        <nav aria-label="Menu Admin Desa" className="space-y-1 p-3">
          {navItems.map((item) => {
            const active = adminTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setAdminTab(item.key);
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
            {adminName}
          </p>
          <p className="truncate text-[13.5px] text-[var(--ink-muted)]">
            {adminTitle || 'Operator Admin Desa'}
          </p>
        </div>

        <PWAInstallButton variant="full" />

        <button
          type="button"
          onClick={onToggleTheme}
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
          disabled={exportingExcel}
          onClick={async () => {
            setExportingExcel(true);
            try {
              await exportVillageReportExcel(
                allWorkers,
                `${villageScope.kecamatan}-${villageScope.desa}`,
                {
                  scopeLabel: `${desaTypeLabel} ${villageScope.desa}, Kec. ${villageScope.kecamatan}`,
                  kecamatan: villageScope.kecamatan,
                  desa: villageScope.desa,
                },
              );
            } finally {
              setExportingExcel(false);
            }
          }}
          className="bi-btn-secondary inline-flex w-full min-h-[40px] items-center justify-center gap-2 px-3 text-sm whitespace-nowrap disabled:opacity-60"
        >
          <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
          <span className="truncate">
            {exportingExcel
              ? 'Menyiapkan Excel...'
              : `Export Excel ${villageScope.desa}`}
          </span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex w-full min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-sm font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)] text-[var(--ink-primary)] lg:flex">
      {/* Desktop Fixed Sidebar (260px) */}
      <aside className="hidden lg:block lg:w-[260px] lg:shrink-0 lg:border-r lg:border-[var(--border-hairline)] lg:bg-[var(--surface-card)]">
        <div className="sticky top-0 h-[100dvh] overflow-y-auto">{SidebarContent}</div>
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
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="min-w-0 flex-1">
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
                  Admin Desa {villageScope.desa} /{' '}
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {ADMIN_NAV_LABELS[adminTab]}
                  </span>
                </p>
                <h1 className="truncate font-display text-sm font-bold text-[var(--ink-primary)] sm:text-lg">
                  {ADMIN_NAV_LABELS[adminTab]}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <PWAInstallButton variant="compact" mobileIconOnly />
              <button
                type="button"
                onClick={() => setAdminTab('whatsapp')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-2.5 text-xs font-semibold text-white transition hover:bg-[#15803D] whitespace-nowrap sm:min-h-[40px] sm:px-3.5"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Hubungi Superadmin (WA)</span>
                <span className="sm:hidden">WA</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1280px] space-y-6 p-3.5 sm:p-6">
          {/* Village Lock Indicator Banner */}
          <div className="bi-panel flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="font-semibold text-[var(--ink-primary)]">
                Cakupan Terkunci: {desaTypeLabel} {villageScope.desa}, Kec.{' '}
                {villageScope.kecamatan}
              </span>
            </div>
            {isSijenggung ? (
              <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                {SIJENGGUNG_WILAYAH.totalPopulation.toLocaleString('id-ID')} jiwa ·{' '}
                {SIJENGGUNG_DUSUN_STATS.length} Dusun · {SIJENGGUNG_WILAYAH.totalKk} KK
              </span>
            ) : (
              <span className="font-mono font-semibold text-[var(--ink-secondary)] tabular-nums">
                Kode {villageScope.desaId}
              </span>
            )}
          </div>

          {/* TAB 1: STATISTIK & GRAFIK */}
          {adminTab === 'statistik' && (
            <div className="space-y-6">
              {/* Sub-view switcher for cleaner vertical density */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="grid w-full grid-cols-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 sm:inline-flex sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setStatSubView('utama')}
                    className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3.5 ${
                      statSubView === 'utama'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    Bekerja &amp; Menganggur
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatSubView('detail')}
                    className={`min-h-[38px] truncate rounded-md px-2 text-xs font-semibold transition whitespace-nowrap sm:px-3.5 ${
                      statSubView === 'detail'
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    Dusun, Upah &amp; Monografi
                  </button>
                </div>
              </div>
              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <div className="bi-card bi-enter p-3.5 sm:p-5">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Warga Usia Kerja
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {stats.total}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    {stats.verifiedSeekersCount} terverifikasi · {stats.pendingCount}{' '}
                    antrean
                  </p>
                </div>

                <div className="bi-card bi-enter p-3.5 sm:p-5" style={{animationDelay: '60ms'}}>
                  <p className="text-xs font-medium text-[#16A34A]">
                    Warga Sedang Bekerja
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
                    {stats.working}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    Tingkat serapan {stats.absorptionPct}%
                  </p>
                </div>

                <div className="bi-card bi-enter p-3.5 sm:p-5" style={{animationDelay: '120ms'}}>
                  <p className="text-xs font-medium text-[#D97706]">
                    Menganggur / Siap Kerja
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[#D97706] tabular-nums">
                    {stats.ready}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    {stats.readyPct}% dari warga {villageScope.desa}
                  </p>
                </div>

                <div className="bi-card bi-enter p-3.5 sm:p-5" style={{animationDelay: '180ms'}}>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Mitra &amp; Lowongan
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {stats.totalMitras} / {stats.openJobs}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    Kuota terisi {stats.filledSlots} dari {stats.totalSlots} orang
                  </p>
                </div>
              </div>

              {statSubView === 'utama' && (
                <>
                  {/* Data Warga Bekerja & Menganggur (Responsif sesuai Desa Admin) */}
                  <section className="bi-card space-y-5 p-5">
                    <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                          Data Warga Bekerja &amp; Menganggur — {desaTypeLabel}{' '}
                          {villageScope.desa}
                        </h2>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                          Kec. {villageScope.kecamatan} · Otomatis terbarui saat warga
                          mendapat kerja atau kembali menganggur
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-semibold tabular-nums">
                        <span className="inline-flex items-center gap-1.5 text-[#16A34A]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {stats.working} Bekerja ({stats.absorptionPct}%)
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-[var(--ink-muted)]">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[#D97706]">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {stats.ready} Menganggur ({stats.readyPct}%)
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Stacked Proportion Bar */}
                    <div>
                      <div
                        className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]"
                        role="img"
                        aria-label={`Proporsi status kerja warga ${villageScope.desa}: ${stats.working} bekerja, ${stats.ready} menganggur`}
                      >
                        {stats.working > 0 && (
                          <div
                            className="h-full bg-[#16A34A] transition-all duration-300"
                            style={{width: `${stats.absorptionPct}%`}}
                          />
                        )}
                        {stats.ready > 0 && (
                          <div
                            className="h-full bg-[#D97706] transition-all duration-300"
                            style={{width: `${stats.readyPct}%`}}
                          />
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                        <span>
                          Total {stats.total} warga usia kerja terdaftar di{' '}
                          {desaTypeLabel} {villageScope.desa}
                        </span>
                        <span className="font-mono tabular-nums">
                          {stats.verifiedWorking} bekerja terverifikasi ·{' '}
                          {stats.verifiedReady} siap kerja terverifikasi
                        </span>
                      </div>
                    </div>

                    {/* Per-Dusun Responsive Breakdown */}
                    <div className="grid grid-cols-1 gap-3 border-y border-[var(--border-hairline)] py-4 md:grid-cols-3">
                      {dusunComparison.map((d) => {
                        const dusunTotal = d.working + d.ready;
                        const workPct =
                          dusunTotal > 0 ? Math.round((d.working / dusunTotal) * 100) : 0;
                        const readyPctDusun =
                          dusunTotal > 0 ? Math.max(0, 100 - workPct) : 0;
                        const isSelected = employmentDusun === d.dusun;
                        return (
                          <button
                            key={d.dusun}
                            type="button"
                            onClick={() =>
                              setEmploymentDusun((prev) =>
                                prev === d.dusun ? 'Semua' : d.dusun,
                              )
                            }
                            className={`rounded-lg border p-3.5 text-left transition ${
                              isSelected
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs font-bold text-[var(--ink-primary)]">
                                {d.dusun}
                              </span>
                              <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                                {dusunTotal} warga
                              </span>
                            </div>
                            <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-card)]">
                              {d.working > 0 && (
                                <div
                                  className="h-full bg-[#16A34A]"
                                  style={{width: `${workPct}%`}}
                                />
                              )}
                              {d.ready > 0 && (
                                <div
                                  className="h-full bg-[#D97706]"
                                  style={{width: `${readyPctDusun}%`}}
                                />
                              )}
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                              <span className="font-semibold text-[#16A34A]">
                                {d.working} bekerja
                              </span>
                              <span className="font-semibold text-[#D97706]">
                                {d.ready} menganggur
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Interactive Filter Bar */}
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="grid w-full grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1 sm:inline-flex sm:w-auto sm:flex-wrap">
                        {(
                          [
                            {
                              key: 'Semua',
                              label: `Semua (${stats.total})`,
                            },
                            {
                              key: 'SEDANG BEKERJA',
                              label: `Bekerja (${stats.working})`,
                            },
                            {
                              key: 'SIAP KERJA',
                              label: `Menganggur (${stats.ready})`,
                            },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setEmploymentFilter(tab.key)}
                            className={`min-h-[38px] truncate rounded-md px-1.5 text-[11px] font-semibold transition whitespace-nowrap tabular-nums sm:px-3 sm:text-xs ${
                              employmentFilter === tab.key
                                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <select
                          aria-label="Filter dusun"
                          value={employmentDusun}
                          onChange={(e) =>
                            setEmploymentDusun(e.target.value as 'Semua' | DusunName)
                          }
                          className="bi-input min-h-[40px] w-full px-3 text-xs font-semibold sm:w-auto"
                        >
                          <option value="Semua">Semua Dusun</option>
                          {DUSUN_LIST.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>

                        <div className="relative w-full sm:w-auto sm:min-w-[220px]">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                          <input
                            type="search"
                            value={employmentSearch}
                            onChange={(e) => setEmploymentSearch(e.target.value)}
                            placeholder="Cari nama, keahlian, pekerjaan..."
                            className="bi-input w-full min-h-[40px] pl-8 pr-3 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Responsive Data Table (Desktop) & List (Mobile) */}
                    {filteredEmploymentWorkers.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[var(--border-hairline)] p-6 text-center">
                        <p className="text-sm text-[var(--ink-secondary)]">
                          Tidak ada warga {desaTypeLabel} {villageScope.desa} yang sesuai
                          filter status kerja ini.
                        </p>
                        {(employmentFilter !== 'Semua' ||
                          employmentDusun !== 'Semua' ||
                          employmentSearch.trim() !== '') && (
                          <button
                            type="button"
                            onClick={() => {
                              setEmploymentFilter('Semua');
                              setEmploymentDusun('Semua');
                              setEmploymentSearch('');
                            }}
                            className="bi-btn-secondary mt-3 inline-flex min-h-[38px] items-center px-3.5 text-xs"
                          >
                            Tampilkan Semua Warga
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-[var(--border-hairline)] text-xs font-semibold text-[var(--ink-muted)]">
                                <th className="py-2.5 pr-4">Warga &amp; Wilayah</th>
                                <th className="py-2.5 pr-4">Status Kerja</th>
                                <th className="py-2.5 pr-4">
                                  Pekerjaan / Keahlian Utama
                                </th>
                                <th className="py-2.5 pr-4 text-right">Riwayat</th>
                                <th className="py-2.5 text-right">Kontak</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-hairline)]">
                              {filteredEmploymentWorkers.map((w) => {
                                const isWorkingNow =
                                  w.availabilityStatus === 'SEDANG BEKERJA';
                                const activeApp = activeJobAppByWorker.get(w.workerId);
                                const waNum = normalizeWhatsapp(
                                  workerSecrets[w.workerId]?.whatsappNumber || '',
                                );
                                return (
                                  <tr
                                    key={w.workerId}
                                    className="align-middle hover:bg-[var(--surface-subtle)]/70"
                                  >
                                    <td className="py-3 pr-4">
                                      <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                        {w.fullName}
                                      </p>
                                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                        {w.dusun} · {w.rtRw} · {w.verificationStatus}
                                      </p>
                                    </td>
                                    <td className="py-3 pr-4 whitespace-nowrap">
                                      {isWorkingNow ? (
                                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#16A34A]">
                                          <Briefcase className="h-3.5 w-3.5 shrink-0" />
                                          <span>Sedang Bekerja</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#D97706]">
                                          <Clock className="h-3.5 w-3.5 shrink-0" />
                                          <span>Menganggur · Siap Kerja</span>
                                        </span>
                                      )}
                                    </td>
                                    <td className="max-w-xs py-3 pr-4">
                                      {isWorkingNow ? (
                                        <>
                                          <p className="font-semibold text-[var(--ink-primary)]">
                                            {activeApp
                                              ? `${activeApp.jobTitle} (${activeApp.employerName})`
                                              : inferOccupationCategory(w)}
                                          </p>
                                          <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                                            {w.skills.length > 0
                                              ? w.skills.join(', ')
                                              : w.experienceNote || '-'}
                                          </p>
                                        </>
                                      ) : (
                                        <>
                                          <p className="font-semibold text-[var(--ink-primary)]">
                                            {w.occupationCategory || 'Belum/Tidak Bekerja'}
                                          </p>
                                          <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                                            {w.skills.length > 0
                                              ? w.skills.join(', ')
                                              : 'Belum mencantumkan keahlian'}
                                          </p>
                                        </>
                                      )}
                                    </td>
                                    <td className="py-3 pr-4 text-right font-mono whitespace-nowrap tabular-nums">
                                      <span className="font-semibold text-[var(--ink-primary)]">
                                        {w.completedJobsCount} selesai
                                      </span>
                                      <p className="text-xs text-[var(--ink-muted)]">
                                        {w.thumbsUpCount} jempol
                                      </p>
                                    </td>
                                    <td className="py-3 text-right whitespace-nowrap">
                                      {waNum ? (
                                        <a
                                          href={buildWaLink(
                                            waNum,
                                            `Halo ${w.fullName}, ini Admin ${desaTypeLabel} ${villageScope.desa} (${adminName}) dari SIDAKERJA.`,
                                          )}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 text-xs font-semibold text-white hover:bg-[#15803D]"
                                        >
                                          <MessageCircle className="h-3.5 w-3.5" />
                                          <span>Hubungi</span>
                                        </a>
                                      ) : (
                                        <span className="text-[var(--ink-muted)]">-</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div className="divide-y divide-[var(--border-hairline)] md:hidden">
                          {filteredEmploymentWorkers.map((w) => {
                            const isWorkingNow =
                              w.availabilityStatus === 'SEDANG BEKERJA';
                            const activeApp = activeJobAppByWorker.get(w.workerId);
                            const waNum = normalizeWhatsapp(
                              workerSecrets[w.workerId]?.whatsappNumber || '',
                            );
                            return (
                              <article key={w.workerId} className="space-y-2 py-3.5">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                      {w.fullName}
                                    </h3>
                                    <p className="text-xs text-[var(--ink-muted)]">
                                      {w.dusun} · {w.rtRw}
                                    </p>
                                  </div>
                                  {isWorkingNow ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                                      <Briefcase className="h-3.5 w-3.5 shrink-0" />
                                      <span>Bekerja</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706]">
                                      <Clock className="h-3.5 w-3.5 shrink-0" />
                                      <span>Menganggur</span>
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-medium text-[var(--ink-primary)]">
                                  {isWorkingNow
                                    ? activeApp
                                      ? `${activeApp.jobTitle} · ${activeApp.employerName}`
                                      : inferOccupationCategory(w)
                                    : `${w.occupationCategory || 'Belum/Tidak Bekerja'}${
                                        w.skills.length > 0
                                          ? ` · ${w.skills.slice(0, 3).join(', ')}`
                                          : ''
                                      }`}
                                </p>
                                <div className="flex items-center justify-between gap-2 pt-1">
                                  <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                                    {w.completedJobsCount} selesai · {w.verificationStatus}
                                  </span>
                                  {waNum && (
                                    <a
                                      href={buildWaLink(
                                        waNum,
                                        `Halo ${w.fullName}, ini Admin ${desaTypeLabel} ${villageScope.desa} dari SIDAKERJA.`,
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-xs font-semibold text-white"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                      <span>WhatsApp</span>
                                    </a>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </section>

                  {/* Conversion Funnel: Penyerapan Tenaga Kerja Desa */}
                  <section className="bi-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                      <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                        Funnel Penyerapan Tenaga Kerja Desa {villageScope.desa}
                      </h2>
                      <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
                    </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {villageFunnel.map((stage, idx) => (
                    <div key={stage.label} className="bi-panel p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {stage.label}
                        </span>
                        <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                          {stage.count} orang{' '}
                          <span className="text-[var(--accent)]">({stage.pct}%)</span>
                        </span>
                      </div>
                      <div className="mt-2 h-2.5 w-full overflow-hidden rounded bg-[var(--surface-card)]">
                        <div
                          className={`bi-funnel-fill h-full rounded ${stage.color}`}
                          style={{
                            width: `${stage.count > 0 ? Math.max(8, stage.pct) : 0}%`,
                            animationDelay: `${idx * 80}ms`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Row 1 Charts: Donut Composition & Sector Distribution */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="bi-card p-5 lg:col-span-5">
                  <div className="border-b border-[var(--border-hairline)] pb-3">
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Komposisi Status Ketenagakerjaan
                    </h2>
                  </div>

                  <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
                    <div className="relative h-36 w-36 shrink-0">
                      <svg
                        viewBox="0 0 132 132"
                        className="h-full w-full -rotate-90"
                        role="img"
                        aria-label="Diagram donat komposisi status ketenagakerjaan"
                      >
                        <circle
                          cx="66"
                          cy="66"
                          r={statusComposition.radius}
                          fill="transparent"
                          stroke="var(--surface-subtle)"
                          strokeWidth="18"
                        />
                        {statusComposition.segments.map((seg) =>
                          seg.length > 0 ? (
                            <circle
                              key={seg.label}
                              cx="66"
                              cy="66"
                              r={statusComposition.radius}
                              fill="transparent"
                              stroke={seg.color}
                              strokeWidth="18"
                              strokeDasharray={`${seg.length} ${statusComposition.circumference}`}
                              strokeDashoffset={-seg.offset}
                            />
                          ) : null,
                        )}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="font-mono text-xl font-bold text-[var(--ink-primary)] tabular-nums">
                          {statusComposition.totalCount}
                        </span>
                        <span className="text-xs text-[var(--ink-muted)]">
                          Total Akun
                        </span>
                      </div>
                    </div>

                    <div className="w-full space-y-2.5">
                      {statusComposition.segments.map((seg) => (
                        <div
                          key={seg.label}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="flex items-center gap-2 text-[var(--ink-secondary)]">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-xs"
                              style={{backgroundColor: seg.color}}
                            />
                            <span>{seg.label}</span>
                          </span>
                          <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                            {seg.count} ({seg.pct}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="bi-card p-5 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Statistik Bidang Keahlian &amp; Lowongan
                    </h2>
                    <div className="flex items-center gap-4 text-xs font-medium text-[var(--ink-secondary)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-[var(--accent)]" />
                        <span>Tenaga Warga</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-xs bg-[#D97706]" />
                        <span>Lowongan Aktif</span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    {sectorDistribution.map((row) => (
                      <div key={row.category} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--ink-primary)]">
                            {row.category}
                          </span>
                          <span className="font-mono text-[var(--ink-secondary)] tabular-nums">
                            {row.workerCount} warga · {row.jobCount} lowongan
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="h-2 w-full overflow-hidden rounded bg-[var(--surface-subtle)]">
                            <div
                              className="h-full rounded bg-[var(--accent)] transition-all"
                              style={{width: `${row.workerPct}%`}}
                            />
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded bg-[var(--surface-subtle)]">
                            <div
                              className="h-full rounded bg-[#D97706] transition-all"
                              style={{width: `${row.jobPct}%`}}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
                </>
              )}

              {statSubView === 'detail' && (
                <>
                  {/* Row 2 Charts: Dusun Cohort Horizontal Rows & Wage Averages (No 3-col layout) */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <section className="bi-card p-5 lg:col-span-7">
                      <div className="border-b border-[var(--border-hairline)] pb-3">
                        <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                          Analisis Kohort Tenaga Kerja per Dusun
                        </h2>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {isSijenggung
                            ? `${SIJENGGUNG_WILAYAH.totalPopulation.toLocaleString('id-ID')} jiwa · ${SIJENGGUNG_WILAYAH.totalKk} KK`
                            : `${desaTypeLabel} ${villageScope.desa}`}
                        </p>
                      </div>

                  <div className="mt-4 space-y-3">
                    {dusunComparison.map((d) => (
                      <div key={d.dusun} className="bi-panel p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                              {d.dusun}
                            </p>
                            <p className="text-xs text-[var(--ink-muted)]">
                              {d.hasMonograph
                                ? `Kadus ${d.kadusName} · ${d.population} jiwa (${d.households} KK)`
                                : `${d.totalRegistered} warga tercatat di ${desaTypeLabel} ${villageScope.desa}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                            <span className="font-semibold text-[var(--accent)]">
                              {d.ready} Siap
                            </span>
                            <span className="font-semibold text-[#D97706]">
                              {d.working} Kerja
                            </span>
                            <span className="font-semibold text-[#16A34A]">
                              {d.mitraCount} Mitra
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 space-y-1.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="w-28 shrink-0 text-[var(--ink-muted)]">
                              Siap Kerja
                            </span>
                            <div className="h-2 flex-1 overflow-hidden rounded bg-[var(--surface-card)]">
                              <div
                                className="h-full rounded bg-[var(--accent)]"
                                style={{width: `${d.readyBarPct}%`}}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="w-28 shrink-0 text-[var(--ink-muted)]">
                              Sedang Bekerja
                            </span>
                            <div className="h-2 flex-1 overflow-hidden rounded bg-[var(--surface-card)]">
                              <div
                                className="h-full rounded bg-[#D97706]"
                                style={{width: `${d.workingBarPct}%`}}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="w-28 shrink-0 text-[var(--ink-muted)]">
                              Mitra Usaha
                            </span>
                            <div className="h-2 flex-1 overflow-hidden rounded bg-[var(--surface-card)]">
                              <div
                                className="h-full rounded bg-[#16A34A]"
                                style={{width: `${d.mitraBarPct}%`}}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bi-card p-5 lg:col-span-5">
                  <div className="border-b border-[var(--border-hairline)] pb-3">
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Statistik Sistem Kerja &amp; Upah
                    </h2>
                  </div>

                  <div className="mt-4 divide-y divide-[var(--border-hairline)]">
                    {wageAnalytics.map((row) => (
                      <div key={row.pref} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-bold text-[var(--ink-primary)]">
                            Sistem {row.pref}
                          </span>
                          <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                            {row.workersCount} akun · {row.jobsCount} lowongan
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                          <div className="bi-panel px-3 py-2">
                            <p className="text-xs text-[var(--ink-muted)]">
                              Rata-rata Harapan Warga
                            </p>
                            <p className="mt-0.5 font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                              {row.avgWorkerWage > 0
                                ? formatRupiah(row.avgWorkerWage)
                                : '-'}
                            </p>
                          </div>
                          <div className="rounded-lg border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3 py-2">
                            <p className="text-xs text-[var(--accent-ink)]">
                              Rata-rata Lowongan
                            </p>
                            <p className="mt-0.5 font-mono font-bold text-[var(--accent-ink)] tabular-nums">
                              {row.avgJobWage > 0 ? formatRupiah(row.avgJobWage) : '-'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Monografi vs Live Status Kerja Table */}
              <section className="bi-card p-5">
                <div className="flex flex-col gap-2 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Rekap Status Kerja {desaTypeLabel} {villageScope.desa}
                    </h2>
                    {isSijenggung && (
                      <p className="text-xs text-[var(--ink-muted)]">
                        Monografi {SIJENGGUNG_WILAYAH.totalPopulation.toLocaleString('id-ID')}{' '}
                        jiwa · {SIJENGGUNG_WILAYAH.totalKk} KK vs live SIDAKERJA
                      </p>
                    )}
                  </div>
                  {isSijenggung && (
                    <a
                      href={SIJENGGUNG_WILAYAH.smartDesaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline shrink-0"
                    >
                      <span>Sumber Monografi Desa</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        <th className="py-2 pr-3">Status Kerja Saat Ini</th>
                        <th className="py-2 pr-3">Kelompok</th>
                        {isSijenggung && (
                          <th className="py-2 pr-3 text-right">Monografi Desa</th>
                        )}
                        <th className="py-2 pr-3 text-right">Aktif SIDAKERJA</th>
                        <th className="w-36 py-2">Proporsi Live</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {currentWorkStatusComparison.map((row) => (
                        <tr
                          key={row.category}
                          className="hover:bg-[var(--surface-subtle)]/70"
                        >
                          <td className="py-2.5 pr-3 font-semibold text-[var(--ink-primary)]">
                            {row.category}
                          </td>
                          <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">
                            {row.group}
                          </td>
                          {isSijenggung && (
                            <td className="py-2.5 pr-3 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                              {row.populationCount.toLocaleString('id-ID')} ({row.sharePct}
                              %)
                            </td>
                          )}
                          <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums">
                            <span
                              className={
                                row.sidakerjaCount > 0
                                  ? 'text-[var(--accent)]'
                                  : 'text-[var(--ink-muted)]'
                              }
                            >
                              {row.sidakerjaCount} akun
                            </span>
                          </td>
                          <td className="py-2.5">
                            <div className="h-2 w-full rounded bg-[var(--surface-subtle)]">
                              <div
                                className="h-full rounded bg-[var(--accent)]"
                                style={{
                                  width: `${row.sidakerjaCount > 0 ? row.barPct : 0}%`,
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
                  {(() => {
                    const kecBps = BANJARNEGARA_KECAMATAN_BPS[villageScope.kecamatanId];
                    return isKecBanjarmangu ? (
                      <div className="bi-panel p-3.5 text-xs">
                        <p className="font-semibold text-[var(--ink-primary)]">
                          Disnaker &amp; BPS Kec. {DISNAKER_BANJARMANGU_SUMMARY.kecamatan}
                        </p>
                        <p className="mt-1 text-[var(--ink-secondary)]">
                          Pendaftar Disnaker:{' '}
                          <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                            {DISNAKER_BANJARMANGU_SUMMARY.pendaftar2022} orang
                          </strong>{' '}
                          (Penempatan:{' '}
                          <strong className="font-mono text-[#16A34A] tabular-nums">
                            {DISNAKER_BANJARMANGU_SUMMARY.placementRatePct}%
                          </strong>
                          ) · Penduduk Kec. BPS:{' '}
                          <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                            {(kecBps?.population ?? 47839).toLocaleString('id-ID')} jiwa
                          </strong>
                        </p>
                      </div>
                    ) : (
                      <div className="bi-panel p-3.5 text-xs">
                        <p className="font-semibold text-[var(--ink-primary)]">
                          Referensi BPS Kec. {villageScope.kecamatan} (3304)
                        </p>
                        <p className="mt-1 text-[var(--ink-secondary)]">
                          Penduduk:{' '}
                          <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                            {(kecBps?.population ?? 0).toLocaleString('id-ID')} jiwa
                          </strong>{' '}
                          · Est. Angkatan Kerja:{' '}
                          <strong className="font-mono text-[var(--accent)] tabular-nums">
                            {(kecBps?.estLaborForce ?? 0).toLocaleString('id-ID')}
                          </strong>{' '}
                          · Est. Pengangguran:{' '}
                          <strong className="font-mono text-[#D97706] tabular-nums">
                            {(kecBps?.estUnemployed ?? 0).toLocaleString('id-ID')}
                          </strong>
                        </p>
                      </div>
                    );
                  })()}
                  <div className="bi-panel p-3.5 text-xs">
                    <p className="font-semibold text-[var(--ink-primary)]">
                      Acuan BPS &amp; OpenData Kab. Banjarnegara (3304)
                    </p>
                    <p className="mt-1 text-[var(--ink-secondary)]">
                      UMK 2026:{' '}
                      <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                        {formatRupiah(BANJARNEGARA_MACRO_STATS.umk2026)}
                      </strong>{' '}
                      · TPT BPS:{' '}
                      <strong className="font-mono text-[var(--accent)] tabular-nums">
                        {BANJARNEGARA_MACRO_STATS.tptPct}%
                      </strong>{' '}
                      (turun dari {BANJARNEGARA_MACRO_STATS.tptPrevPct}%) · TPAK{' '}
                      <strong className="font-mono text-[#16A34A] tabular-nums">
                        {BANJARNEGARA_MACRO_STATS.tpakPct}%
                      </strong>
                    </p>
                  </div>
                </div>
              </section>
                </>
              )}
            </div>
          )}

          {/* TAB 2: DATA WARGA & MITRA */}
          {adminTab === 'masyarakat' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
                <div className="relative lg:col-span-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="search"
                    value={citizenSearch}
                    onChange={(e) => setCitizenSearch(e.target.value)}
                    placeholder="Cari nama warga, keahlian, atau usaha..."
                    className="bi-input w-full min-h-[44px] pl-9 pr-3 text-sm"
                  />
                </div>

                <select
                  value={citizenDusun}
                  onChange={(e) => setCitizenDusun(e.target.value as 'Semua' | DusunName)}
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
                  value={citizenStatus}
                  onChange={(e) =>
                    setCitizenStatus(e.target.value as 'Semua' | AvailabilityStatus)
                  }
                  className="bi-input min-h-[44px] px-3 text-xs font-semibold"
                >
                  <option value="Semua">Semua Status</option>
                  <option value="SIAP KERJA">Siap Kerja</option>
                  <option value="SEDANG BEKERJA">Sedang Bekerja</option>
                </select>

                <select
                  value={citizenOcc}
                  onChange={(e) =>
                    setCitizenOcc(e.target.value as 'Semua' | SmartDesaOccupationCategory)
                  }
                  className="bi-input min-h-[44px] px-3 text-xs font-semibold"
                >
                  <option value="Semua">Semua Status Kerja Saat Ini</option>
                  {CURRENT_WORK_STATUS_OPTIONS.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={citizenWorkType}
                    onChange={(e) =>
                      setCitizenWorkType(e.target.value as 'Semua' | WagePreference)
                    }
                    className="bi-input min-h-[44px] px-2.5 text-xs font-semibold"
                  >
                    <option value="Semua">Sistem</option>
                    <option value="Harian">Harian</option>
                    <option value="Tetap">Tetap</option>
                    <option value="Borongan">Borongan</option>
                  </select>

                  <select
                    value={citizenIntent}
                    onChange={(e) =>
                      setCitizenIntent(e.target.value as 'Semua' | AccountIntent)
                    }
                    className="bi-input min-h-[44px] px-2.5 text-xs font-semibold"
                  >
                    <option value="Semua">Peran</option>
                    <option value="pencari_kerja">Warga</option>
                    <option value="pencari_tenaga">Mitra</option>
                  </select>
                </div>
              </div>

              {filteredCitizens.length === 0 ? (
                <div className="bi-card p-8 text-center text-sm text-[var(--ink-secondary)]">
                  Tidak ada data warga Desa {villageScope.desa} yang sesuai filter
                  pencarian.
                </div>
              ) : (
                <>
                  <div className="bi-card hidden overflow-x-auto lg:block">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          <th className="px-4 py-3">Warga / Mitra &amp; Alamat</th>
                          <th className="px-4 py-3">Peran &amp; Status Kerja</th>
                          <th className="px-4 py-3">Ketersediaan</th>
                          <th className="px-4 py-3">Keahlian / Usaha</th>
                          <th className="px-4 py-3 text-right">Estimasi Upah</th>
                          <th className="px-4 py-3 text-right">WhatsApp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {filteredCitizens.map((w) => {
                          const sec = workerSecrets[w.workerId];
                          const isMitra = w.accountIntent === 'pencari_tenaga';
                          return (
                            <tr
                              key={w.workerId}
                              className="align-top hover:bg-[var(--surface-subtle)]/70"
                            >
                              <td className="px-4 py-3">
                                <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                  {w.fullName}
                                </p>
                                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                                  {w.dusun} · {w.rtRw}
                                </p>
                                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                  {isMitra
                                    ? w.businessAddress || w.fullAddress || '-'
                                    : w.fullAddress || '-'}
                                </p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <p className="font-semibold text-[var(--ink-primary)]">
                                  {intentLabel(w)}
                                </p>
                                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                                  {inferOccupationCategory(w)}
                                </p>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span
                                  className={`font-semibold ${
                                    isMitra
                                      ? 'text-[var(--ink-primary)]'
                                      : w.availabilityStatus === 'SEDANG BEKERJA'
                                        ? 'text-[#D97706]'
                                        : 'text-[var(--accent)]'
                                  }`}
                                >
                                  {isMitra
                                    ? 'Mitra Aktif'
                                    : w.availabilityStatus === 'SEDANG BEKERJA'
                                      ? 'Sedang Bekerja'
                                      : 'Siap Kerja'}
                                </span>
                                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                                  {w.verificationStatus}
                                </p>
                              </td>
                              <td className="max-w-xs px-4 py-3">
                                {isMitra ? (
                                  <p className="text-[var(--ink-primary)]">
                                    <strong>{w.businessType || '-'}</strong>
                                    {w.neededJobTitle
                                      ? ` · Butuh: ${w.neededJobTitle}`
                                      : ''}
                                  </p>
                                ) : (
                                  <p className="text-[var(--ink-secondary)]">
                                    {w.skills.length > 0 ? w.skills.join(', ') : '-'}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <p className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                                  {formatRupiah(w.expectedWage)}
                                </p>
                                <p className="text-xs text-[var(--ink-muted)]">
                                  {w.wagePreference}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                {normalizeWhatsapp(sec?.whatsappNumber || '') ? (
                                  <a
                                    href={buildWaLink(
                                      normalizeWhatsapp(sec.whatsappNumber),
                                      `Halo ${w.fullName}, ini Admin Pemerintah Desa ${villageScope.desa} (${adminName}) dari SIDAKERJA.`,
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 text-xs font-semibold text-white hover:bg-[#15803D]"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    <span>Hubungi</span>
                                  </a>
                                ) : (
                                  <span className="text-[var(--ink-muted)]">-</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card List */}
                  <div className="space-y-3 lg:hidden">
                    {filteredCitizens.map((w) => {
                      const sec = workerSecrets[w.workerId];
                      const isMitra = w.accountIntent === 'pencari_tenaga';
                      return (
                        <article key={w.workerId} className="bi-card p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                {w.fullName}
                              </h3>
                              <p className="text-xs text-[var(--ink-muted)]">
                                {intentLabel(w)} · {inferOccupationCategory(w)} ·{' '}
                                {w.dusun}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                              {formatRupiah(w.expectedWage)}
                            </span>
                          </div>
                          <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                            {isMitra
                              ? `${w.businessType} · Butuh: ${w.neededJobTitle || '-'}`
                              : w.skills.join(', ')}
                          </p>
                          {normalizeWhatsapp(sec?.whatsappNumber || '') && (
                            <div className="mt-3 flex justify-end">
                              <a
                                href={buildWaLink(
                                  normalizeWhatsapp(sec.whatsappNumber),
                                  `Halo ${w.fullName}, ini Admin Desa ${villageScope.desa} dari SIDAKERJA.`,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-xs font-semibold text-white"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: VERIFIKASI & WARGA SENIOR */}
          {adminTab === 'verifikasi' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="bi-card p-5">
                  <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                    Antrean Verifikasi Desa {villageScope.desa} ({stats.pendingList.length})
                  </h2>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Periksa kesesuaian alamat dusun dan RT/RW warga sebelum disetujui.
                  </p>

                  {stats.pendingList.length === 0 ? (
                    <div className="bi-panel mt-4 p-6 text-center text-sm text-[var(--ink-secondary)]">
                      Semua akun warga Desa {villageScope.desa} sudah terverifikasi.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {stats.pendingList.map((w) => {
                        const sec = workerSecrets[w.workerId];
                        return (
                          <div key={w.workerId} className="bi-panel p-4">
                            <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                              {w.fullName}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                              {w.dusun} ({w.rtRw}) · {inferOccupationCategory(w)}
                            </p>
                            {sec && (
                              <p className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                                NIK: {sec.nikMasked} · WA: {sec.whatsappNumber}
                              </p>
                            )}
                            <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                              Keahlian: {w.skills.join(', ') || w.businessType || '-'}
                            </p>
                            <div className="mt-3 flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyId === w.workerId}
                                onClick={() => handleVerify(w, 'Terverifikasi')}
                                className="bi-btn-primary inline-flex flex-1 min-h-[38px] items-center justify-center gap-1.5 px-3 text-xs"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Setujui</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyId === w.workerId}
                                onClick={() => handleVerify(w, 'Ditolak')}
                                className="bi-btn-secondary inline-flex min-h-[38px] items-center justify-center gap-1 px-3 text-xs"
                              >
                                <XCircle className="h-3.5 w-3.5 text-[#DC2626]" />
                                <span>Tolak</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleCreateSenior}
                  className="bi-card space-y-4 p-5 sm:p-6"
                >
                  <div className="flex items-start gap-2.5 border-b border-[var(--border-hairline)] pb-3">
                    <UserPlus className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                    <div>
                      <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                        Daftarkan Warga Senior / Tanpa HP
                      </h2>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Terverifikasi otomatis dan terhubung ke WhatsApp pendamping RT/Kadus.
                      </p>
                    </div>
                  </div>

                  {seniorMsg && (
                    <div
                      className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                        seniorIsError
                          ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]'
                          : 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]'
                      }`}
                    >
                      {seniorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Nama Lengkap Warga Senior
                      </label>
                      <input
                        type="text"
                        required
                        value={seniorName}
                        onChange={(e) => setSeniorName(e.target.value)}
                        placeholder="Contoh: Mbah Tarmin"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        NIK 16 Digit
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={16}
                        required
                        value={seniorNik}
                        onChange={(e) => setSeniorNik(e.target.value.replace(/\D/g, ''))}
                        placeholder="3304..."
                        className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Dusun
                      </label>
                      <select
                        value={seniorDusun}
                        onChange={(e) => setSeniorDusun(e.target.value as DusunName)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      >
                        {DUSUN_LIST.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        RT / RW
                      </label>
                      <input
                        type="text"
                        required
                        value={seniorRtRw}
                        onChange={(e) => setSeniorRtRw(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Tahun Lahir
                      </label>
                      <input
                        type="number"
                        min={1930}
                        max={1990}
                        value={seniorBirthYear}
                        onChange={(e) => setSeniorBirthYear(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Status Kerja Saat Ini
                      </label>
                      <select
                        value={seniorOcc}
                        onChange={(e) =>
                          setSeniorOcc(e.target.value as SmartDesaOccupationCategory)
                        }
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      >
                        {CURRENT_WORK_STATUS_OPTIONS.map((occ) => (
                          <option key={occ} value={occ}>
                            {occ}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Alamat Rumah
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={seniorAddress}
                        onChange={(e) => setSeniorAddress(e.target.value)}
                        placeholder="Contoh: Area Persawahan Dusun 3"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Nama Pendamping / Kadus / Ketua RT
                      </label>
                      <input
                        type="text"
                        required
                        value={companionLabel}
                        onChange={(e) => setCompanionLabel(e.target.value)}
                        placeholder="Contoh: Kadus 1 / Sekdes"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        No. WhatsApp Pendamping
                      </label>
                      <input
                        type="tel"
                        required
                        value={companionPhone}
                        onChange={(e) => setCompanionPhone(e.target.value)}
                        placeholder="0813..."
                        className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Bidang Utama
                      </label>
                      <select
                        value={seniorCategory}
                        onChange={(e) => setSeniorCategory(e.target.value as SkillCategory)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      >
                        {CATEGORY_LIST.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Keahlian Praktis
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={200}
                        value={seniorSkillsText}
                        onChange={(e) => setSeniorSkillsText(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Sistem Kerja
                      </label>
                      <select
                        value={seniorWagePref}
                        onChange={(e) =>
                          setSeniorWagePref(e.target.value as WagePreference)
                        }
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      >
                        <option value="Harian">Harian</option>
                        <option value="Borongan">Borongan</option>
                        <option value="Tetap">Tetap</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Perkiraan Upah (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={seniorWage}
                        onChange={(e) => setSeniorWage(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Catatan Kemampuan (Opsional)
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={seniorNote}
                      onChange={(e) => setSeniorNote(e.target.value)}
                      placeholder="Contoh: Terbiasa membersihkan kebun salak dan merawat kambing"
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingSenior}
                    className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 text-sm disabled:opacity-60"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>
                      {savingSenior
                        ? 'Menyimpan Warga Senior...'
                        : 'Simpan & Verifikasi Warga Senior'}
                    </span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 4: HUBUNGI SUPERADMIN VIA WHATSAPP */}
          {adminTab === 'whatsapp' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="bi-card space-y-4 p-5 sm:p-6 lg:col-span-5">
                <div className="border-b border-[var(--border-hairline)] pb-3">
                  <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                    Kontak Resmi Superadmin
                  </h2>
                </div>

                <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3] p-4 dark:border-[#14532D] dark:bg-[#052E16]/40">
                  <p className="text-xs font-semibold text-[#15803D] dark:text-[#86EFAC]">
                    {superadminName}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                    {formattedSuperadminPhone}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    Pilih Topik Cepat
                  </p>
                  <div className="space-y-2">
                    {[
                      'Permintaan Token Admin Desa',
                      'Kendala Verifikasi Warga / NIK',
                      `Laporan Perkembangan Desa ${villageScope.desa}`,
                      'Permintaan Perubahan Data Wilayah / Sistem',
                    ].map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => handleSelectTopic(topic)}
                        className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                          waTopic === topic
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                            : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bi-card space-y-4 p-5 sm:p-6 lg:col-span-7">
                <div className="border-b border-[var(--border-hairline)] pb-3">
                  <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                    Pesan WhatsApp ke Superadmin
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Isi Pesan WhatsApp
                  </label>
                  <textarea
                    rows={9}
                    value={activeWaMessage}
                    onChange={(e) => setWaMessage(e.target.value)}
                    className="bi-input mt-1.5 w-full px-3.5 py-3 text-sm leading-relaxed"
                  />
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  {cleanSuperadminWa && (
                    <a
                      href={buildWaLink(cleanSuperadminWa, activeWaMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 text-sm font-semibold text-white transition hover:bg-[#15803D]"
                    >
                      <Send className="h-4 w-4" />
                      <span>Kirim Pesan via WhatsApp</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyWaMessage}
                    className="bi-btn-secondary inline-flex min-h-[46px] items-center justify-center gap-2 px-4 text-sm"
                  >
                    {copiedWaMsg ? (
                      <>
                        <Check className="h-4 w-4 text-[#16A34A]" />
                        <span className="text-[#16A34A]">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Salin Pesan</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

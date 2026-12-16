import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Camera,
  CheckCircle2,
  ChevronUp,
  Eye,
  KeyRound,
  LogIn,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Shield,
  ShieldCheck,
  Sun,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CATEGORY_LIST,
  CURRENT_WORK_STATUS_OPTIONS,
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  DEFAULT_SUPERADMIN_WHATSAPP,
  DUSUN_LIST,
  inferSkillCategories,
  parseManualSkills,
  type AccountIntent,
  type DusunName,
  type JobApplication,
  type JobListing,
  type SiteWebSettings,
  type SkillCategory,
  type SmartDesaOccupationCategory,
  type VillageAdminToken,
  type WagePreference,
  type WorkerProfile,
} from '../types/gawe';
import {SIJENGGUNG_DUSUN_STATS} from '../data/sijenggungData';
import {
  BANJARNEGARA_MACRO_STATS,
  BANJARNEGARA_VILLAGES,
  getKecamatanList,
  getVillagesByKecamatan,
} from '../data/banjarnegaraWilayah';
import {computeBanjarnegaraImpact} from '../lib/banjarnegaraImpact';
import {getDesaTypeLabel, normalizeRegionName} from '../lib/superadminStats';
import {
  DEFAULT_SITE_WEB_SETTINGS,
  DEMO_ACCOUNTS,
  type DemoRoleKey,
  type RegisterAccountInput,
  type RegisterAdminInput,
} from '../services/demoStore';
import type {AppTheme} from '../hooks/useTheme';
import {
  buildWaLink,
  compressImageUnder500KB,
  formatRupiah,
  normalizeWhatsapp,
} from '../lib/utils';
import {BanjarnegaraImpactMap} from './BanjarnegaraImpactMap';
import {DokumentasiView} from './DokumentasiView';
import {PWAInstallButton} from './PWAInstallButton';
import {PublicMapPageView} from './PublicMapPageView';
import {SidakerjaLogo} from './SidakerjaLogo';

interface Props {
  onLogin: (
    identifier: string,
    password: string,
    options?: {requireSuperadmin?: boolean},
  ) => void;
  onRegister: (input: RegisterAccountInput) => void;
  onRegisterAdmin: (input: RegisterAdminInput) => void;
  onQuickDemo: (role: DemoRoleKey) => void;
  onOpenJobDetail?: (job: JobListing) => void;
  loginFocusNonce?: number;
  superadminWhatsapp?: string;
  superadminUsername?: string;
  siteSettings?: SiteWebSettings;
  openJobsPreview?: JobListing[];
  allJobsPreview?: JobListing[];
  workersPreview?: WorkerProfile[];
  applicationsPreview?: JobApplication[];
  adminTokensPreview?: VillageAdminToken[];
  liveStats?: {
    openJobs: number;
    readyWorkers: number;
    mitraCount: number;
    totalTokens: number;
  };
  theme: AppTheme;
  onToggleTheme: () => void;
}

type NavSection =
  | 'dashboard'
  | 'peta'
  | 'panduan'
  | 'masuk'
  | 'daftar'
  | 'portal_admin';
type CitizenAuthTab = 'masuk' | 'daftar';
type AdminPortalTab = 'admin_masuk' | 'daftar_admin' | 'superadmin';

export const AuthGateView: React.FC<Props> = ({
  onLogin,
  onRegister,
  onRegisterAdmin,
  onQuickDemo,
  onOpenJobDetail,
  loginFocusNonce = 0,
  superadminWhatsapp = DEFAULT_SUPERADMIN_WHATSAPP,
  superadminUsername = 'superadmin',
  siteSettings = DEFAULT_SITE_WEB_SETTINGS,
  openJobsPreview = [],
  allJobsPreview,
  workersPreview = [],
  applicationsPreview = [],
  adminTokensPreview = [],
  liveStats,
  theme,
  onToggleTheme,
}) => {
  const [navSection, setNavSection] = useState<NavSection>('dashboard');
  const [adminPortalTab, setAdminPortalTab] = useState<AdminPortalTab>('admin_masuk');
  const [cornerMenuOpen, setCornerMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [authError, setAuthError] = useState('');

  // Public Job Filter State (Kabupaten Banjarnegara scope)
  const [jobSearch, setJobSearch] = useState('');
  const [jobCategoryFilter, setJobCategoryFilter] = useState<'Semua' | SkillCategory>('Semua');
  const [jobKecamatanFilter, setJobKecamatanFilter] = useState<string>('Semua');
  const [jobDesaFilter, setJobDesaFilter] = useState<string>('Semua');

  const loginInputRef = useRef<HTMLInputElement | null>(null);

  // Citizen Login State
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Admin Desa Login State
  const [adminLoginId, setAdminLoginId] = useState('');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');

  // Superadmin Login State
  const [superadminId, setSuperadminId] = useState('');
  const [superadminPassword, setSuperadminPassword] = useState('');

  // Citizen / Mitra Registration State (Full Kabupaten Banjarnegara 20 Kec / 278 Desa)
  const [accountIntent, setAccountIntent] = useState<AccountIntent>('pencari_kerja');
  const [fullName, setFullName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [password, setPassword] = useState('');
  const [citizenKecamatan, setCitizenKecamatan] = useState<string>(DEFAULT_KECAMATAN);
  const [citizenDesa, setCitizenDesa] = useState<string>(DEFAULT_DESA);
  const [dusun, setDusun] = useState<DusunName>('Dusun 1 (RW 001)');
  const [rtRw, setRtRw] = useState('RT 01 / RW 001');
  const [fullAddress, setFullAddress] = useState('');
  const [occupationCategory, setOccupationCategory] =
    useState<SmartDesaOccupationCategory>('Belum/Tidak Bekerja');
  const [skillsText, setSkillsText] = useState('');
  const [wagePreference, setWagePreference] = useState<WagePreference>('Harian');
  const [expectedWage, setExpectedWage] = useState('100000');
  const [profilePhoto, setProfilePhoto] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [neededJobTitle, setNeededJobTitle] = useState('');
  const [businessPhoto, setBusinessPhoto] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);

  // Admin Desa Registration State
  const kecamatanList = useMemo(() => getKecamatanList(), []);
  const [adminKecamatan, setAdminKecamatan] = useState<string>(DEFAULT_KECAMATAN);
  const [adminDesa, setAdminDesa] = useState<string>(DEFAULT_DESA);
  const [adminFullName, setAdminFullName] = useState('');
  const [adminJabatan, setAdminJabatan] = useState('Operator SID & Kaur Kesra');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminWhatsapp, setAdminWhatsapp] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminVillageCode, setAdminVillageCode] = useState('');

  const cleanSuperadminWa = useMemo(
    () => normalizeWhatsapp(superadminWhatsapp || DEFAULT_SUPERADMIN_WHATSAPP),
    [superadminWhatsapp],
  );

  const citizenDesaOptions = useMemo(
    () => getVillagesByKecamatan(citizenKecamatan),
    [citizenKecamatan],
  );

  const jobDesaFilterOptions = useMemo(
    () =>
      jobKecamatanFilter === 'Semua' ? [] : getVillagesByKecamatan(jobKecamatanFilter),
    [jobKecamatanFilter],
  );

  const isCitizenSijenggung = useMemo(
    () =>
      normalizeRegionName(citizenKecamatan) === normalizeRegionName(DEFAULT_KECAMATAN) &&
      normalizeRegionName(citizenDesa) === normalizeRegionName(DEFAULT_DESA),
    [citizenKecamatan, citizenDesa],
  );

  const rtOptionsForDusun = useMemo(() => {
    return (
      SIJENGGUNG_DUSUN_STATS.find((d) => d.dusun === dusun)?.rtList || [
        'RT 01 / RW 001',
      ]
    );
  }, [dusun]);

  const desaOptionsForAdmin = useMemo(
    () => getVillagesByKecamatan(adminKecamatan),
    [adminKecamatan],
  );

  const filteredPublicJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return openJobsPreview.filter((job) => {
      const jobKec = job.kecamatan || DEFAULT_KECAMATAN;
      const jobDes = job.desa || DEFAULT_DESA;
      if (jobCategoryFilter !== 'Semua' && job.category !== jobCategoryFilter) {
        return false;
      }
      if (
        jobKecamatanFilter !== 'Semua' &&
        normalizeRegionName(jobKec) !== normalizeRegionName(jobKecamatanFilter)
      ) {
        return false;
      }
      if (
        jobDesaFilter !== 'Semua' &&
        normalizeRegionName(jobDes) !== normalizeRegionName(jobDesaFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.employerName.toLowerCase().includes(q) ||
        job.businessType.toLowerCase().includes(q) ||
        jobKec.toLowerCase().includes(q) ||
        jobDes.toLowerCase().includes(q) ||
        job.dusun.toLowerCase().includes(q) ||
        job.skillsRequired.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [
    openJobsPreview,
    jobSearch,
    jobCategoryFilter,
    jobKecamatanFilter,
    jobDesaFilter,
  ]);

  const citizenDemoAccounts = useMemo(
    () => DEMO_ACCOUNTS.filter((a) => !a.isAdmin && !a.isSuperadmin),
    [],
  );

  const managementDemoAccounts = useMemo(
    () => DEMO_ACCOUNTS.filter((a) => a.isAdmin || a.isSuperadmin),
    [],
  );

  const banjarnegaraImpact = useMemo(
    () =>
      computeBanjarnegaraImpact(
        workersPreview,
        allJobsPreview || openJobsPreview,
        applicationsPreview,
        adminTokensPreview,
      ),
    [workersPreview, allJobsPreview, openJobsPreview, applicationsPreview, adminTokensPreview],
  );

  // Active villages cohort summary across Kabupaten Banjarnegara
  const activeVillageSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        kecamatan: string;
        desa: string;
        desaType: 'Desa' | 'Kelurahan';
        workerCount: number;
        jobCount: number;
      }
    >();

    for (const w of workersPreview) {
      const kec = (w.kecamatan || DEFAULT_KECAMATAN).trim();
      const desa = (w.desa || DEFAULT_DESA).trim();
      const key = `${normalizeRegionName(kec)}::${normalizeRegionName(desa)}`;
      const existing = map.get(key);
      if (existing) {
        existing.workerCount += 1;
      } else {
        map.set(key, {
          kecamatan: kec,
          desa,
          desaType: getDesaTypeLabel(kec, desa),
          workerCount: 1,
          jobCount: 0,
        });
      }
    }

    for (const j of openJobsPreview) {
      const kec = (j.kecamatan || DEFAULT_KECAMATAN).trim();
      const desa = (j.desa || DEFAULT_DESA).trim();
      const key = `${normalizeRegionName(kec)}::${normalizeRegionName(desa)}`;
      const existing = map.get(key);
      if (existing) {
        existing.jobCount += 1;
      } else {
        map.set(key, {
          kecamatan: kec,
          desa,
          desaType: getDesaTypeLabel(kec, desa),
          workerCount: 0,
          jobCount: 1,
        });
      }
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        b.workerCount + b.jobCount - (a.workerCount + a.jobCount) ||
        a.desa.localeCompare(b.desa, 'id'),
    );
  }, [workersPreview, openJobsPreview]);

  const switchSection = (section: NavSection) => {
    setNavSection(section);
    setAuthError('');
    setCornerMenuOpen(false);
    setMobileNavOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openAdminPortal = (tab: AdminPortalTab) => {
    setNavSection('portal_admin');
    setAdminPortalTab(tab);
    setAuthError('');
    setCornerMenuOpen(false);
    setMobileNavOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const focusCitizenLogin = () => {
    setNavSection('masuk');
    setAuthError('');
    setCornerMenuOpen(false);
    setMobileNavOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
    window.setTimeout(() => {
      loginInputRef.current?.focus();
    }, 80);
  };

  useEffect(() => {
    if (loginFocusNonce > 0) {
      focusCitizenLogin();
    }
  }, [loginFocusNonce]);

  const handleProfilePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setAuthError('');
    try {
      const compressed = await compressImageUnder500KB(file);
      setProfilePhoto(compressed);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal mengompres foto.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleBizPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setAuthError('');
    try {
      const compressed = await compressImageUnder500KB(file);
      setBusinessPhoto(compressed);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal mengompres foto.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      onLogin(loginId, loginPassword);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk.');
    }
  };

  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      onLogin(adminLoginId, adminLoginPassword);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk sebagai Admin Desa.');
    }
  };

  const handleSuperadminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      onLogin(superadminId, superadminPassword, {requireSuperadmin: true});
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk sebagai Superadmin.');
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (fullName.trim().length < 2) {
      setAuthError('Nama lengkap wajib diisi.');
      return;
    }
    if (whatsappNumber.replace(/\D/g, '').length < 8) {
      setAuthError('Nomor WhatsApp aktif wajib diisi minimal 8 digit.');
      return;
    }
    if (password.length < 4) {
      setAuthError('Kata sandi minimal 4 karakter.');
      return;
    }

    const parsedSkills = parseManualSkills(skillsText);
    if (accountIntent !== 'pencari_tenaga' && parsedSkills.length === 0) {
      setAuthError('Ketik minimal 1 keahlian Anda (contoh: Tukang batu, Las listrik).');
      return;
    }
    if (accountIntent === 'pencari_tenaga' && businessType.trim().length < 2) {
      setAuthError('Isi nama atau jenis usaha Anda sebagai Mitra.');
      return;
    }
    if (accountIntent === 'pencari_tenaga' && neededJobTitle.trim().length < 2) {
      setAuthError('Isi jenis pekerjaan yang dibutuhkan untuk usaha Anda.');
      return;
    }

    const derivedCategories =
      accountIntent === 'pencari_tenaga' ? [] : inferSkillCategories(parsedSkills);
    const autoUsername = fullName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 16);

    try {
      onRegister({
        accountIntent,
        fullName,
        username: autoUsername,
        whatsappNumber,
        password,
        kecamatan: citizenKecamatan || DEFAULT_KECAMATAN,
        desa: citizenDesa || DEFAULT_DESA,
        dusun,
        rtRw,
        fullAddress:
          fullAddress.trim() || `${dusun}, ${citizenDesa}, Kec. ${citizenKecamatan}`,
        birthYear: 1994,
        profilePhoto,
        occupationCategory:
          accountIntent === 'pencari_tenaga' ? 'Wiraswasta' : occupationCategory,
        skillCategories: derivedCategories,
        skills: accountIntent === 'pencari_tenaga' ? [] : parsedSkills,
        experienceNote: '',
        wagePreference,
        expectedWage: Number(expectedWage) || 100000,
        businessType: accountIntent === 'pencari_tenaga' ? businessType : '',
        businessAddress:
          accountIntent === 'pencari_tenaga'
            ? businessAddress.trim() ||
              `${dusun}, ${citizenDesa}, Kec. ${citizenKecamatan}`
            : '',
        businessPhoto: accountIntent === 'pencari_tenaga' ? businessPhoto : '',
        neededJobTitle: accountIntent === 'pencari_tenaga' ? neededJobTitle : '',
      });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal mendaftarkan akun.');
    }
  };

  const handleRegisterAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (adminFullName.trim().length < 2) {
      setAuthError('Nama lengkap Admin Desa wajib diisi.');
      return;
    }
    if (adminJabatan.trim().length < 2) {
      setAuthError('Jabatan perangkat desa wajib diisi.');
      return;
    }
    if (adminUsername.trim().replace(/\s+/g, '').length < 3) {
      setAuthError('Username Admin minimal 3 karakter tanpa spasi.');
      return;
    }
    if (adminWhatsapp.replace(/\D/g, '').length < 8) {
      setAuthError('Nomor WhatsApp aktif wajib diisi minimal 8 digit.');
      return;
    }
    if (adminPassword.length < 6) {
      setAuthError('Kata sandi Admin Desa minimal 6 karakter.');
      return;
    }
    if (adminPassword !== adminConfirmPassword) {
      setAuthError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (!adminVillageCode.trim()) {
      setAuthError(`Masukkan Token / Kode Desa untuk Desa ${adminDesa}.`);
      return;
    }

    try {
      onRegisterAdmin({
        fullName: adminFullName,
        jabatan: adminJabatan,
        username: adminUsername,
        whatsappNumber: adminWhatsapp,
        password: adminPassword,
        confirmPassword: adminConfirmPassword,
        kecamatan: adminKecamatan,
        desa: adminDesa,
        villageCode: adminVillageCode,
      });
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal mendaftarkan akun Admin Desa.',
      );
    }
  };

  const roleIcons: Record<DemoRoleKey, React.ReactNode> = {
    warga: <Users className="h-4 w-4 text-[var(--accent)]" />,
    mitra: <Building2 className="h-4 w-4 text-[var(--accent)]" />,
    admin: <UserCheck className="h-4 w-4 text-[var(--accent)]" />,
    superadmin: <ShieldCheck className="h-4 w-4 text-[var(--ink-primary)]" />,
  };

  // Reusable Citizen Login Form
  const renderCitizenLoginForm = () => (
    <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
      <div>
        <label className="block text-xs font-medium text-[var(--ink-secondary)]">
          Username atau No. WhatsApp
        </label>
        <input
          ref={loginInputRef}
          type="text"
          required
          value={loginId}
          onChange={(e) => setLoginId(e.target.value)}
          placeholder="Contoh: rudi, budimitra, atau 0813..."
          className="bi-input mt-1.5 w-full min-h-[44px] px-3.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--ink-secondary)]">
          Kata Sandi
        </label>
        <input
          type="password"
          required
          value={loginPassword}
          onChange={(e) => setLoginPassword(e.target.value)}
          placeholder="Masukkan kata sandi"
          className="bi-input mt-1.5 w-full min-h-[44px] px-3.5 text-sm"
        />
      </div>

      <button
        type="submit"
        className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 text-sm"
      >
        <LogIn className="h-4 w-4" />
        <span>Masuk ke SIDAKERJA</span>
      </button>

      <div className="border-t border-[var(--border-hairline)] pt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Akses Cepat Demo Warga &amp; Mitra
        </p>
        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {citizenDemoAccounts.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => onQuickDemo(preset.key)}
              className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-left transition hover:border-[var(--accent)]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                  {roleIcons[preset.key]}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[var(--ink-primary)]">
                    {preset.label}
                  </p>
                  <p className="truncate font-mono text-xs text-[var(--ink-muted)]">
                    @{preset.username} · {preset.password}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
            </button>
          ))}
        </div>
      </div>
    </form>
  );

  // Reusable Citizen Registration Form
  const renderCitizenRegisterForm = () => (
    <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4">
      <div>
        <label className="block text-xs font-semibold text-[var(--ink-primary)]">
          Daftar Sebagai
        </label>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setAccountIntent('pencari_kerja');
              setOccupationCategory('Belum/Tidak Bekerja');
            }}
            className={`min-h-[54px] rounded-lg border p-3 text-left transition ${
              accountIntent === 'pencari_kerja'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <p className="text-sm font-bold">Pencari Kerja</p>
            <p
              className={`mt-0.5 text-xs ${
                accountIntent === 'pencari_kerja'
                  ? 'text-white/90'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Lamar kerja di desa
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setAccountIntent('pencari_tenaga');
              setOccupationCategory('Wiraswasta');
            }}
            className={`min-h-[54px] rounded-lg border p-3 text-left transition ${
              accountIntent === 'pencari_tenaga'
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            <p className="text-sm font-bold">Mitra Usaha</p>
            <p
              className={`mt-0.5 text-xs ${
                accountIntent === 'pencari_tenaga'
                  ? 'text-white/90'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Pasang lowongan kerja
            </p>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Nama Lengkap
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Contoh: Rudi Hartono"
            className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            No. WhatsApp Aktif
          </label>
          <input
            type="tel"
            required
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            placeholder="0813..."
            className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Kecamatan (Kab. Banjarnegara)
          </label>
          <select
            value={citizenKecamatan}
            onChange={(e) => {
              const nextKec = e.target.value;
              setCitizenKecamatan(nextKec);
              const firstDesa =
                getVillagesByKecamatan(nextKec)[0]?.desaName || DEFAULT_DESA;
              setCitizenDesa(firstDesa);
            }}
            className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
          >
            {kecamatanList.map((k) => (
              <option key={k.kecamatanId} value={k.kecamatanName}>
                Kec. {k.kecamatanName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Desa / Kelurahan
          </label>
          <select
            value={citizenDesa}
            onChange={(e) => setCitizenDesa(e.target.value)}
            className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
          >
            {citizenDesaOptions.map((v) => (
              <option key={v.desaId} value={v.desaName}>
                {v.desaType} {v.desaName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Kata Sandi
          </label>
          <input
            type="password"
            required
            minLength={4}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 4 karakter"
            className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Dusun / Wilayah
          </label>
          <select
            value={dusun}
            onChange={(e) => {
              const nextDusun = e.target.value as DusunName;
              setDusun(nextDusun);
              if (isCitizenSijenggung) {
                const firstRt =
                  SIJENGGUNG_DUSUN_STATS.find((d) => d.dusun === nextDusun)?.rtList[0] ||
                  'RT 01 / RW 001';
                setRtRw(firstRt);
              }
            }}
            className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
          >
            {DUSUN_LIST.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            RT / RW
          </label>
          {isCitizenSijenggung ? (
            <select
              value={rtRw}
              onChange={(e) => setRtRw(e.target.value)}
              className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
            >
              {rtOptionsForDusun.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={rtRw}
              onChange={(e) => setRtRw(e.target.value)}
              placeholder="Contoh: RT 02 / RW 001"
              className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
            />
          )}
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)]">
            Patokan / Alamat Singkat
          </label>
          <input
            type="text"
            value={fullAddress}
            onChange={(e) => setFullAddress(e.target.value)}
            placeholder={`Opsional, misal dekat Balai ${getDesaTypeLabel(
              citizenKecamatan,
              citizenDesa,
            )} ${citizenDesa}`}
            className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
          />
        </div>
      </div>

      {accountIntent !== 'pencari_tenaga' ? (
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Keahlian yang Dimiliki
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Contoh: Tukang batu, Las listrik, Mengemudi"
              className="bi-input mt-1 w-full min-h-[44px] px-3.5 text-sm"
            />
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Ketik langsung keahlian Anda, pisahkan dengan tanda koma (,).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Sistem Kerja
              </label>
              <select
                value={wagePreference}
                onChange={(e) => setWagePreference(e.target.value as WagePreference)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              >
                <option value="Harian">Harian</option>
                <option value="Tetap">Tetap</option>
                <option value="Borongan">Borongan</option>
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
                value={expectedWage}
                onChange={(e) => setExpectedWage(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Status Kerja Saat Ini
              </label>
              <select
                value={occupationCategory}
                onChange={(e) =>
                  setOccupationCategory(e.target.value as SmartDesaOccupationCategory)
                }
                className="bi-input mt-1 w-full min-h-[42px] px-2.5 text-xs"
              >
                {CURRENT_WORK_STATUS_OPTIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bi-panel flex items-center justify-between gap-3 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {profilePhoto && (
                <img
                  src={profilePhoto}
                  alt="Foto diri"
                  className="h-10 w-10 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                />
              )}
              <span className="truncate text-xs text-[var(--ink-secondary)]">
                Foto Diri (Opsional)
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {profilePhoto && (
                <button
                  type="button"
                  onClick={() => setProfilePhoto('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <label className="bi-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-xs">
                <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {photoBusy ? 'Mengompres...' : profilePhoto ? 'Ganti' : 'Unggah'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  disabled={photoBusy}
                  onChange={handleProfilePhoto}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Nama Usaha / Jenis Usaha
              </label>
              <input
                type="text"
                required
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                placeholder="Misal: Kebun Salak, Katering"
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Pekerjaan yang Dibutuhkan
              </label>
              <input
                type="text"
                required
                value={neededJobTitle}
                onChange={(e) => setNeededJobTitle(e.target.value)}
                placeholder="Misal: Pemetik Salak, Tukang"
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
                value={wagePreference}
                onChange={(e) => setWagePreference(e.target.value as WagePreference)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              >
                <option value="Harian">Harian</option>
                <option value="Tetap">Tetap</option>
                <option value="Borongan">Borongan</option>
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
                value={expectedWage}
                onChange={(e) => setExpectedWage(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Alamat Tempat Usaha
            </label>
            <input
              type="text"
              value={businessAddress}
              onChange={(e) => setBusinessAddress(e.target.value)}
              placeholder={`Contoh: Dekat Balai ${getDesaTypeLabel(
                citizenKecamatan,
                citizenDesa,
              )} ${citizenDesa}`}
              className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
            />
          </div>

          <div className="bi-panel flex items-center justify-between gap-3 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {businessPhoto && (
                <img
                  src={businessPhoto}
                  alt="Foto tempat usaha"
                  className="h-10 w-14 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                />
              )}
              <span className="truncate text-xs text-[var(--ink-secondary)]">
                Foto Tempat Usaha (Opsional)
              </span>
            </div>
            <label className="bi-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-xs">
              <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {photoBusy ? 'Mengompres...' : businessPhoto ? 'Ganti' : 'Unggah'}
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                disabled={photoBusy}
                onChange={handleBizPhoto}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      <button
        type="submit"
        className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 text-sm"
      >
        <UserPlus className="h-4 w-4" />
        <span>
          {accountIntent === 'pencari_tenaga'
            ? 'Daftar sebagai Mitra Usaha'
            : 'Daftar sebagai Pencari Kerja'}
        </span>
      </button>
    </form>
  );

  // Reusable Citizen Auth Card
  const renderCitizenAuthCard = (
    activeTab: CitizenAuthTab,
    onTabChange: (t: CitizenAuthTab) => void,
  ) => (
    <section className="bi-card bi-enter min-w-0 p-4 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <SidakerjaLogo variant="auth" showWordmark={false} className="mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Portal Warga &amp; Mitra Usaha
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
              {activeTab === 'masuk' ? 'Masuk ke Akun Anda' : 'Daftar Warga / Mitra Desa'}
            </h2>
            <p className="mt-1 max-w-[60ch] text-xs leading-relaxed text-[var(--ink-secondary)]">
              {activeTab === 'masuk'
                ? 'Masuk menggunakan username atau nomor WhatsApp untuk melamar pekerjaan maupun mengelola lowongan usaha.'
                : 'Isi data singkat untuk mulai melamar kerja atau mencari tenaga kerja di seluruh Kabupaten Banjarnegara.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => switchSection('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Dashboard Utama</span>
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
        <button
          type="button"
          onClick={() => {
            onTabChange('masuk');
            setAuthError('');
          }}
          className={`min-h-[40px] truncate rounded-md px-2 text-[11px] font-semibold transition whitespace-nowrap sm:px-3 sm:text-xs ${
            activeTab === 'masuk'
              ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          Masuk Akun
        </button>
        <button
          type="button"
          onClick={() => {
            onTabChange('daftar');
            setAuthError('');
          }}
          className={`min-h-[40px] truncate rounded-md px-2 text-[11px] font-semibold transition whitespace-nowrap sm:px-3 sm:text-xs ${
            activeTab === 'daftar'
              ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          Daftar Warga &amp; Mitra
        </button>
      </div>

      {authError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]"
        >
          {authError}
        </div>
      )}

      {activeTab === 'masuk' ? renderCitizenLoginForm() : renderCitizenRegisterForm()}
    </section>
  );

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* Clean Top Sticky Header with adaptive Android/mobile layout */}
      <header className="sticky top-0 z-[100] w-full border-b border-[var(--border-hairline)] bg-[var(--surface-card)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-2 px-3 sm:h-16 sm:gap-6 sm:px-6">
          <button
            type="button"
            onClick={() => switchSection('dashboard')}
            className="flex min-w-0 shrink items-center text-left"
          >
            <SidakerjaLogo variant="navbar" subtitle="Kabupaten Banjarnegara" />
          </button>

          <nav
            aria-label="Navigasi utama portal publik"
            className="hidden items-center gap-6 text-xs font-semibold md:flex"
          >
            <button
              type="button"
              onClick={() => switchSection('dashboard')}
              className={`border-b-2 py-1 transition whitespace-nowrap shrink-0 ${
                navSection === 'dashboard'
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Beranda
            </button>
            <button
              type="button"
              onClick={() => switchSection('peta')}
              className={`border-b-2 py-1 transition whitespace-nowrap shrink-0 ${
                navSection === 'peta'
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Peta Sebaran
            </button>
            <button
              type="button"
              onClick={() => switchSection('panduan')}
              className={`inline-flex items-center gap-1.5 border-b-2 py-1 transition whitespace-nowrap shrink-0 ${
                navSection === 'panduan'
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Buku Panduan</span>
            </button>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <PWAInstallButton variant="compact" mobileIconOnly />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'
              }
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] transition hover:bg-[var(--surface-subtle)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#D97706]" />
              ) : (
                <Moon className="h-4 w-4 text-[var(--accent)]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => switchSection('daftar')}
              className={`hidden min-h-[38px] items-center gap-1.5 rounded-lg border-[1.5px] px-3 text-xs font-semibold transition whitespace-nowrap sm:inline-flex sm:px-3.5 ${
                navSection === 'daftar'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Daftar Warga</span>
            </button>
            <button
              type="button"
              onClick={focusCitizenLogin}
              className="bi-btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-2.5 text-xs whitespace-nowrap sm:px-3.5"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="sm:hidden">Masuk</span>
              <span className="hidden sm:inline">Masuk Akun</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              className={`inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border-[1.5px] transition md:hidden ${
                mobileNavOpen
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Android Navigation Drawer */}
        {mobileNavOpen && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-3 shadow-lg md:hidden">
            <nav aria-label="Menu navigasi seluler" className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => switchSection('dashboard')}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3.5 text-left text-sm font-semibold transition ${
                  navSection === 'dashboard'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Briefcase className="h-4 w-4 text-[var(--accent)]" />
                  <span>Beranda &amp; Lowongan</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => switchSection('peta')}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3.5 text-left text-sm font-semibold transition ${
                  navSection === 'peta'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <MapIcon className="h-4 w-4 text-[var(--accent)]" />
                  <span>Peta Sebaran Banjarmangu</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => switchSection('panduan')}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3.5 text-left text-sm font-semibold transition ${
                  navSection === 'panduan'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                  <span>Buku Panduan Lengkap</span>
                </span>
              </button>

              <div className="my-1 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-2.5 sm:hidden">
                <button
                  type="button"
                  onClick={() => switchSection('daftar')}
                  className="bi-btn-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-3 text-xs"
                >
                  <UserPlus className="h-4 w-4 text-[var(--accent)]" />
                  <span>Daftar Warga</span>
                </button>
                <button
                  type="button"
                  onClick={focusCitizenLogin}
                  className="bi-btn-primary inline-flex min-h-[42px] items-center justify-center gap-1.5 px-3 text-xs"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Masuk Akun</span>
                </button>
              </div>

              <div className="mt-1 grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-2.5">
                <button
                  type="button"
                  onClick={() => openAdminPortal('admin_masuk')}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Admin Desa</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAdminPortal('superadmin')}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 text-xs font-semibold text-[var(--ink-primary)]"
                >
                  <Shield className="h-3.5 w-3.5 text-[var(--ink-primary)]" />
                  <span>Superadmin</span>
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main
        className={`mx-auto flex w-full min-w-0 flex-1 flex-col justify-between px-3 py-5 sm:px-6 sm:py-8 ${
          navSection === 'peta' ? 'max-w-[1440px]' : 'max-w-[1280px]'
        }`}
      >
        {/* VIEW 1: DASHBOARD UTAMA (Pure Information + Analytics Funnel + Job Listings) */}
        {navSection === 'dashboard' && (
          <div className="min-w-0 space-y-8 sm:space-y-12">
            {/* Top Hero with Kabupaten Banjarnegara GeoJSON Map Backdrop */}
            <BanjarnegaraImpactMap
              variant="hero-backdrop"
              impact={banjarnegaraImpact}
              onOpenFullMap={() => switchSection('peta')}
              heroLeftContent={
                <>
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                      <span>{siteSettings.heroBadgeText}</span>
                    </p>
                    <h1 className="mt-3 font-display text-[clamp(1.65rem,5vw,2.65rem)] font-bold leading-[1.15] text-[var(--ink-primary)]">
                      {siteSettings.heroHeadline}
                    </h1>
                    <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                      {siteSettings.heroSubtitle}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                    <a
                      href="#bursa-lowongan"
                      className="bi-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-xs whitespace-nowrap sm:w-auto sm:px-5"
                    >
                      <Briefcase className="h-4 w-4 shrink-0" />
                      <span>Lihat Lowongan Terbuka ({openJobsPreview.length})</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => switchSection('daftar')}
                      className="bi-btn-secondary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-xs whitespace-nowrap sm:w-auto"
                    >
                      <UserPlus className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>Daftar Pencari Kerja / Mitra</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchSection('peta')}
                      className="bi-btn-secondary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-xs whitespace-nowrap sm:w-auto"
                    >
                      <MapIcon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>Peta Akurasi &amp; Sebaran Desa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchSection('panduan')}
                      className="bi-btn-secondary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-xs whitespace-nowrap sm:w-auto"
                    >
                      <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span>Buku Panduan</span>
                    </button>
                  </div>
                </>
              }
            />

            {/* Live KPI Strip (Skala Kabupaten Banjarnegara) */}
            <section
              aria-label="Ringkasan Data Ketenagakerjaan Kabupaten Banjarnegara"
              className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
            >
              <div className="bi-card bi-enter p-3.5 sm:p-5" style={{animationDelay: '60ms'}}>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-[var(--ink-secondary)]">
                    Lowongan Aktif
                  </p>
                  <Briefcase className="h-4 w-4 text-[var(--accent)]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums sm:text-3xl">
                  {liveStats?.openJobs ?? openJobsPreview.length}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {liveStats?.mitraCount ?? 0} mitra usaha terdaftar
                </p>
              </div>

              <div className="bi-card bi-enter p-3.5 sm:p-5" style={{animationDelay: '120ms'}}>
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-[var(--ink-secondary)]">
                    Menganggur / Siap Kerja
                  </p>
                  <Users className="h-4 w-4 shrink-0 text-[#D97706]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[#D97706] tabular-nums sm:text-3xl">
                  {banjarnegaraImpact.kabupaten.readyCount}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                  {banjarnegaraImpact.kabupaten.liveUnemploymentRatePct ?? 0}% dari pencari/pekerja
                </p>
              </div>

              <div className="bi-card bi-enter p-3.5 sm:p-5" style={{animationDelay: '180ms'}}>
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-[var(--ink-secondary)]">
                    Sudah Bekerja (Terserap)
                  </p>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[#16A34A] tabular-nums sm:text-3xl">
                  {banjarnegaraImpact.kabupaten.workingCount}
                </p>
                <p className="mt-1 text-xs text-[#16A34A] tabular-nums">
                  Serapan {banjarnegaraImpact.kabupaten.liveEmploymentRatePct ?? 0}% · Real-time
                </p>
              </div>

              <div className="bi-card bi-enter p-3.5 sm:p-5" style={{animationDelay: '240ms'}}>
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-[var(--ink-secondary)]">
                    Wilayah Terhubung
                  </p>
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums sm:text-3xl">
                  {BANJARNEGARA_VILLAGES.length}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  20 Kec · {activeVillageSummary.length} aktif
                </p>
              </div>
            </section>

            {/* Bursa Lowongan Kerja Terbuka Kab. Banjarnegara (Searchable & Filterable by Kecamatan & Desa) */}
            <section id="bursa-lowongan" className="space-y-4 scroll-mt-20">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <h2 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
                  Lowongan Kerja Terbuka
                </h2>
                <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
                  {filteredPublicJobs.length} dari {openJobsPreview.length} lowongan
                </span>
              </div>

              <div className="bi-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="search"
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="Cari posisi, keahlian, usaha, desa..."
                    className="bi-input w-full min-h-[42px] pl-10 pr-3.5 text-sm"
                  />
                </div>

                <select
                  value={jobKecamatanFilter}
                  onChange={(e) => {
                    setJobKecamatanFilter(e.target.value);
                    setJobDesaFilter('Semua');
                  }}
                  aria-label="Filter Kecamatan"
                  className="bi-input min-h-[42px] px-3.5 text-sm"
                >
                  <option value="Semua">Semua 20 Kecamatan</option>
                  {kecamatanList.map((k) => (
                    <option key={k.kecamatanId} value={k.kecamatanName}>
                      Kec. {k.kecamatanName}
                    </option>
                  ))}
                </select>

                <select
                  value={jobDesaFilter}
                  disabled={jobKecamatanFilter === 'Semua'}
                  onChange={(e) => setJobDesaFilter(e.target.value)}
                  aria-label="Filter Desa atau Kelurahan"
                  className="bi-input min-h-[42px] px-3.5 text-sm disabled:opacity-55"
                >
                  <option value="Semua">
                    {jobKecamatanFilter === 'Semua'
                      ? 'Pilih Kecamatan dahulu'
                      : `Semua Desa/Kel. (${jobDesaFilterOptions.length})`}
                  </option>
                  {jobDesaFilterOptions.map((v) => (
                    <option key={v.desaId} value={v.desaName}>
                      {v.desaType} {v.desaName}
                    </option>
                  ))}
                </select>

                <select
                  value={jobCategoryFilter}
                  onChange={(e) =>
                    setJobCategoryFilter(e.target.value as 'Semua' | SkillCategory)
                  }
                  aria-label="Filter Sektor Usaha"
                  className="bi-input min-h-[42px] px-3.5 text-sm"
                >
                  <option value="Semua">Semua Sektor Usaha</option>
                  {CATEGORY_LIST.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredPublicJobs.map((job, idx) => {
                  const jobKec = job.kecamatan || DEFAULT_KECAMATAN;
                  const jobDesa = job.desa || DEFAULT_DESA;
                  const jobDesaType = getDesaTypeLabel(jobKec, jobDesa);
                  return (
                    <article
                      key={job.jobId}
                      className="bi-card bi-hover-lift bi-enter flex flex-col justify-between p-5"
                      style={{animationDelay: `${Math.min(idx, 6) * 70}ms`}}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[var(--accent)]">
                              {job.category} · {job.workType}
                            </p>
                            <button
                              type="button"
                              onClick={() => onOpenJobDetail?.(job)}
                              className="mt-1 block text-left"
                            >
                              <h3 className="font-display text-base font-bold text-[var(--ink-primary)] transition hover:text-[var(--accent)]">
                                {job.title}
                              </h3>
                            </button>
                            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                              {job.employerName} · {jobDesaType} {jobDesa}, Kec. {jobKec}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                              {formatRupiah(job.wageEstimate)}
                            </p>
                            <p className="font-mono text-xs text-[var(--ink-muted)]">
                              /{job.wageUnit}
                            </p>
                          </div>
                        </div>

                        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {job.description}
                        </p>

                        {job.skillsRequired.length > 0 && (
                          <p className="mt-2.5 truncate text-xs text-[var(--ink-muted)]">
                            Keahlian: {job.skillsRequired.slice(0, 3).join(' · ')}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-hairline)] pt-3">
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                          <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                          <span>
                            {job.dusun} · {job.workersNeeded} orang
                          </span>
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenJobDetail?.(job)}
                            className="bi-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
                            <span>Lihat Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={focusCitizenLogin}
                            className="bi-btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            <span>Masuk &amp; Lamar</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredPublicJobs.length === 0 && (
                <div className="bi-card p-10 text-center">
                  <Briefcase className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
                  <p className="mt-3 text-sm font-semibold text-[var(--ink-primary)]">
                    Tidak ada lowongan yang sesuai pencarian.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setJobSearch('');
                      setJobCategoryFilter('Semua');
                      setJobKecamatanFilter('Semua');
                      setJobDesaFilter('Semua');
                    }}
                    className="mt-3 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    Tampilkan semua lowongan
                  </button>
                </div>
              )}
            </section>

            {/* Compact Alur & Ringkasan Wilayah Banjarnegara (BPS 3304 + OpenData) */}
            <section className="bi-card space-y-4 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                    Cara Menggunakan &amp; Acuan Data Ketenagakerjaan Banjarnegara
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {BANJARNEGARA_MACRO_STATS.totalPenduduk.toLocaleString('id-ID')} Penduduk ·{' '}
                    {BANJARNEGARA_MACRO_STATS.angkatanKerja.toLocaleString('id-ID')} Angkatan Kerja
                    (TPAK {BANJARNEGARA_MACRO_STATS.tpakPct}%) ·{' '}
                    {BANJARNEGARA_MACRO_STATS.pengangguranTerbuka.toLocaleString('id-ID')}{' '}
                    Pengangguran Terbuka (TPT {BANJARNEGARA_MACRO_STATS.tptPct}%) · UMK 2026{' '}
                    {formatRupiah(BANJARNEGARA_MACRO_STATS.umk2026)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => switchSection('panduan')}
                    className="bi-btn-secondary inline-flex min-h-[40px] shrink-0 items-center gap-2 px-4 text-xs whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                    <span>Baca Buku Panduan Lengkap</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchSection('daftar')}
                    className="bi-btn-primary inline-flex min-h-[40px] shrink-0 items-center gap-2 px-4 text-xs whitespace-nowrap"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Daftar Sekarang</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  {
                    step: '01',
                    title: 'Daftar Akun Warga / Mitra',
                    desc: 'Pencari kerja otomatis tercatat Siap Kerja hingga diterima bekerja.',
                  },
                  {
                    step: '02',
                    title: 'Lamar atau Pasang Lowongan',
                    desc: 'Saat lamaran diterima, status otomatis berubah menjadi Sedang Bekerja.',
                  },
                  {
                    step: '03',
                    title: 'Pantau Penurunan Pengangguran',
                    desc: 'Admin desa & peta real-time memantau tingkat serapan kerja tiap desa.',
                  },
                ].map((flow) => (
                  <div key={flow.step} className="bi-panel flex items-start gap-3 p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent)] font-mono text-xs font-bold text-white">
                      {flow.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--ink-primary)]">
                        {flow.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                        {flow.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-3">
                {BANJARNEGARA_MACRO_STATS.sektorUtama.map((sec) => (
                  <div
                    key={sec.name}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-medium text-[var(--ink-secondary)]">
                      Sektor BPS: <strong className="text-[var(--ink-primary)]">{sec.name}</strong>
                    </span>
                    <span className="shrink-0 font-mono font-bold text-[var(--accent)] tabular-nums">
                      {sec.sharePct}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* VIEW 1B: DEDICATED FULL-PAGE GEOJSON MAP */}
        {navSection === 'peta' && (
          <PublicMapPageView
            impact={banjarnegaraImpact}
            onBackToDashboard={() => switchSection('dashboard')}
          />
        )}

        {/* VIEW 1C: HALAMAN DOKUMENTASI & BUKU PANDUAN LENGKAP */}
        {navSection === 'panduan' && (
          <DokumentasiView
            onBackToDashboard={() => switchSection('dashboard')}
            onNavigateSection={(sec) => {
              if (sec === 'masuk') {
                focusCitizenLogin();
              } else {
                switchSection(sec);
              }
            }}
            onOpenAdminPortal={(tab) => openAdminPortal(tab)}
            superadminWhatsapp={superadminWhatsapp}
          />
        )}

        {/* VIEW 2 & 3: DEDICATED MASUK / DAFTAR WARGA & MITRA */}
        {(navSection === 'masuk' || navSection === 'daftar') && (
          <div className="mx-auto w-full max-w-xl">
            {renderCitizenAuthCard(navSection === 'daftar' ? 'daftar' : 'masuk', (tab) =>
              switchSection(tab),
            )}
          </div>
        )}

        {/* VIEW 4: DEDICATED PORTAL PENGELOLA (Admin Desa & Superadmin) */}
        {navSection === 'portal_admin' && (
          <div className="mx-auto w-full min-w-0 max-w-2xl space-y-5">
            <section className="bi-card bi-enter min-w-0 p-4 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <SidakerjaLogo variant="auth" showWordmark={false} className="mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      Akses Khusus Perangkat &amp; Pengelola Wilayah
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                      {adminPortalTab === 'admin_masuk'
                        ? 'Masuk Portal Admin Desa'
                        : adminPortalTab === 'daftar_admin'
                          ? 'Registrasi Admin Desa Baru'
                          : 'Portal Superadmin Kabupaten'}
                    </h2>
                    <p className="mt-1 max-w-[60ch] text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {adminPortalTab === 'admin_masuk'
                        ? 'Masuk dengan akun Admin Desa terdaftar untuk memverifikasi warga dan memantau statistik desa.'
                        : adminPortalTab === 'daftar_admin'
                          ? 'Khusus perangkat desa dengan Token resmi dari Superadmin SIDAKERJA Banjarnegara.'
                          : 'Akses pengelola sistem Kabupaten Banjarnegara untuk manajemen token desa dan rekap lintas wilayah.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => switchSection('dashboard')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Dashboard Utama</span>
                </button>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAdminPortalTab('admin_masuk');
                    setAuthError('');
                  }}
                  className={`min-h-[40px] truncate rounded-md px-1.5 text-[11px] font-semibold transition whitespace-nowrap sm:px-2 sm:text-xs ${
                    adminPortalTab === 'admin_masuk'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Masuk Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminPortalTab('daftar_admin');
                    setAuthError('');
                  }}
                  className={`min-h-[40px] truncate rounded-md px-1.5 text-[11px] font-semibold transition whitespace-nowrap sm:px-2 sm:text-xs ${
                    adminPortalTab === 'daftar_admin'
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Daftar Admin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminPortalTab('superadmin');
                    setAuthError('');
                  }}
                  className={`min-h-[40px] truncate rounded-md px-1.5 text-[11px] font-semibold transition whitespace-nowrap sm:px-2 sm:text-xs ${
                    adminPortalTab === 'superadmin'
                      ? 'bg-[#1A1A1A] text-white shadow-xs dark:bg-[var(--accent)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Superadmin
                </button>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]"
                >
                  {authError}
                </div>
              )}

              {adminPortalTab === 'admin_masuk' && (
                <form onSubmit={handleAdminLoginSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Username Admin Desa atau No. WhatsApp
                    </label>
                    <input
                      type="text"
                      required
                      value={adminLoginId}
                      onChange={(e) => setAdminLoginId(e.target.value)}
                      placeholder="Contoh: admin.sijenggung"
                      className="bi-input mt-1 w-full min-h-[44px] px-3.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Kata Sandi Admin
                    </label>
                    <input
                      type="password"
                      required
                      value={adminLoginPassword}
                      onChange={(e) => setAdminLoginPassword(e.target.value)}
                      placeholder="Masukkan kata sandi Admin Desa"
                      className="bi-input mt-1 w-full min-h-[44px] px-3.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 text-sm"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>Masuk Panel Admin Desa</span>
                  </button>
                </form>
              )}

              {adminPortalTab === 'superadmin' && (
                <form onSubmit={handleSuperadminSubmit} className="mt-5 space-y-4">
                  <div className="bi-panel p-3.5 text-xs text-[var(--ink-secondary)]">
                    <div className="flex items-center gap-2 font-bold text-[var(--ink-primary)]">
                      <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                      <span>Verifikasi Superadmin Terpusat</span>
                    </div>
                    <p className="mt-1 text-xs">
                      Masuk untuk mengelola dan mengedit data token seluruh Admin Desa di
                      Kabupaten Banjarnegara serta memantau rekap ketenagakerjaan lintas
                      wilayah.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Username Superadmin
                    </label>
                    <input
                      type="text"
                      required
                      value={superadminId}
                      onChange={(e) => setSuperadminId(e.target.value)}
                      placeholder={superadminUsername}
                      className="bi-input mt-1 w-full min-h-[44px] px-3.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Kata Sandi Superadmin
                    </label>
                    <input
                      type="password"
                      required
                      value={superadminPassword}
                      onChange={(e) => setSuperadminPassword(e.target.value)}
                      placeholder="Masukkan kata sandi Superadmin"
                      className="bi-input mt-1 w-full min-h-[44px] px-3.5 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#1A1A1A] px-4 text-sm font-semibold text-white transition hover:bg-[#333333] dark:bg-[var(--accent)] dark:hover:bg-[var(--accent-hover)]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Masuk Portal Superadmin</span>
                  </button>
                </form>
              )}

              {adminPortalTab === 'daftar_admin' && (
                <form onSubmit={handleRegisterAdminSubmit} className="mt-5 space-y-3.5">
                  <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--ink-primary)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        Registrasi Admin Desa (Terkunci Wilayah)
                      </span>
                      {cleanSuperadminWa && (
                        <a
                          href={buildWaLink(
                            cleanSuperadminWa,
                            `Halo Superadmin SIDAKERJA, saya perangkat dari Desa ${adminDesa}, Kec. ${adminKecamatan} ingin meminta Token Admin Desa.`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#16A34A] underline underline-offset-2"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Minta Token via WA</span>
                        </a>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      Gunakan Token resmi desa dari Superadmin Banjarnegara. Akun Admin
                      hanya dapat memantau data warga dan lowongan pada desa yang
                      didaftarkan.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Kecamatan (Kab. Banjarnegara)
                      </label>
                      <select
                        value={adminKecamatan}
                        onChange={(e) => {
                          const nextKec = e.target.value;
                          setAdminKecamatan(nextKec);
                          const firstDesa =
                            getVillagesByKecamatan(nextKec)[0]?.desaName || '';
                          setAdminDesa(firstDesa);
                        }}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      >
                        {kecamatanList.map((k) => (
                          <option key={k.kecamatanId} value={k.kecamatanName}>
                            Kec. {k.kecamatanName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Desa / Kelurahan
                      </label>
                      <select
                        value={adminDesa}
                        onChange={(e) => setAdminDesa(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      >
                        {desaOptionsForAdmin.map((v) => (
                          <option key={v.desaId} value={v.desaName}>
                            {v.desaType} {v.desaName} ({v.desaId})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Nama Lengkap Perangkat Desa
                      </label>
                      <input
                        type="text"
                        required
                        value={adminFullName}
                        onChange={(e) => setAdminFullName(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Jabatan Perangkat Desa
                      </label>
                      <input
                        type="text"
                        required
                        value={adminJabatan}
                        onChange={(e) => setAdminJabatan(e.target.value)}
                        placeholder="Operator SID / Kaur Kesra"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Username Admin
                      </label>
                      <input
                        type="text"
                        required
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        placeholder="Contoh: admin.desa"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        No. WhatsApp Aktif
                      </label>
                      <input
                        type="tel"
                        required
                        value={adminWhatsapp}
                        onChange={(e) => setAdminWhatsapp(e.target.value)}
                        placeholder="0813..."
                        className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Kata Sandi Admin (min. 6 karakter)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Konfirmasi Kata Sandi
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={adminConfirmPassword}
                        onChange={(e) => setAdminConfirmPassword(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                      <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>Token / Kode Desa {adminDesa}</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={adminVillageCode}
                      onChange={(e) =>
                        setAdminVillageCode(e.target.value.toUpperCase())
                      }
                      placeholder="Masukkan Token resmi dari Superadmin"
                      className="bi-input mt-1 w-full min-h-[44px] px-3.5 font-mono text-sm uppercase tracking-wider"
                    />
                  </div>

                  <button
                    type="submit"
                    className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 text-sm"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Aktifkan Akun Admin Desa {adminDesa}</span>
                  </button>
                </form>
              )}

              {/* Management Demo Access placed inside Portal Pengelola */}
              <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Akses Demo Cepat Pengelola
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {managementDemoAccounts.map((preset) => {
                    const effectiveUsername = preset.isSuperadmin
                      ? superadminUsername
                      : preset.username;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => onQuickDemo(preset.key)}
                        className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2.5 text-left transition hover:border-[var(--accent)]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                            {roleIcons[preset.key]}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[var(--ink-primary)]">
                              {preset.label}
                            </p>
                            <p className="truncate font-mono text-xs text-[var(--ink-muted)]">
                              @{effectiveUsername}
                              {!preset.isSuperadmin ? ` · ${preset.password}` : ' · Akses Pengelola'}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Clean Footer with Brand, Buku Panduan, Portal Admin & Bantuan WhatsApp */}
        <footer className="mt-12 border-t border-[var(--border-hairline)] pt-6 pb-20 sm:pb-16">
          <div className="flex flex-col items-start justify-between gap-4 text-xs text-[var(--ink-secondary)] lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-center gap-2.5">
              <SidakerjaLogo variant="footer" showWordmark={false} />
              <p className="leading-relaxed">
                <span className="font-semibold text-[var(--ink-primary)]">
                  SIDAKERJA
                </span>{' '}
                · Sistem Informasi &amp; Data Ketenagakerjaan Desa · Kab. Banjarnegara
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0">
              <button
                type="button"
                onClick={() => switchSection('panduan')}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)] transition hover:text-[var(--accent)] whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Buku Panduan</span>
              </button>
              <button
                type="button"
                onClick={() => openAdminPortal('admin_masuk')}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)] transition hover:text-[var(--accent)] whitespace-nowrap"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Portal Admin Desa</span>
              </button>
              <button
                type="button"
                onClick={() => openAdminPortal('superadmin')}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)] transition hover:text-[var(--ink-primary)] whitespace-nowrap"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Portal Superadmin</span>
              </button>
              {cleanSuperadminWa && (
                <a
                  href={buildWaLink(
                    cleanSuperadminWa,
                    'Halo Superadmin SIDAKERJA Kab. Banjarnegara, saya membutuhkan bantuan informasi/token Admin Desa.',
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#16A34A] transition hover:opacity-80 whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Bantuan WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </footer>
      </main>

      {/* Discreet Bottom-Right Corner Cluster: Portal Admin + Bantuan WhatsApp */}
      <div className="fixed bottom-3 right-3 z-[300] flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-2 sm:bottom-5 sm:right-5">
        {cornerMenuOpen && (
          <div className="bi-card w-56 max-w-[calc(100vw-1.5rem)] p-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => openAdminPortal('admin_masuk')}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--surface-subtle)]"
            >
              <UserCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span>Masuk Admin Desa</span>
            </button>
            <button
              type="button"
              onClick={() => openAdminPortal('superadmin')}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--surface-subtle)]"
            >
              <Shield className="h-4 w-4 shrink-0 text-[var(--ink-primary)]" />
              <span>Portal Superadmin</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCornerMenuOpen((prev) => !prev)}
            aria-expanded={cornerMenuOpen}
            aria-label="Menu Portal Admin dan Superadmin"
            title="Portal Admin Desa & Superadmin"
            className="bi-btn-secondary inline-flex h-10 items-center gap-1.5 px-3.5 text-xs shadow-lg whitespace-nowrap"
          >
            <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Portal Admin</span>
            <ChevronUp
              className={`h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform ${
                cornerMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {cleanSuperadminWa && (
            <a
              href={buildWaLink(
                cleanSuperadminWa,
                'Halo Superadmin SIDAKERJA Kab. Banjarnegara, saya membutuhkan bantuan informasi/token Admin Desa.',
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Bantuan WhatsApp"
              title="Hubungi Bantuan WhatsApp"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#16A34A] text-white shadow-lg transition hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

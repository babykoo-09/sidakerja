import React, {useEffect, useMemo, useState} from 'react';
import {
  Ban,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Pencil,
  Plus,
  RotateCw,
  Save,
  Search,
  ShieldCheck,
  Sun,
  TrendingUp,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {PWAInstallButton} from './PWAInstallButton';
import {
  CURRENT_WORK_STATUS_OPTIONS,
  DEFAULT_DESA,
  DEFAULT_KABUPATEN,
  DEFAULT_KECAMATAN,
  DEFAULT_SUPERADMIN_WHATSAPP,
  inferOccupationCategory,
  type AccountIntent,
  type AdminTokenStatus,
  type JobApplication,
  type JobListing,
  type LocalAuthAccount,
  type SmartDesaOccupationCategory,
  type VerificationStatus,
  type VillageAdminToken,
  type WorkerProfile,
  type WorkerSecret,
} from '../types/gawe';
import {
  BANJARNEGARA_KECAMATAN_GROUPS,
  BANJARNEGARA_MACRO_STATS,
  getKecamatanList,
  getVillagesByKecamatan,
} from '../data/banjarnegaraWilayah';
import {generateVillageTokenCode} from '../data/villageAdminCodes';
import type {
  UpdateAdminTokenInput,
  UpdateSuperadminCredentialsInput,
} from '../services/demoStore';
import type {AppTheme} from '../hooks/useTheme';
import {computeBanjarnegaraImpact} from '../lib/banjarnegaraImpact';
import {SidakerjaLogo} from './SidakerjaLogo';
import {
  computeScopedKpiStats,
  computeWorkStatusDistribution,
  getDesaTypeLabel,
  matchesRegionScope,
  normalizeRegionName,
  type ScopeLevel,
} from '../lib/superadminStats';
import {exportVillageReportExcel} from '../lib/excelExport';
import {formatRupiah, normalizeWhatsapp} from '../lib/utils';
import {BanjarnegaraImpactMap} from './BanjarnegaraImpactMap';

type SuperadminNavTab = 'ringkasan' | 'tokens' | 'direktori' | 'profil';

interface Props {
  adminName: string;
  superadminUsername: string;
  superadminWhatsapp: string;
  accounts: LocalAuthAccount[];
  workers: WorkerProfile[];
  workerSecrets: Record<string, WorkerSecret>;
  jobs: JobListing[];
  applications?: JobApplication[];
  adminTokens: VillageAdminToken[];
  onCreateAdminToken: (
    kecamatanName: string,
    desaName: string,
    customCode?: string,
    note?: string,
  ) => VillageAdminToken;
  onUpdateAdminToken: (
    tokenId: string,
    updates: UpdateAdminTokenInput,
  ) => VillageAdminToken;
  onToggleTokenStatus: (tokenId: string, nextStatus: AdminTokenStatus) => void;
  onUpdateSuperadminWhatsapp: (phone: string) => void;
  onUpdateSuperadminCredentials: (
    input: UpdateSuperadminCredentialsInput,
  ) => LocalAuthAccount;
  onVerifyCitizen: (worker: WorkerProfile, status: VerificationStatus) => Promise<void>;
  onOpenPublicProfile: (worker: WorkerProfile) => void;
  onSignOut: () => Promise<void>;
  theme: AppTheme;
  onToggleTheme: () => void;
}

const SUPERADMIN_NAV_LABELS: Record<SuperadminNavTab, string> = {
  ringkasan: 'Ringkasan & Grafik Wilayah',
  tokens: 'Token Seluruh Admin Desa',
  direktori: 'Direktori Warga & Lowongan',
  profil: 'Profil & Akun Superadmin',
};

const PAGE_SIZE = 20;

export const SuperadminPanelView: React.FC<Props> = ({
  adminName,
  superadminUsername,
  superadminWhatsapp,
  accounts,
  workers,
  workerSecrets,
  jobs,
  applications = [],
  adminTokens,
  onCreateAdminToken,
  onUpdateAdminToken,
  onToggleTokenStatus,
  onUpdateSuperadminWhatsapp,
  onUpdateSuperadminCredentials,
  onVerifyCitizen,
  onOpenPublicProfile,
  onSignOut,
  theme,
  onToggleTheme,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SuperadminNavTab>('ringkasan');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cascading regional scope: Kabupaten -> Kecamatan -> Desa
  const [scopeLevel, setScopeLevel] = useState<ScopeLevel>('kabupaten');
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>(DEFAULT_KECAMATAN);
  const [selectedDesa, setSelectedDesa] = useState<string>(DEFAULT_DESA);

  // Token Creation Form
  const [showCreateTokenForm, setShowCreateTokenForm] = useState(false);
  const [tokenKecamatan, setTokenKecamatan] = useState<string>(DEFAULT_KECAMATAN);
  const [tokenDesa, setTokenDesa] = useState<string>(DEFAULT_DESA);
  const [customTokenCode, setCustomTokenCode] = useState('');
  const [customTokenNote, setCustomTokenNote] = useState('');
  const [tokenError, setTokenError] = useState('');
  const [tokenSuccess, setTokenSuccess] = useState('');

  // Token Table Filters & Pagination
  const [tokenKecFilter, setTokenKecFilter] = useState<string>('Semua');
  const [tokenStatusFilter, setTokenStatusFilter] = useState<'Semua' | AdminTokenStatus>(
    'Semua',
  );
  const [tokenSearch, setTokenSearch] = useState('');
  const [tokenPage, setTokenPage] = useState(1);
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);

  // Edit Token Modal State
  const [editingToken, setEditingToken] = useState<VillageAdminToken | null>(null);
  const [editCode, setEditCode] = useState('');
  const [editStatus, setEditStatus] = useState<AdminTokenStatus>('aktif');
  const [editUsedByName, setEditUsedByName] = useState('');
  const [editUsedByUsername, setEditUsedByUsername] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editError, setEditError] = useState('');

  // Cross-region Directory Filters
  const [dirSearch, setDirSearch] = useState('');
  const [dirOcc, setDirOcc] = useState<'Semua' | SmartDesaOccupationCategory>('Semua');
  const [dirIntent, setDirIntent] = useState<'Semua' | AccountIntent>('Semua');
  const [dirVerification, setDirVerification] = useState<'Semua' | VerificationStatus>(
    'Semua',
  );
  const [busyVerifyId, setBusyVerifyId] = useState<string | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Profil: Superadmin Account Credentials
  const [credDisplayName, setCredDisplayName] = useState(adminName);
  const [credNewUsername, setCredNewUsername] = useState(superadminUsername);
  const [credCurrentPassword, setCredCurrentPassword] = useState('');
  const [credNewPassword, setCredNewPassword] = useState('');
  const [credConfirmPassword, setCredConfirmPassword] = useState('');
  const [credSavedMsg, setCredSavedMsg] = useState('');
  const [credErrorMsg, setCredErrorMsg] = useState('');

  // Profil: Superadmin WhatsApp Setting
  const [waPhoneInput, setWaPhoneInput] = useState(
    superadminWhatsapp || DEFAULT_SUPERADMIN_WHATSAPP,
  );
  const [waSavedMsg, setWaSavedMsg] = useState('');
  const [waErrorMsg, setWaErrorMsg] = useState('');

  useEffect(() => {
    setCredDisplayName(adminName);
  }, [adminName]);

  useEffect(() => {
    setCredNewUsername(superadminUsername);
  }, [superadminUsername]);

  useEffect(() => {
    setWaPhoneInput(superadminWhatsapp || DEFAULT_SUPERADMIN_WHATSAPP);
  }, [superadminWhatsapp]);

  useEffect(() => {
    setTokenPage(1);
  }, [tokenSearch, tokenKecFilter, tokenStatusFilter]);

  const kecamatanList = useMemo(() => getKecamatanList(), []);
  const desaOptionsForScope = useMemo(
    () => getVillagesByKecamatan(selectedKecamatan),
    [selectedKecamatan],
  );
  const desaOptionsForToken = useMemo(
    () => getVillagesByKecamatan(tokenKecamatan),
    [tokenKecamatan],
  );

  const banjarnegaraImpact = useMemo(
    () => computeBanjarnegaraImpact(workers, jobs, applications, adminTokens),
    [workers, jobs, applications, adminTokens],
  );

  const scopeOptions = useMemo(
    () => ({scopeLevel, selectedKecamatan, selectedDesa}),
    [scopeLevel, selectedKecamatan, selectedDesa],
  );

  const selectedDesaType = useMemo(
    () => getDesaTypeLabel(selectedKecamatan, selectedDesa),
    [selectedKecamatan, selectedDesa],
  );

  const scopeLabel = useMemo(() => {
    if (scopeLevel === 'desa') {
      return `${selectedDesaType} ${selectedDesa}, Kec. ${selectedKecamatan}`;
    }
    if (scopeLevel === 'kecamatan') {
      return `Kecamatan ${selectedKecamatan}, ${DEFAULT_KABUPATEN}`;
    }
    return `Seluruh ${DEFAULT_KABUPATEN} (20 Kecamatan)`;
  }, [scopeLevel, selectedDesaType, selectedKecamatan, selectedDesa]);

  const scopedWorkers = useMemo(
    () =>
      workers.filter((w) =>
        matchesRegionScope(
          w.kecamatan || DEFAULT_KECAMATAN,
          w.desa || DEFAULT_DESA,
          scopeOptions,
        ),
      ),
    [workers, scopeOptions],
  );

  const scopedJobs = useMemo(
    () =>
      jobs.filter((j) =>
        matchesRegionScope(
          j.kecamatan || DEFAULT_KECAMATAN,
          j.desa || DEFAULT_DESA,
          scopeOptions,
        ),
      ),
    [jobs, scopeOptions],
  );

  const scopedAdmins = useMemo(
    () =>
      accounts.filter(
        (a) =>
          a.isAdmin &&
          matchesRegionScope(
            a.adminKecamatan || DEFAULT_KECAMATAN,
            a.adminDesa || DEFAULT_DESA,
            scopeOptions,
          ),
      ),
    [accounts, scopeOptions],
  );

  const scopedTokens = useMemo(
    () =>
      adminTokens.filter((t) =>
        matchesRegionScope(t.kecamatan, t.desa, scopeOptions),
      ),
    [adminTokens, scopeOptions],
  );

  const kpiStats = useMemo(
    () =>
      computeScopedKpiStats(scopedWorkers, scopedJobs, scopedAdmins, scopedTokens),
    [scopedWorkers, scopedJobs, scopedAdmins, scopedTokens],
  );

  const scopedFunnel = useMemo(() => {
    const base = Math.max(1, kpiStats.totalProfiles);
    return [
      {
        label: '01 · Total Profil Tercatat di Wilayah',
        count: kpiStats.totalProfiles,
        pct: kpiStats.totalProfiles > 0 ? 100 : 0,
        color: 'bg-[var(--accent)]',
      },
      {
        label: '02 · Warga Pencari & Pekerja',
        count: kpiStats.totalCitizens,
        pct:
          kpiStats.totalProfiles > 0
            ? Math.round((kpiStats.totalCitizens / base) * 100)
            : 0,
        color: 'bg-[#1D74FF]',
      },
      {
        label: '03 · Siap Kerja (Bursa Aktif)',
        count: kpiStats.ready,
        pct:
          kpiStats.totalCitizens > 0
            ? Math.round((kpiStats.ready / kpiStats.totalCitizens) * 100)
            : 0,
        color: 'bg-[#16A34A]',
      },
      {
        label: '04 · Terserap / Sedang Bekerja',
        count: kpiStats.working,
        pct:
          kpiStats.totalCitizens > 0
            ? Math.round((kpiStats.working / kpiStats.totalCitizens) * 100)
            : 0,
        color: 'bg-[#D97706]',
      },
    ];
  }, [kpiStats]);

  const tokenStats = useMemo(() => {
    const active = adminTokens.filter((t) => t.status === 'aktif').length;
    const used = adminTokens.filter((t) => t.status === 'terpakai').length;
    const inactive = adminTokens.filter((t) => t.status === 'nonaktif').length;
    const uniqueVillages = new Set(adminTokens.map((t) => t.desaId)).size;
    return {total: adminTokens.length, uniqueVillages, active, used, inactive};
  }, [adminTokens]);

  const workStatusSummary = useMemo(
    () => computeWorkStatusDistribution(scopedWorkers, scopeOptions),
    [scopedWorkers, scopeOptions],
  );

  const regionalRows = useMemo(() => {
    if (scopeLevel === 'kabupaten') {
      return BANJARNEGARA_KECAMATAN_GROUPS.map((group) => {
        const targetKec = normalizeRegionName(group.kecamatanName);
        const kecWorkers = workers.filter(
          (w) => normalizeRegionName(w.kecamatan || DEFAULT_KECAMATAN) === targetKec,
        );
        const citizens = kecWorkers.filter((w) => w.accountIntent !== 'pencari_tenaga');
        const mitras = kecWorkers.filter((w) => w.accountIntent === 'pencari_tenaga');
        const ready = citizens.filter((w) => w.availabilityStatus === 'SIAP KERJA').length;
        const working = citizens.filter(
          (w) => w.availabilityStatus === 'SEDANG BEKERJA',
        ).length;
        const openJobs = jobs.filter(
          (j) =>
            normalizeRegionName(j.kecamatan || DEFAULT_KECAMATAN) === targetKec &&
            j.status === 'Terbuka',
        ).length;
        const adminCount = accounts.filter(
          (a) =>
            a.isAdmin &&
            normalizeRegionName(a.adminKecamatan || DEFAULT_KECAMATAN) === targetKec,
        ).length;
        const activeTokens = adminTokens.filter(
          (t) => normalizeRegionName(t.kecamatan) === targetKec && t.status === 'aktif',
        ).length;

        return {
          key: group.kecamatanId,
          title: `Kec. ${group.kecamatanName}`,
          subtitle: `${group.villages.length} desa/kelurahan`,
          kecamatanName: group.kecamatanName,
          desaName: '',
          citizensCount: citizens.length,
          ready,
          working,
          mitraCount: mitras.length,
          openJobs,
          adminCount,
          activeTokens,
        };
      });
    }

    const targetDesaNorm = normalizeRegionName(selectedDesa);
    const villages =
      scopeLevel === 'desa'
        ? desaOptionsForScope.filter(
            (v) => normalizeRegionName(v.desaName) === targetDesaNorm,
          )
        : desaOptionsForScope;

    return villages.map((v) => {
      const vKecNorm = normalizeRegionName(v.kecamatanName);
      const vDesaNorm = normalizeRegionName(v.desaName);
      const desaWorkers = workers.filter(
        (w) =>
          normalizeRegionName(w.kecamatan || DEFAULT_KECAMATAN) === vKecNorm &&
          normalizeRegionName(w.desa || DEFAULT_DESA) === vDesaNorm,
      );
      const citizens = desaWorkers.filter((w) => w.accountIntent !== 'pencari_tenaga');
      const mitras = desaWorkers.filter((w) => w.accountIntent === 'pencari_tenaga');
      const ready = citizens.filter((w) => w.availabilityStatus === 'SIAP KERJA').length;
      const working = citizens.filter(
        (w) => w.availabilityStatus === 'SEDANG BEKERJA',
      ).length;
      const openJobs = jobs.filter(
        (j) =>
          normalizeRegionName(j.kecamatan || DEFAULT_KECAMATAN) === vKecNorm &&
          normalizeRegionName(j.desa || DEFAULT_DESA) === vDesaNorm &&
          j.status === 'Terbuka',
      ).length;
      const adminCount = accounts.filter(
        (a) =>
          a.isAdmin &&
          normalizeRegionName(a.adminKecamatan || DEFAULT_KECAMATAN) === vKecNorm &&
          normalizeRegionName(a.adminDesa || DEFAULT_DESA) === vDesaNorm,
      ).length;
      const activeTokens = adminTokens.filter(
        (t) =>
          normalizeRegionName(t.kecamatan) === vKecNorm &&
          normalizeRegionName(t.desa) === vDesaNorm &&
          t.status === 'aktif',
      ).length;

      return {
        key: v.desaId,
        title: `${v.desaType} ${v.desaName}`,
        subtitle: `Kode ${v.desaId}`,
        kecamatanName: v.kecamatanName,
        desaName: v.desaName,
        citizensCount: citizens.length,
        ready,
        working,
        mitraCount: mitras.length,
        openJobs,
        adminCount,
        activeTokens,
      };
    });
  }, [
    scopeLevel,
    selectedDesa,
    desaOptionsForScope,
    workers,
    jobs,
    accounts,
    adminTokens,
  ]);

  const filteredTokens = useMemo(() => {
    const q = tokenSearch.trim().toLowerCase();
    return adminTokens.filter((t) => {
      if (tokenKecFilter !== 'Semua' && t.kecamatan !== tokenKecFilter) return false;
      if (tokenStatusFilter !== 'Semua' && t.status !== tokenStatusFilter) return false;
      if (q) {
        const hay = `${t.code} ${t.desa} ${t.desaId} ${t.kecamatan} ${
          t.usedByName || ''
        } ${t.usedByUsername || ''} ${t.note || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [adminTokens, tokenKecFilter, tokenStatusFilter, tokenSearch]);

  const totalTokenPages = Math.max(1, Math.ceil(filteredTokens.length / PAGE_SIZE));
  const safeTokenPage = Math.min(tokenPage, totalTokenPages);
  const paginatedTokens = useMemo(() => {
    const start = (safeTokenPage - 1) * PAGE_SIZE;
    return filteredTokens.slice(start, start + PAGE_SIZE);
  }, [filteredTokens, safeTokenPage]);

  const pendingVerificationCount = useMemo(
    () =>
      scopedWorkers.filter((w) => w.verificationStatus === 'Menunggu Verifikasi').length,
    [scopedWorkers],
  );

  const filteredDirectoryWorkers = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    const filtered = scopedWorkers.filter((w) => {
      const isMitra = w.accountIntent === 'pencari_tenaga';
      if (dirIntent === 'pencari_tenaga' && !isMitra) return false;
      if (dirIntent === 'pencari_kerja' && isMitra) return false;
      if (dirOcc !== 'Semua' && inferOccupationCategory(w) !== dirOcc) return false;
      if (dirVerification !== 'Semua' && w.verificationStatus !== dirVerification) {
        return false;
      }
      if (q) {
        const hay = `${w.fullName} ${w.desa} ${w.kecamatan} ${w.dusun} ${w.skills.join(
          ' ',
        )} ${w.businessType || ''} ${w.neededJobTitle || ''} ${inferOccupationCategory(
          w,
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const verificationRank = (status: VerificationStatus): number => {
      if (status === 'Menunggu Verifikasi') return 0;
      if (status === 'Terverifikasi') return 1;
      return 2;
    };

    return [...filtered].sort(
      (a, b) =>
        verificationRank(a.verificationStatus) -
        verificationRank(b.verificationStatus),
    );
  }, [scopedWorkers, dirSearch, dirOcc, dirIntent, dirVerification]);

  const handleGenerateToken = (e: React.FormEvent) => {
    e.preventDefault();
    setTokenError('');
    setTokenSuccess('');
    try {
      const created = onCreateAdminToken(
        tokenKecamatan,
        tokenDesa,
        customTokenCode,
        customTokenNote,
      );
      setCustomTokenCode('');
      setCustomTokenNote('');
      setShowCreateTokenForm(false);
      setTokenSuccess(
        `Token baru ${created.code} untuk ${created.desa}, Kec. ${created.kecamatan} berhasil dibuat.`,
      );
    } catch (err) {
      setTokenError(
        err instanceof Error ? err.message : 'Gagal membuat token admin desa.',
      );
    }
  };

  const handleOpenEditModal = (tok: VillageAdminToken) => {
    setEditingToken(tok);
    setEditCode(tok.code);
    setEditStatus(tok.status);
    setEditUsedByName(tok.usedByName || '');
    setEditUsedByUsername(tok.usedByUsername || '');
    setEditNote(tok.note || '');
    setEditError('');
  };

  const handleSaveEditToken = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingToken) return;
    setEditError('');
    try {
      const updated = onUpdateAdminToken(editingToken.tokenId, {
        code: editCode,
        status: editStatus,
        usedByName: editUsedByName,
        usedByUsername: editUsedByUsername,
        note: editNote,
      });
      setTokenSuccess(
        `Token ${updated.desa} (Kec. ${updated.kecamatan}) berhasil diperbarui menjadi ${updated.code}.`,
      );
      setEditingToken(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Gagal memperbarui token.');
    }
  };

  const handleCopyToken = async (tok: VillageAdminToken) => {
    try {
      await navigator.clipboard.writeText(tok.code);
      setCopiedTokenId(tok.tokenId);
      window.setTimeout(() => {
        setCopiedTokenId((prev) => (prev === tok.tokenId ? null : prev));
      }, 2000);
    } catch {
      setTokenSuccess(`Salin token manual: ${tok.code}`);
    }
  };

  const handleVerify = async (w: WorkerProfile, status: VerificationStatus) => {
    setBusyVerifyId(w.workerId);
    try {
      await onVerifyCitizen(w, status);
    } finally {
      setBusyVerifyId(null);
    }
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setCredSavedMsg('');
    setCredErrorMsg('');
    try {
      const updated = onUpdateSuperadminCredentials({
        currentPassword: credCurrentPassword,
        newUsername: credNewUsername,
        newPassword: credNewPassword,
        confirmPassword: credConfirmPassword,
        displayName: credDisplayName,
      });
      setCredDisplayName(updated.displayName);
      setCredNewUsername(updated.username);
      setCredCurrentPassword('');
      setCredNewPassword('');
      setCredConfirmPassword('');
      setCredSavedMsg(
        `Akun Superadmin diperbarui (@${updated.username}). Gunakan username & kata sandi baru saat login berikutnya.`,
      );
    } catch (err) {
      setCredErrorMsg(
        err instanceof Error ? err.message : 'Gagal memperbarui akun Superadmin.',
      );
    }
  };

  const handleSaveWaSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setWaSavedMsg('');
    setWaErrorMsg('');
    try {
      onUpdateSuperadminWhatsapp(waPhoneInput);
      setWaSavedMsg(
        `Nomor WhatsApp Superadmin diperbarui (${normalizeWhatsapp(
          waPhoneInput,
        )}). Seluruh Admin Desa langsung terhubung ke nomor ini.`,
      );
    } catch (err) {
      setWaErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui nomor WA.');
    }
  };

  const navItems: Array<{
    key: SuperadminNavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      key: 'ringkasan',
      label: 'Ringkasan Wilayah',
      icon: <BarChart3 className="h-4 w-4 shrink-0" />,
    },
    {
      key: 'tokens',
      label: 'Token Seluruh Desa',
      icon: <KeyRound className="h-4 w-4 shrink-0" />,
      badge: adminTokens.length,
    },
    {
      key: 'direktori',
      label: 'Direktori Lintas Desa',
      icon: <Users className="h-4 w-4 shrink-0" />,
      badge: scopedWorkers.length,
    },
    {
      key: 'profil',
      label: 'Profil',
      icon: <User className="h-4 w-4 shrink-0" />,
    },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--surface-card)] text-[var(--ink-primary)]">
      <div>
        <div className="border-b border-[var(--border-hairline)] px-5 py-5">
          <SidakerjaLogo variant="sidebar" />
          <p className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span>Superadmin Kabupaten</span>
          </p>
          <p className="mt-0.5 text-[13.5px] text-[var(--ink-muted)]">
            {DEFAULT_KABUPATEN} · {tokenStats.uniqueVillages} Desa/Kel
          </p>
        </div>

        <nav aria-label="Menu Superadmin" className="space-y-1 p-3">
          {navItems.map((item) => {
            const active = activeSubTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveSubTab(item.key);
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
          <p className="truncate font-mono text-[13.5px] text-[var(--ink-muted)]">
            WA: +{normalizeWhatsapp(superadminWhatsapp || DEFAULT_SUPERADMIN_WHATSAPP)}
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
                scopedWorkers,
                scopeLevel === 'kabupaten'
                  ? 'kabupaten-banjarnegara'
                  : scopeLevel === 'kecamatan'
                    ? `kec-${selectedKecamatan}`
                    : `${selectedKecamatan}-${selectedDesa}`,
                {
                  scopeLabel,
                  kecamatan: selectedKecamatan,
                  desa: selectedDesa,
                },
              );
            } finally {
              setExportingExcel(false);
            }
          }}
          className="bi-btn-secondary inline-flex w-full min-h-[40px] items-center justify-center gap-2 px-3 text-sm whitespace-nowrap disabled:opacity-60"
        >
          <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
          <span>{exportingExcel ? 'Menyiapkan Excel...' : 'Export Excel Wilayah'}</span>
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
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[260px] lg:shrink-0 lg:border-r lg:border-[var(--border-hairline)] lg:bg-[var(--surface-card)]">
        <div className="sticky top-0 h-[100dvh] overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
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

      {/* Main Content */}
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
                  Superadmin Banjarnegara /{' '}
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {SUPERADMIN_NAV_LABELS[activeSubTab]}
                  </span>
                </p>
                <h1 className="truncate font-display text-sm font-bold text-[var(--ink-primary)] sm:text-lg">
                  {SUPERADMIN_NAV_LABELS[activeSubTab]}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <PWAInstallButton variant="compact" mobileIconOnly />
              {activeSubTab === 'tokens' && (
                <button
                  type="button"
                  onClick={() => setShowCreateTokenForm((v) => !v)}
                  className="bi-btn-primary inline-flex min-h-[38px] items-center gap-1.5 px-2.5 text-xs whitespace-nowrap sm:min-h-[40px] sm:px-3.5"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">Token</span>
                  <span className="hidden sm:inline">Tambah Token Baru</span>
                </button>
              )}
              {(activeSubTab === 'ringkasan' || activeSubTab === 'direktori') &&
                scopeLevel !== 'kabupaten' && (
                  <button
                    type="button"
                    onClick={() => setScopeLevel('kabupaten')}
                    className="bi-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-2.5 text-xs whitespace-nowrap sm:min-h-[40px] sm:px-3"
                  >
                    <RotateCw className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span className="hidden sm:inline">Reset ke Semua Kabupaten</span>
                    <span className="sm:hidden">Reset</span>
                  </button>
                )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1280px] space-y-6 p-3.5 sm:p-6">
          {/* TAB 1 (DEFAULT): TOKEN SELURUH ADMIN DESA (EDITABLE) */}
          {activeSubTab === 'tokens' && (
            <div className="space-y-5">
              {/* Token KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                <div className="bi-card bi-enter p-3.5 sm:p-4">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Total Token Desa
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {tokenStats.total}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
                    Mencakup {tokenStats.uniqueVillages} desa/kelurahan
                  </p>
                </div>
                <div className="bi-card bi-enter p-3.5 sm:p-4" style={{animationDelay: '60ms'}}>
                  <p className="text-xs font-medium text-[#16A34A]">
                    Aktif / Siap Pakai
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
                    {tokenStats.active}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Siap registrasi admin
                  </p>
                </div>
                <div className="bi-card bi-enter p-3.5 sm:p-4" style={{animationDelay: '120ms'}}>
                  <p className="text-xs font-medium text-[var(--accent)]">
                    Sudah Terpakai
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent)] tabular-nums">
                    {tokenStats.used}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Sudah dipakai mendaftar
                  </p>
                </div>
                <div className="bi-card bi-enter p-3.5 sm:p-4" style={{animationDelay: '180ms'}}>
                  <p className="text-xs font-medium text-[#DC2626]">Nonaktif</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#DC2626] tabular-nums">
                    {tokenStats.inactive}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    Tidak berlaku sementara
                  </p>
                </div>
              </div>

              {tokenSuccess && (
                <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3] px-4 py-3 text-xs font-medium text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
                  {tokenSuccess}
                </div>
              )}
              {tokenError && (
                <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
                  {tokenError}
                </div>
              )}

              {/* Collapsible Create Extra Token Form */}
              {showCreateTokenForm && (
                <form
                  onSubmit={handleGenerateToken}
                  className="bi-card space-y-4 border-[var(--accent)]/40 p-5"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                    <div>
                      <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                        Terbitkan Token Admin Desa Tambahan
                      </h2>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Buat token cadangan atau token khusus untuk perangkat desa
                        tertentu.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowCreateTokenForm(false)}
                      className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Kecamatan
                      </label>
                      <select
                        value={tokenKecamatan}
                        onChange={(e) => {
                          const nextKec = e.target.value;
                          setTokenKecamatan(nextKec);
                          const firstDesa =
                            getVillagesByKecamatan(nextKec)[0]?.desaName || '';
                          setTokenDesa(firstDesa);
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
                        value={tokenDesa}
                        onChange={(e) => setTokenDesa(e.target.value)}
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      >
                        {desaOptionsForToken.map((v) => (
                          <option key={v.desaId} value={v.desaName}>
                            {v.desaType} {v.desaName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Kode Token Khusus (Opsional)
                      </label>
                      <input
                        type="text"
                        maxLength={24}
                        value={customTokenCode}
                        onChange={(e) => setCustomTokenCode(e.target.value.toUpperCase())}
                        placeholder="Otomatis jika kosong"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Catatan (Opsional)
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={customTokenNote}
                        onChange={(e) => setCustomTokenNote(e.target.value)}
                        placeholder="Misal: Untuk Sekdes baru"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="bi-btn-primary inline-flex min-h-[42px] items-center gap-2 px-4 text-xs"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Simpan Token Baru</span>
                    </button>
                  </div>
                </form>
              )}

              {/* All Village Tokens Table */}
              <section className="bi-card p-5">
                <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Data Token Seluruh Admin Desa ({filteredTokens.length})
                    </h2>
                    <p className="text-xs text-[var(--ink-muted)]">
                      278 desa/kelurahan Kabupaten Banjarnegara.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
                      <input
                        type="search"
                        value={tokenSearch}
                        onChange={(e) => {
                          setTokenSearch(e.target.value);
                          setTokenPage(1);
                        }}
                        placeholder="Cari desa, kode token, admin..."
                        className="bi-input min-h-[38px] w-full pl-8 pr-3 text-xs lg:w-52"
                      />
                    </div>

                    <select
                      value={tokenKecFilter}
                      onChange={(e) => {
                        setTokenKecFilter(e.target.value);
                        setTokenPage(1);
                      }}
                      className="bi-input min-h-[38px] px-2.5 text-xs font-semibold"
                    >
                      <option value="Semua">Semua 20 Kecamatan</option>
                      {kecamatanList.map((k) => (
                        <option key={k.kecamatanId} value={k.kecamatanName}>
                          Kec. {k.kecamatanName}
                        </option>
                      ))}
                    </select>

                    <select
                      value={tokenStatusFilter}
                      onChange={(e) => {
                        setTokenStatusFilter(
                          e.target.value as 'Semua' | AdminTokenStatus,
                        );
                        setTokenPage(1);
                      }}
                      className="bi-input min-h-[38px] px-2.5 text-xs font-semibold"
                    >
                      <option value="Semua">Semua Status</option>
                      <option value="aktif">Aktif</option>
                      <option value="terpakai">Terpakai</option>
                      <option value="nonaktif">Nonaktif</option>
                    </select>
                  </div>
                </div>

                {paginatedTokens.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
                    Tidak ada data token desa yang sesuai filter.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          <th className="py-2.5 pr-3">Desa / Kelurahan &amp; Kecamatan</th>
                          <th className="py-2.5 pr-3">Kode Token</th>
                          <th className="py-2.5 pr-3">Status</th>
                          <th className="py-2.5 pr-3">Pemegang / Catatan</th>
                          <th className="py-2.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {paginatedTokens.map((tok) => {
                          const isCopied = copiedTokenId === tok.tokenId;
                          return (
                            <tr
                              key={tok.tokenId}
                              className="hover:bg-[var(--surface-subtle)]/70"
                            >
                              <td className="py-3 pr-3">
                                <p className="font-semibold text-[var(--ink-primary)]">
                                  {tok.desaType || 'Desa'} {tok.desa}
                                </p>
                                <p className="text-xs text-[var(--ink-muted)]">
                                  Kec. {tok.kecamatan} ·{' '}
                                  <span className="font-mono">{tok.desaId}</span>
                                </p>
                              </td>
                              <td className="py-3 pr-3 whitespace-nowrap">
                                <span className="font-mono text-sm font-bold tracking-wide text-[var(--ink-primary)]">
                                  {tok.code}
                                </span>
                              </td>
                              <td className="py-3 pr-3 whitespace-nowrap">
                                <span
                                  className={`font-semibold uppercase ${
                                    tok.status === 'aktif'
                                      ? 'text-[#16A34A]'
                                      : tok.status === 'terpakai'
                                        ? 'text-[var(--accent)]'
                                        : 'text-[#DC2626]'
                                  }`}
                                >
                                  {tok.status === 'aktif'
                                    ? 'Aktif'
                                    : tok.status === 'terpakai'
                                      ? 'Terpakai'
                                      : 'Nonaktif'}
                                </span>
                                {tok.updatedAtIso && (
                                  <p className="text-xs text-[var(--ink-muted)]">
                                    Diubah {tok.updatedAtIso}
                                  </p>
                                )}
                              </td>
                              <td className="max-w-xs py-3 pr-3">
                                {tok.usedByName ? (
                                  <p className="font-medium text-[var(--ink-primary)]">
                                    {tok.usedByName}
                                    {tok.usedByUsername ? ` (@${tok.usedByUsername})` : ''}
                                  </p>
                                ) : (
                                  <p className="text-[var(--ink-muted)]">
                                    Belum ditetapkan
                                  </p>
                                )}
                                {tok.note && (
                                  <p className="truncate text-xs text-[var(--ink-secondary)]">
                                    {tok.note}
                                  </p>
                                )}
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditModal(tok)}
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#1A1A1A] px-2.5 text-xs font-semibold text-white hover:bg-[#333333] dark:bg-[var(--accent)] dark:hover:bg-[var(--accent-hover)]"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>Edit</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleCopyToken(tok)}
                                    className="bi-btn-secondary inline-flex min-h-[34px] items-center gap-1 px-2.5 text-xs"
                                  >
                                    {isCopied ? (
                                      <>
                                        <Check className="h-3 w-3 text-[#16A34A]" />
                                        <span className="text-[#16A34A]">Tersalin</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" />
                                        <span>Salin</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      onToggleTokenStatus(
                                        tok.tokenId,
                                        tok.status === 'aktif' ? 'nonaktif' : 'aktif',
                                      )
                                    }
                                    className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                                      tok.status === 'aktif'
                                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]'
                                        : 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D] hover:bg-[#DCFCE7] dark:border-[#14532D] dark:bg-[#052E16]/40 dark:text-[#86EFAC]'
                                    }`}
                                  >
                                    {tok.status === 'aktif' ? (
                                      <>
                                        <Ban className="h-3 w-3" />
                                        <span>Nonaktif</span>
                                      </>
                                    ) : (
                                      <>
                                        <RotateCw className="h-3 w-3" />
                                        <span>Aktifkan</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {totalTokenPages > 1 && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
                    <p className="text-[var(--ink-muted)] tabular-nums">
                      Halaman{' '}
                      <strong className="text-[var(--ink-primary)]">
                        {safeTokenPage}
                      </strong>{' '}
                      dari{' '}
                      <strong className="text-[var(--ink-primary)]">
                        {totalTokenPages}
                      </strong>{' '}
                      ({filteredTokens.length} token)
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeTokenPage <= 1}
                        onClick={() => setTokenPage((p) => Math.max(1, p - 1))}
                        className="bi-btn-secondary min-h-[34px] px-3 disabled:opacity-40"
                      >
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        disabled={safeTokenPage >= totalTokenPages}
                        onClick={() =>
                          setTokenPage((p) => Math.min(totalTokenPages, p + 1))
                        }
                        className="bi-btn-secondary min-h-[34px] px-3 disabled:opacity-40"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: RINGKASAN WILAYAH & GRAFIK */}
          {activeSubTab === 'ringkasan' && (
            <div className="space-y-5">
              {/* Cascading Multi-Level Filter Bar */}
              <section className="bi-card p-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Tingkat Wilayah
                    </label>
                    <select
                      value={scopeLevel}
                      onChange={(e) => setScopeLevel(e.target.value as ScopeLevel)}
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm font-semibold"
                    >
                      <option value="kabupaten">Kabupaten Banjarnegara</option>
                      <option value="kecamatan">Per Kecamatan</option>
                      <option value="desa">Per Desa / Kelurahan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Kecamatan
                    </label>
                    <select
                      disabled={scopeLevel === 'kabupaten'}
                      value={selectedKecamatan}
                      onChange={(e) => {
                        const nextKec = e.target.value;
                        setSelectedKecamatan(nextKec);
                        const firstDesa =
                          getVillagesByKecamatan(nextKec)[0]?.desaName || '';
                        setSelectedDesa(firstDesa);
                      }}
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm font-semibold disabled:opacity-50"
                    >
                      {kecamatanList.map((k) => (
                        <option key={k.kecamatanId} value={k.kecamatanName}>
                          Kec. {k.kecamatanName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Desa / Kelurahan
                    </label>
                    <select
                      disabled={scopeLevel !== 'desa'}
                      value={selectedDesa}
                      onChange={(e) => setSelectedDesa(e.target.value)}
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm font-semibold disabled:opacity-50"
                    >
                      {desaOptionsForScope.map((v) => (
                        <option key={v.desaId} value={v.desaName}>
                          {v.desaType} {v.desaName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <div className="bi-panel w-full px-3 py-2 text-xs">
                      <p className="font-semibold text-[var(--ink-primary)] truncate">
                        {scopeLabel}
                      </p>
                      <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                        {kpiStats.totalProfiles} profil tercatat · {kpiStats.adminCount}{' '}
                        admin
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* KPI Strip (Scoped to active filter + BPS 3304 Context) */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="bi-card bi-enter p-4">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Warga Pencari &amp; Pekerja
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {kpiStats.totalCitizens}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    {kpiStats.ready} Menganggur · {kpiStats.working} Bekerja
                  </p>
                </div>
                <div className="bi-card bi-enter p-4" style={{animationDelay: '60ms'}}>
                  <p className="text-xs font-medium text-[#16A34A]">
                    Terserap Bekerja (Real-Time)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
                    {kpiStats.working}{' '}
                    <span className="text-sm font-semibold">
                      (
                      {kpiStats.totalCitizens > 0
                        ? Math.round((kpiStats.working / kpiStats.totalCitizens) * 100)
                        : 0}
                      %)
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    TPT BPS Kab.: {BANJARNEGARA_MACRO_STATS.tptPct}% (33.184 jiwa)
                  </p>
                </div>
                <div className="bi-card bi-enter p-4" style={{animationDelay: '120ms'}}>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Mitra &amp; Lowongan
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {kpiStats.totalMitras} / {kpiStats.openJobs}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    UMK 2026: {formatRupiah(BANJARNEGARA_MACRO_STATS.umk2026)}
                  </p>
                </div>
                <div className="bi-card bi-enter p-4" style={{animationDelay: '180ms'}}>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Admin Desa Aktif
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {kpiStats.adminCount}
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] tabular-nums">
                    {kpiStats.activeTokensInScope} token aktif · Pop.{' '}
                    {BANJARNEGARA_MACRO_STATS.totalPenduduk.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              {/* Peta GeoJSON Kabupaten Banjarnegara + Akurasi Manfaat Terintegrasi */}
              <BanjarnegaraImpactMap
                variant="portal"
                portalRole="superadmin"
                impact={banjarnegaraImpact}
                scopeLevel={scopeLevel}
                selectedKecamatan={selectedKecamatan}
                selectedDesa={selectedDesa}
                onSelectRegion={(kecName, desaName) => {
                  setSelectedKecamatan(kecName);
                  if (desaName) {
                    setSelectedDesa(desaName);
                    setScopeLevel('desa');
                  } else {
                    const firstDesa =
                      getVillagesByKecamatan(kecName)[0]?.desaName || DEFAULT_DESA;
                    setSelectedDesa(firstDesa);
                    setScopeLevel('kecamatan');
                  }
                }}
                onResetToKabupaten={() => setScopeLevel('kabupaten')}
              />

              {/* Funnel Penyerapan Kerja Wilayah Terpilih */}
              <section className="bi-card p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                  <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                    Funnel Ketenagakerjaan — {scopeLabel}
                  </h2>
                  <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {scopedFunnel.map((stage, idx) => (
                    <div key={stage.label} className="bi-panel p-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {stage.label}
                        </span>
                        <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                          {stage.count} akun{' '}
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

              {/* Dynamic Work Status Breakdown from Scoped Citizen/Account Data */}
              <section className="bi-card p-5">
                <div className="flex flex-col gap-2 border-b border-[var(--border-hairline)] pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Distribusi Status Kerja Saat Ini — {scopeLabel}
                    </h2>
                    <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                      {workStatusSummary.totalSampleCount} akun ·{' '}
                      {workStatusSummary.citizensCount} warga ·{' '}
                      {workStatusSummary.mitraCount} mitra
                      {scopeLevel !== 'desa' && workStatusSummary.totalSampleCount > 0
                        ? ` · ${workStatusSummary.activeVillages.length}/${workStatusSummary.totalVillagesInScope} desa aktif`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {workStatusSummary.items.map((item) => (
                    <div
                      key={item.category}
                      className={`rounded-lg border p-3.5 transition ${
                        item.count > 0
                          ? 'border-[var(--accent)]/35 bg-[var(--accent-soft)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-semibold ${
                            item.count > 0
                              ? 'text-[var(--ink-primary)]'
                              : 'text-[var(--ink-secondary)]'
                          }`}
                        >
                          {item.category}
                        </span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            item.count > 0
                              ? 'text-[var(--accent)]'
                              : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          {item.count} ({item.pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded bg-[var(--surface-card)]">
                        <div
                          className="h-full rounded bg-[var(--accent)] transition-all"
                          style={{width: `${item.barPct}%`}}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {workStatusSummary.totalSampleCount > 0 && (
                  <p className="mt-3 text-right font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                    Total terdistribusi: {workStatusSummary.totalSampleCount} dari{' '}
                    {workStatusSummary.totalSampleCount} data tercatat (100%)
                  </p>
                )}
              </section>

              {/* Regional Table */}
              <section className="bi-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
                  <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                    {scopeLevel === 'kabupaten'
                      ? 'Rekap 20 Kecamatan se-Kabupaten Banjarnegara'
                      : scopeLevel === 'kecamatan'
                        ? `Daftar Desa/Kelurahan di Kecamatan ${selectedKecamatan}`
                        : `Detail Statistik Desa ${selectedDesa}`}
                  </h2>
                  {scopeLevel !== 'kabupaten' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (scopeLevel === 'desa') setScopeLevel('kecamatan');
                        else setScopeLevel('kabupaten');
                      }}
                      className="bi-btn-secondary px-3 py-1.5 text-xs"
                    >
                      ← Naik Tingkat
                    </button>
                  )}
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        <th className="py-2.5 pr-3">Wilayah</th>
                        <th className="py-2.5 pr-3 text-right">Warga</th>
                        <th className="py-2.5 pr-3 text-right">Siap Kerja</th>
                        <th className="py-2.5 pr-3 text-right">Bekerja</th>
                        <th className="py-2.5 pr-3 text-right">Mitra</th>
                        <th className="py-2.5 pr-3 text-right">Lowongan</th>
                        <th className="py-2.5 text-right">Admin &amp; Token</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {regionalRows.map((row) => (
                        <tr
                          key={row.key}
                          onClick={() => {
                            if (scopeLevel === 'kabupaten') {
                              setScopeLevel('kecamatan');
                              setSelectedKecamatan(row.kecamatanName);
                              const firstDesa =
                                getVillagesByKecamatan(row.kecamatanName)[0]?.desaName ||
                                '';
                              setSelectedDesa(firstDesa);
                            } else if (scopeLevel === 'kecamatan' && row.desaName) {
                              setScopeLevel('desa');
                              setSelectedDesa(row.desaName);
                            }
                          }}
                          className="cursor-pointer hover:bg-[var(--accent-soft)]/50"
                        >
                          <td className="py-2.5 pr-3">
                            <p className="font-semibold text-[var(--ink-primary)]">
                              {row.title}
                            </p>
                            <p className="text-xs text-[var(--ink-muted)]">
                              {row.subtitle}
                            </p>
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                            {row.citizensCount}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono font-semibold text-[var(--accent)] tabular-nums">
                            {row.ready}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono font-semibold text-[#D97706] tabular-nums">
                            {row.working}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                            {row.mitraCount}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                            {row.openJobs}
                          </td>
                          <td className="py-2.5 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                            {row.adminCount} admin · {row.activeTokens} token
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: DIREKTORI LINTAS DESA */}
          {activeSubTab === 'direktori' && (
            <div className="space-y-5">
              {/* Regional / Per-Village Filter Bar */}
              <section className="bi-card p-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Filter Wilayah
                    </label>
                    <select
                      value={scopeLevel}
                      onChange={(e) => setScopeLevel(e.target.value as ScopeLevel)}
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm font-semibold"
                    >
                      <option value="kabupaten">Semua Kab. Banjarnegara</option>
                      <option value="kecamatan">Filter per Kecamatan</option>
                      <option value="desa">Filter per Desa / Kelurahan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Kecamatan
                    </label>
                    <select
                      disabled={scopeLevel === 'kabupaten'}
                      value={selectedKecamatan}
                      onChange={(e) => {
                        const nextKec = e.target.value;
                        setSelectedKecamatan(nextKec);
                        const firstDesa =
                          getVillagesByKecamatan(nextKec)[0]?.desaName || '';
                        setSelectedDesa(firstDesa);
                      }}
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm font-semibold disabled:opacity-50"
                    >
                      {kecamatanList.map((k) => (
                        <option key={k.kecamatanId} value={k.kecamatanName}>
                          Kec. {k.kecamatanName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Desa / Kelurahan
                    </label>
                    <select
                      disabled={scopeLevel !== 'desa'}
                      value={selectedDesa}
                      onChange={(e) => setSelectedDesa(e.target.value)}
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm font-semibold disabled:opacity-50"
                    >
                      {desaOptionsForScope.map((v) => (
                        <option key={v.desaId} value={v.desaName}>
                          {v.desaType} {v.desaName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div className="bi-panel w-full px-3 py-2 text-xs">
                      <p className="font-semibold text-[var(--ink-primary)] truncate">
                        {scopeLabel}
                      </p>
                      <p className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                        {filteredDirectoryWorkers.length} dari {scopedWorkers.length}{' '}
                        profil · {pendingVerificationCount} butuh verifikasi
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {pendingVerificationCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs dark:border-[#92400E] dark:bg-[#451A03]/30">
                  <div>
                    <p className="font-display font-bold text-[#92400E] dark:text-[#FCD34D]">
                      {pendingVerificationCount} pendaftar menunggu verifikasi
                    </p>
                    <p className="mt-0.5 text-[var(--ink-secondary)]">
                      Akun belum terverifikasi otomatis tampil paling atas.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDirVerification((prev) =>
                          prev === 'Menunggu Verifikasi'
                            ? 'Semua'
                            : 'Menunggu Verifikasi',
                        )
                      }
                      className="bi-btn-secondary min-h-[36px] px-3 text-xs whitespace-nowrap"
                    >
                      {dirVerification === 'Menunggu Verifikasi'
                        ? 'Tampilkan Semua Status'
                        : `Fokus Antrean (${pendingVerificationCount})`}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
                <div className="relative lg:col-span-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                  <input
                    type="search"
                    value={dirSearch}
                    onChange={(e) => setDirSearch(e.target.value)}
                    placeholder="Cari nama warga, keahlian, usaha, atau desa..."
                    className="bi-input w-full min-h-[44px] pl-9 pr-3 text-sm"
                  />
                </div>

                <select
                  value={dirVerification}
                  onChange={(e) =>
                    setDirVerification(e.target.value as 'Semua' | VerificationStatus)
                  }
                  className="bi-input min-h-[44px] px-3 text-xs font-semibold"
                >
                  <option value="Semua">Semua Verifikasi (Antrean di Atas)</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                  <option value="Terverifikasi">Terverifikasi</option>
                  <option value="Ditolak">Ditolak</option>
                </select>

                <select
                  value={dirOcc}
                  onChange={(e) =>
                    setDirOcc(e.target.value as 'Semua' | SmartDesaOccupationCategory)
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

                <select
                  value={dirIntent}
                  onChange={(e) => setDirIntent(e.target.value as 'Semua' | AccountIntent)}
                  className="bi-input min-h-[44px] px-3 text-xs font-semibold"
                >
                  <option value="Semua">Semua Peran</option>
                  <option value="pencari_kerja">Warga (Pencari / Pekerja)</option>
                  <option value="pencari_tenaga">Mitra Usaha</option>
                </select>

                <button
                  type="button"
                  disabled={exportingExcel}
                  onClick={async () => {
                    setExportingExcel(true);
                    try {
                      await exportVillageReportExcel(
                        filteredDirectoryWorkers,
                        scopeLevel === 'kabupaten'
                          ? 'kabupaten-banjarnegara'
                          : scopeLevel === 'kecamatan'
                            ? `kec-${selectedKecamatan}`
                            : `${selectedKecamatan}-${selectedDesa}`,
                        {
                          scopeLabel,
                          kecamatan: selectedKecamatan,
                          desa: selectedDesa,
                          filterNote:
                            dirVerification !== 'Semua' ||
                            dirOcc !== 'Semua' ||
                            dirIntent !== 'Semua' ||
                            dirSearch.trim()
                              ? `Filter aktif: ${dirVerification} · ${dirOcc}`
                              : 'Seluruh data pada cakupan wilayah',
                        },
                      );
                    } finally {
                      setExportingExcel(false);
                    }
                  }}
                  className="bi-btn-secondary inline-flex w-full min-h-[44px] items-center justify-center gap-2 px-3 text-xs whitespace-nowrap disabled:opacity-60"
                  title="Export data hasil filter ke Excel (.xlsx) bertemplate resmi"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#16A34A]" />
                  <span>{exportingExcel ? 'Menyiapkan...' : 'Export Excel'}</span>
                </button>
              </div>

              {filteredDirectoryWorkers.length === 0 ? (
                <div className="bi-card p-8 text-center text-sm text-[var(--ink-secondary)]">
                  Tidak ada data warga atau mitra pada cakupan {scopeLabel}.
                </div>
              ) : (
                <div className="bi-card overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        <th className="px-4 py-3">Warga / Mitra &amp; Wilayah</th>
                        <th className="px-4 py-3">Peran &amp; Verifikasi</th>
                        <th className="px-4 py-3">Keahlian / Usaha</th>
                        <th className="px-4 py-3 text-right">Estimasi Upah</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {filteredDirectoryWorkers.map((w) => {
                        const sec = workerSecrets[w.workerId];
                        const isMitra = w.accountIntent === 'pencari_tenaga';
                        const isPending = w.verificationStatus === 'Menunggu Verifikasi';
                        return (
                          <tr
                            key={w.workerId}
                            className={`align-top transition-colors ${
                              isPending
                                ? 'bg-[#FFFBEB]/60 hover:bg-[#FEF3C7]/60 dark:bg-[#451A03]/20 dark:hover:bg-[#451A03]/35'
                                : 'hover:bg-[var(--surface-subtle)]/70'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                                {w.fullName}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                                Desa {w.desa || DEFAULT_DESA}, Kec.{' '}
                                {w.kecamatan || DEFAULT_KECAMATAN} · {w.dusun}
                              </p>
                              <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                                WA: {sec?.whatsappNumber || '-'}
                              </p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <p className="font-semibold text-[var(--ink-primary)]">
                                {isMitra
                                  ? 'Mitra Usaha'
                                  : w.availabilityStatus === 'SEDANG BEKERJA'
                                    ? 'Pekerja (Sedang Bekerja)'
                                    : 'Pencari Kerja (Siap Kerja)'}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                                {inferOccupationCategory(w)}
                              </p>
                              <p
                                className={`mt-0.5 text-xs font-semibold ${
                                  w.verificationStatus === 'Menunggu Verifikasi'
                                    ? 'text-[#D97706]'
                                    : w.verificationStatus === 'Terverifikasi'
                                      ? 'text-[#16A34A]'
                                      : 'text-[#DC2626]'
                                }`}
                              >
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
                              <div className="inline-flex items-center gap-1.5">
                                {isPending && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyVerifyId === w.workerId}
                                      onClick={() => handleVerify(w, 'Terverifikasi')}
                                      className="bi-btn-primary inline-flex min-h-[34px] items-center gap-1 px-2.5 text-xs"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      <span>Setujui</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyVerifyId === w.workerId}
                                      onClick={() => handleVerify(w, 'Ditolak')}
                                      className="bi-btn-secondary inline-flex min-h-[34px] items-center gap-1 px-2.5 text-xs text-[#DC2626]"
                                    >
                                      <XCircle className="h-3.5 w-3.5" />
                                      <span>Tolak</span>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onOpenPublicProfile(w)}
                                  className="bi-btn-secondary inline-flex min-h-[34px] items-center gap-1 px-2.5 text-xs"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span>Profil</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROFIL SUPERADMIN (UBAH USERNAME, PASSWORD & WHATSAPP) */}
          {activeSubTab === 'profil' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left Column (7 cols): Akun & Kata Sandi Superadmin */}
              <section className="bi-card space-y-4 p-6 lg:col-span-7">
                <div className="border-b border-[var(--border-hairline)] pb-3">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-[var(--accent)]" />
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Akun &amp; Kata Sandi Superadmin
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Perbarui username dan kata sandi login Portal Superadmin Kabupaten.
                    Username aktif saat ini:{' '}
                    <strong className="font-mono text-[var(--ink-primary)]">
                      @{superadminUsername}
                    </strong>
                  </p>
                </div>

                {credSavedMsg && (
                  <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3] px-3.5 py-2.5 text-xs font-medium text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
                    {credSavedMsg}
                  </div>
                )}
                {credErrorMsg && (
                  <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
                    {credErrorMsg}
                  </div>
                )}

                <form onSubmit={handleSaveCredentials} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Nama Tampilan Superadmin
                    </label>
                    <input
                      type="text"
                      required
                      value={credDisplayName}
                      onChange={(e) => setCredDisplayName(e.target.value)}
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Username Superadmin Baru
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={credNewUsername}
                      onChange={(e) =>
                        setCredNewUsername(e.target.value.replace(/\s+/g, ''))
                      }
                      placeholder="superadmin"
                      className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Kata Sandi Saat Ini (Wajib untuk Konfirmasi)
                    </label>
                    <input
                      type="password"
                      required
                      value={credCurrentPassword}
                      onChange={(e) => setCredCurrentPassword(e.target.value)}
                      placeholder="Masukkan kata sandi saat ini"
                      className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Kata Sandi Baru
                      </label>
                      <input
                        type="password"
                        minLength={6}
                        value={credNewPassword}
                        onChange={(e) => setCredNewPassword(e.target.value)}
                        placeholder="Kosongkan jika tetap"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Ulangi Sandi Baru
                      </label>
                      <input
                        type="password"
                        minLength={6}
                        value={credConfirmPassword}
                        onChange={(e) => setCredConfirmPassword(e.target.value)}
                        placeholder="Ulangi sandi baru"
                        className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1A1A1A] px-4 text-xs font-semibold text-white transition hover:bg-[#333333] dark:bg-[var(--accent)] dark:hover:bg-[var(--accent-hover)]"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>Perbarui Username &amp; Kata Sandi</span>
                  </button>
                </form>
              </section>

              {/* Right Column (5 cols): Kontak WhatsApp Resmi Superadmin */}
              <section className="bi-card h-fit space-y-4 p-6 lg:col-span-5">
                <div className="border-b border-[var(--border-hairline)] pb-3">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-[#16A34A]" />
                    <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      Kontak WhatsApp Resmi Superadmin
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-muted)]">
                    Nomor ini digunakan oleh seluruh Admin Desa dan calon perangkat desa
                    untuk meminta token dan bantuan teknis via WhatsApp.
                  </p>
                </div>

                {waSavedMsg && (
                  <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3] px-3.5 py-2.5 text-xs font-medium text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]">
                    {waSavedMsg}
                  </div>
                )}
                {waErrorMsg && (
                  <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
                    {waErrorMsg}
                  </div>
                )}

                <form onSubmit={handleSaveWaSettings} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                      Nomor WhatsApp Superadmin (Awali 08... atau 628...)
                    </label>
                    <input
                      type="tel"
                      required
                      value={waPhoneInput}
                      onChange={(e) => setWaPhoneInput(e.target.value)}
                      placeholder="6281327009999"
                      className="bi-input mt-1.5 w-full min-h-[44px] px-3.5 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bi-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-5 text-xs"
                  >
                    <Save className="h-4 w-4" />
                    <span>Simpan Nomor WhatsApp</span>
                  </button>
                </form>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* EDIT VILLAGE TOKEN MODAL */}
      {editingToken && (
        <div
          className="fixed inset-0 z-[300] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bi-card w-full max-w-lg rounded-b-none p-5 shadow-2xl sm:rounded-lg sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div>
                <p className="text-xs font-semibold text-[var(--accent)]">
                  {editingToken.desaType || 'Desa'} {editingToken.desa} · Kec.{' '}
                  {editingToken.kecamatan} ({editingToken.desaId})
                </p>
                <h3 className="mt-0.5 font-display text-lg font-bold text-[var(--ink-primary)]">
                  Edit Data Token Admin Desa
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingToken(null)}
                aria-label="Tutup modal edit token"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEditToken} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Kode Token Admin Desa
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                    className="bi-input min-h-[42px] flex-1 px-3 font-mono text-sm uppercase tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditCode(
                        generateVillageTokenCode(
                          editingToken.kecamatanId,
                          editingToken.desa,
                        ),
                      )
                    }
                    className="bi-btn-secondary inline-flex min-h-[42px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Acak Baru</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Status Token
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as AdminTokenStatus)}
                  className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm font-semibold"
                >
                  <option value="aktif">Aktif / Siap Pakai</option>
                  <option value="terpakai">Sudah Dipakai (Terpakai)</option>
                  <option value="nonaktif">Nonaktif</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Nama Pemegang / Admin Desa
                  </label>
                  <input
                    type="text"
                    value={editUsedByName}
                    onChange={(e) => setEditUsedByName(e.target.value)}
                    placeholder="Contoh: Kaur Kesra / Operator SID"
                    className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Username Admin (Opsional)
                  </label>
                  <input
                    type="text"
                    value={editUsedByUsername}
                    onChange={(e) => setEditUsedByUsername(e.target.value)}
                    placeholder="Contoh: admin.desa"
                    className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Catatan Superadmin (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Contoh: Diberikan kepada Sekdes tanggal 14 Des"
                  className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingToken(null)}
                  className="bi-btn-secondary min-h-[44px] flex-1 px-4 text-sm"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bi-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 px-4 text-sm"
                >
                  <Save className="h-4 w-4" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

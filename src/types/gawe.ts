export type DusunName =
  | 'Dusun 1 (RW 001)'
  | 'Dusun 2 (RW 002)'
  | 'Dusun 3 (RW 003)';

export type SmartDesaOccupationCategory =
  | 'Belum/Tidak Bekerja'
  | 'Mengurus Rumah Tangga'
  | 'Pelajar/Mahasiswa'
  | 'Pensiunan'
  | 'Petani/Pekebun'
  | 'Buruh Harian Lepas'
  | 'Wiraswasta'
  | 'Karyawan Swasta'
  | 'Pedagang'
  | 'Perangkat Desa'
  | 'Pekerjaan Lainnya';

export const CURRENT_WORK_STATUS_OPTIONS: SmartDesaOccupationCategory[] = [
  'Belum/Tidak Bekerja',
  'Mengurus Rumah Tangga',
  'Pelajar/Mahasiswa',
  'Pensiunan',
  'Petani/Pekebun',
  'Buruh Harian Lepas',
  'Wiraswasta',
  'Karyawan Swasta',
  'Pedagang',
  'Perangkat Desa',
  'Pekerjaan Lainnya',
];

export const SMARTDESA_OCCUPATIONS = CURRENT_WORK_STATUS_OPTIONS;

export type SkillCategory =
  | 'Pertanian & Perkebunan'
  | 'Konstruksi & Tukang'
  | 'UMKM & Olahan Pangan'
  | 'Jasa & Rumah Tangga';

export type AccountIntent = 'pencari_kerja' | 'pencari_tenaga' | 'keduanya';
export type WorkType = 'Harian' | 'Borongan' | 'Tetap';
export type WagePreference = 'Harian' | 'Tetap' | 'Borongan';
export type AvailabilityStatus = 'SIAP KERJA' | 'SEDANG BEKERJA';
export type VerificationStatus = 'Menunggu Verifikasi' | 'Terverifikasi' | 'Ditolak';
export type JobStatus = 'Terbuka' | 'Berjalan' | 'Ditutup' | 'Selesai';
export type ApplicationStatus =
  | 'Menunggu'
  | 'Diterima'
  | 'Ditolak'
  | 'Sudah Bekerja'
  | 'Selesai'
  | 'Dibatalkan';
export type ReportPeriodType = 'Mingguan' | 'Bulanan' | 'Triwulan';
export type AdminTokenStatus = 'aktif' | 'terpakai' | 'nonaktif';

export const DUSUN_LIST: DusunName[] = [
  'Dusun 1 (RW 001)',
  'Dusun 2 (RW 002)',
  'Dusun 3 (RW 003)',
];

export const SKILL_CATEGORIES: Record<SkillCategory, string[]> = {
  'Pertanian & Perkebunan': [
    'Buruh tani',
    'Pemetik salak & hasil kebun',
    'Penyadap nira / gula merah',
    'Perawat ternak',
    'Operator traktor / mesin panen',
  ],
  'Konstruksi & Tukang': [
    'Tukang batu',
    'Tukang kayu',
    'Kuli bangunan',
    'Tukang las',
    'Instalasi listrik',
    'Montir motor',
  ],
  'UMKM & Olahan Pangan': [
    'Tenaga produksi makanan',
    'Pengemasan produk UMKM',
    'Penjahit',
    'Penjaga toko / kasir',
    'Admin penjualan daring',
  ],
  'Jasa & Rumah Tangga': [
    'Asisten rumah tangga (ART)',
    'Pengasuh anak / lansia',
    'Tukang kebun',
    'Supir',
    'Kurir lokal',
  ],
};

export const CATEGORY_LIST: SkillCategory[] = [
  'Pertanian & Perkebunan',
  'Konstruksi & Tukang',
  'UMKM & Olahan Pangan',
  'Jasa & Rumah Tangga',
];

export const QUICK_SKILLS: string[] = [
  'Buruh tani',
  'Pemetik salak & hasil kebun',
  'Penyadap nira / gula merah',
  'Tukang batu',
  'Kuli bangunan',
  'Tenaga produksi makanan',
  'Pengemasan produk UMKM',
  'Penjahit',
  'Kurir lokal',
  'Asisten rumah tangga (ART)',
];

export const CATEGORY_IMAGES: Record<SkillCategory, string> = {
  'Pertanian & Perkebunan': '/src/assets/images/kerja_pertanian_desa_1797225536248.jpg',
  'Konstruksi & Tukang': '/src/assets/images/kerja_konstruksi_desa_1797225535571.jpg',
  'UMKM & Olahan Pangan': '/src/assets/images/kerja_umkm_desa_1797225535558.jpg',
  'Jasa & Rumah Tangga': '/src/assets/images/hero_gawekerja_desa_1797225534996.jpg',
};

export const DEFAULT_KABUPATEN = 'Kabupaten Banjarnegara';
export const DEFAULT_KECAMATAN_ID = '33.04.09';
export const DEFAULT_KECAMATAN = 'Banjarmangu';
export const DEFAULT_DESA_ID = '33.04.09.2015';
export const DEFAULT_DESA = 'Sijenggung';
export const DEFAULT_SUPERADMIN_WHATSAPP = '6281327009999';
export const DEFAULT_HERO_BANNER_IMAGE =
  '/src/assets/images/hero_gawekerja_desa_1797225534996.jpg';

export interface SiteWebSettings {
  heroBannerUrl: string;
  heroBannerAlt: string;
  heroBadgeText: string;
  heroHeadline: string;
  heroSubtitle: string;
  updatedAtIso?: string;
}

export interface AdminVillageScope {
  kecamatanId: string;
  kecamatan: string;
  desaId: string;
  desa: string;
}

export interface VillageAdminToken {
  tokenId: string;
  code: string;
  kecamatanId: string;
  kecamatan: string;
  desaId: string;
  desa: string;
  desaType?: 'Desa' | 'Kelurahan';
  status: AdminTokenStatus;
  createdBy: string;
  createdAtIso: string;
  updatedAtIso?: string;
  usedByUid?: string;
  usedByUsername?: string;
  usedByName?: string;
  usedAtIso?: string;
  note?: string;
  isDefaultKey?: boolean;
}

export interface LocalAuthAccount {
  uid: string;
  username: string;
  phone: string;
  password: string;
  displayName: string;
  isAdmin: boolean;
  isSuperadmin?: boolean;
  adminTitle?: string;
  adminKecamatanId?: string;
  adminKecamatan?: string;
  adminDesaId?: string;
  adminDesa?: string;
}

export interface WorkerProfile {
  workerId: string;
  uid: string;
  createdByUid: string;
  accountIntent: AccountIntent;
  fullName: string;
  kecamatan: string;
  desa: string;
  dusun: DusunName;
  rtRw: string;
  fullAddress: string;
  birthYear: number;
  profilePhoto: string;
  occupationCategory?: SmartDesaOccupationCategory;
  skillCategories: SkillCategory[];
  skills: string[];
  experienceNote: string;
  wagePreference: WagePreference;
  expectedWage: number;
  businessType: string;
  businessAddress: string;
  businessPhoto: string;
  neededJobTitle?: string;
  portfolioPhotos: string[];
  availabilityStatus: AvailabilityStatus;
  verificationStatus: VerificationStatus;
  isAssistedSenior: boolean;
  companionLabel: string;
  thumbsUpCount: number;
  completedJobsCount: number;
  activeJobEndDate: string;
  activeApplicationId: string;
  activeJobTitle?: string;
  lastEmploymentUpdatedIso?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkerSecret {
  workerId: string;
  uid: string;
  createdByUid: string;
  nikEncrypted: string;
  nikMasked: string;
  whatsappNumber: string;
  otpVerified: boolean;
  companionPhone: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobListing {
  jobId: string;
  employerUid: string;
  employerName: string;
  businessType: string;
  workplaceAddress: string;
  workplacePhoto: string;
  title: string;
  category: SkillCategory;
  skillsRequired: string[];
  workType: WorkType;
  wageEstimate: number;
  wageUnit: string;
  workersNeeded: number;
  acceptedCount: number;
  estimatedDays: number;
  expectedEndDate: string;
  kecamatan: string;
  desa: string;
  dusun: DusunName;
  description: string;
  coverImage: string;
  status: JobStatus;
  applyDeadlineIso?: string;
  maxApplicants?: number;
  closedReason?: 'expired' | 'applicant_limit' | 'manual';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobApplication {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  jobCategory: string;
  workType: WorkType;
  expectedEndDate: string;
  employerUid: string;
  employerName: string;
  employerWhatsapp: string;
  workerId: string;
  applicantUid: string;
  applicantName: string;
  applicantPhoto: string;
  applicantDusun: string;
  applicantSkills: string[];
  applicantWhatsapp: string;
  type: 'LAMARAN' | 'PENAWARAN_LANGSUNG';
  status: ApplicationStatus;
  reviewThumbsUp: boolean;
  reviewNote: string;
  appliedAtIso?: string;
  decidedAtIso?: string;
  canceledAtIso?: string;
  decisionNote?: string;
  hiddenForUids?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  notifId: string;
  recipientUid: string;
  senderUid: string;
  type:
    | 'LOWONGAN_COCOK'
    | 'LAMARAN_DITERIMA'
    | 'LAMARAN_DITOLAK'
    | 'PEKERJAAN_SELESAI'
    | 'PEMULIHAN_STATUS'
    | 'PENAWARAN_KERJA'
    | 'VERIFIKASI_AKUN';
  title: string;
  message: string;
  waLink: string;
  jobId: string;
  read: boolean;
  createdAt?: unknown;
}

export interface VillageReport {
  reportId: string;
  adminUid: string;
  adminName: string;
  kecamatan: string;
  desa: string;
  periodType: ReportPeriodType;
  periodLabel: string;
  totalWorkers: number;
  readyWorkers: number;
  workingWorkers: number;
  openJobs: number;
  completedJobs: number;
  notes: string;
  createdAtIso?: string;
  createdAt?: unknown;
}

export interface SaveWorkerInput {
  workerId?: string;
  accountIntent?: AccountIntent;
  fullName: string;
  nik: string;
  whatsappNumber: string;
  dusun: DusunName;
  kecamatan?: string;
  desa?: string;
  rtRw: string;
  fullAddress?: string;
  birthYear: number;
  profilePhoto?: string;
  occupationCategory?: SmartDesaOccupationCategory;
  skillCategories: SkillCategory[];
  skills: string[];
  experienceNote: string;
  wagePreference: WagePreference;
  expectedWage: number;
  businessType?: string;
  businessAddress?: string;
  businessPhoto?: string;
  neededJobTitle?: string;
  portfolioPhotos: string[];
  isAssistedSenior?: boolean;
  companionLabel?: string;
  companionPhone?: string;
  existingProfile?: WorkerProfile | null;
  existingSecret?: WorkerSecret | null;
  autoVerifyAsAdmin?: boolean;
}

export interface CreateJobInput {
  employerName: string;
  employerWhatsapp: string;
  businessType: string;
  workplaceAddress: string;
  workplacePhoto: string;
  title: string;
  category: SkillCategory;
  skillsRequired: string[];
  workType: WorkType;
  wageEstimate: number;
  wageUnit: string;
  workersNeeded: number;
  estimatedDays: number;
  applyDeadlineIso?: string;
  maxApplicants?: number;
  dusun: DusunName;
  kecamatan?: string;
  desa?: string;
  description: string;
  matchingWorkers?: WorkerProfile[];
}

export interface CreateReportInput {
  adminName: string;
  kecamatan?: string;
  desa?: string;
  periodType: ReportPeriodType;
  periodLabel: string;
  reportDate?: string;
  totalWorkers: number;
  readyWorkers: number;
  workingWorkers: number;
  openJobs: number;
  completedJobs: number;
  notes: string;
}

export type AppTab =
  | 'beranda'
  | 'tenaga'
  | 'aktivitas'
  | 'profil'
  | 'panduan'
  | 'admin'
  | 'superadmin';

export function parseManualSkills(raw: string): string[] {
  const parts = raw
    .split(/[,\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of parts) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item.slice(0, 60));
    }
    if (result.length >= 12) break;
  }
  return result;
}

const KEYWORD_CATEGORY_RULES: Array<{category: SkillCategory; keywords: string[]}> = [
  {
    category: 'Pertanian & Perkebunan',
    keywords: [
      'tani',
      'kebun',
      'salak',
      'nira',
      'gula merah',
      'ternak',
      'traktor',
      'panen',
      'sawah',
      'bajak',
      'kapulaga',
      'padi',
      'singkong',
    ],
  },
  {
    category: 'Konstruksi & Tukang',
    keywords: [
      'tukang',
      'batu',
      'kayu',
      'bangunan',
      'las',
      'listrik',
      'montir',
      'bengkel',
      'keramik',
      'cat',
      'plester',
      'talud',
      'mekanik',
    ],
  },
  {
    category: 'UMKM & Olahan Pangan',
    keywords: [
      'jahit',
      'makanan',
      'kue',
      'katering',
      'masak',
      'kemas',
      'packing',
      'umkm',
      'toko',
      'kasir',
      'admin',
      'jualan',
      'dagang',
      'olahan',
    ],
  },
  {
    category: 'Jasa & Rumah Tangga',
    keywords: [
      'art',
      'rumah tangga',
      'asuh',
      'supir',
      'sopir',
      'mengemudi',
      'setir',
      'kurir',
      'antar',
      'bersih',
      'kebun rumah',
      'laundry',
    ],
  },
];

export function inferSkillCategories(skills: string[]): SkillCategory[] {
  const matched = new Set<SkillCategory>();
  for (const raw of skills) {
    const lower = raw.toLowerCase();
    for (const cat of CATEGORY_LIST) {
      if (SKILL_CATEGORIES[cat].some((preset) => preset.toLowerCase() === lower)) {
        matched.add(cat);
      }
    }
    for (const rule of KEYWORD_CATEGORY_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        matched.add(rule.category);
      }
    }
  }
  return matched.size > 0 ? Array.from(matched) : ['Jasa & Rumah Tangga'];
}

export function inferOccupationCategory(
  worker: WorkerProfile,
): SmartDesaOccupationCategory {
  if (worker.occupationCategory) return worker.occupationCategory;
  if (worker.accountIntent === 'pencari_tenaga') return 'Wiraswasta';
  if (worker.availabilityStatus === 'SIAP KERJA') return 'Belum/Tidak Bekerja';
  if (worker.skillCategories.includes('Pertanian & Perkebunan')) return 'Petani/Pekebun';
  if (worker.wagePreference === 'Tetap') return 'Karyawan Swasta';
  return 'Buruh Harian Lepas';
}

export function getProfileHeadline(worker: WorkerProfile): {
  roleBadge: string;
  statusDetail: string;
  isWorkerActive: boolean;
} {
  if (worker.accountIntent === 'pencari_tenaga') {
    return {
      roleBadge: 'Mitra Usaha',
      statusDetail: 'Pemberi Kerja',
      isWorkerActive: false,
    };
  }
  if (worker.availabilityStatus === 'SEDANG BEKERJA') {
    return {
      roleBadge: 'Pekerja',
      statusDetail: 'Sudah Dapat Kerja',
      isWorkerActive: true,
    };
  }
  return {
    roleBadge: 'Pencari Kerja',
    statusDetail: 'Siap Kerja',
    isWorkerActive: false,
  };
}

export function buildApplicantCountsByJob(
  applications: JobApplication[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const app of applications) {
    if (app.type !== 'LAMARAN') continue;
    if (
      app.status !== 'Menunggu' &&
      app.status !== 'Diterima' &&
      app.status !== 'Selesai'
    ) {
      continue;
    }
    counts[app.jobId] = (counts[app.jobId] || 0) + 1;
  }
  return counts;
}

export function getJobApplicationAvailability(
  job: JobListing,
  applicantCount = 0,
  nowMs = Date.now(),
): {
  isOpen: boolean;
  isClosed: boolean;
  isExpired: boolean;
  isApplicantLimitReached: boolean;
  isQuotaFull: boolean;
  applicantCount: number;
  maxApplicants: number;
  deadlineMs: number | null;
  closedLabel: string;
} {
  const workersNeeded = Math.max(1, job.workersNeeded || 1);
  const acceptedCount = job.acceptedCount || 0;
  const isQuotaFull = acceptedCount >= workersNeeded;
  const parsedDeadline = job.applyDeadlineIso ? Date.parse(job.applyDeadlineIso) : NaN;
  const deadlineMs = Number.isFinite(parsedDeadline) ? parsedDeadline : null;
  const isExpired = deadlineMs !== null && nowMs >= deadlineMs;
  const maxApplicants = Math.max(0, Number(job.maxApplicants) || 0);
  const isApplicantLimitReached = maxApplicants > 0 && applicantCount >= maxApplicants;

  const isClosed =
    job.status === 'Selesai' ||
    job.status === 'Berjalan' ||
    job.status === 'Ditutup' ||
    isQuotaFull ||
    isExpired ||
    isApplicantLimitReached;

  const isOpen = job.status === 'Terbuka' && !isClosed;

  let closedLabel = 'Lowongan Terbuka';
  if (job.status === 'Selesai') {
    closedLabel = 'Selesai';
  } else if (isQuotaFull || job.status === 'Berjalan') {
    closedLabel = 'Kuota Terpenuhi';
  } else if (isExpired || (job.status === 'Ditutup' && job.closedReason === 'expired')) {
    closedLabel = 'Batas Waktu Berakhir';
  } else if (
    isApplicantLimitReached ||
    (job.status === 'Ditutup' && job.closedReason === 'applicant_limit')
  ) {
    closedLabel = 'Batas Pelamar Penuh';
  } else if (job.status === 'Ditutup') {
    closedLabel = 'Ditutup Mitra';
  }

  return {
    isOpen,
    isClosed,
    isExpired,
    isApplicantLimitReached,
    isQuotaFull,
    applicantCount,
    maxApplicants,
    deadlineMs,
    closedLabel,
  };
}

export function formatDeadlineLabelId(iso?: string): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

import {addDaysIso, buildWaLink, maskNik, normalizeWhatsapp} from '../lib/utils';
import {BANJARNEGARA_VILLAGES} from '../data/banjarnegaraWilayah';
import {
  buildApplicantCountsByJob,
  DEFAULT_DESA,
  DEFAULT_DESA_ID,
  DEFAULT_HERO_BANNER_IMAGE,
  DEFAULT_KECAMATAN,
  DEFAULT_KECAMATAN_ID,
  DEFAULT_SUPERADMIN_WHATSAPP,
  getJobApplicationAvailability,
  type SiteWebSettings,
  type AccountIntent,
  type AdminTokenStatus,
  type AvailabilityStatus,
  type CreateJobInput,
  type DusunName,
  type JobApplication,
  type JobListing,
  type LocalAuthAccount,
  type NotificationItem,
  type ReportPeriodType,
  type SaveWorkerInput,
  type SkillCategory,
  type SmartDesaOccupationCategory,
  type VerificationStatus,
  type VillageAdminToken,
  type VillageReport,
  type WagePreference,
  type WorkerProfile,
  type WorkerSecret,
} from '../types/gawe';
import {
  buildDefaultVillageTokenCode,
  generateVillageTokenCode,
  getVillageRegistryEntry,
  verifyVillageAdminCode,
} from '../data/villageAdminCodes';
import {buildBanjarnegaraPilotSeed} from '../data/banjarnegaraPilotSeed';

export type DemoRoleKey = 'warga' | 'mitra' | 'admin' | 'superadmin';

export interface DemoAccountPreset {
  key: DemoRoleKey;
  uid: string;
  label: string;
  roleSummary: string;
  username: string;
  password: string;
  isAdmin: boolean;
  isSuperadmin?: boolean;
}

export const DEMO_ACCOUNTS: DemoAccountPreset[] = [
  {
    key: 'warga',
    uid: 'sijenggung_w_rudi',
    label: 'Rudi Hartono',
    roleSummary: 'Pencari Kerja · Dusun 1 (RW 001)',
    username: 'rudi',
    password: '123456',
    isAdmin: false,
  },
  {
    key: 'mitra',
    uid: 'sijenggung_w_budi',
    label: 'Budi Santoso',
    roleSummary: 'Mitra Usaha · Kebun Salak & Gula Merah',
    username: 'budimitra',
    password: '123456',
    isAdmin: false,
  },
  {
    key: 'admin',
    uid: 'sijenggung_admin',
    label: 'Admin Desa Sijenggung',
    roleSummary: 'Operator SID Desa Sijenggung',
    username: 'admin.sijenggung',
    password: '123456',
    isAdmin: true,
  },
  {
    key: 'superadmin',
    uid: 'sidakerja_superadmin',
    label: 'Superadmin Kabupaten',
    roleSummary: 'Pengelola Token & Wilayah Banjarnegara',
    username: 'superadmin',
    password: 'superadmin123',
    isAdmin: false,
    isSuperadmin: true,
  },
];

export interface DemoDatabaseState {
  accounts: LocalAuthAccount[];
  workers: WorkerProfile[];
  secrets: Record<string, WorkerSecret>;
  jobs: JobListing[];
  jobContacts: Record<string, string>;
  applications: JobApplication[];
  notifications: NotificationItem[];
  reports: VillageReport[];
  adminTokens: VillageAdminToken[];
  siteSettings: SiteWebSettings;
}

export const DEFAULT_SITE_WEB_SETTINGS: SiteWebSettings = {
  heroBannerUrl: DEFAULT_HERO_BANNER_IMAGE,
  heroBannerAlt: 'Suasana kerja dan potensi ekonomi Kabupaten Banjarnegara',
  heroBadgeText: 'KABUPATEN BANJARNEGARA',
  heroHeadline: 'Bursa Kerja & Data Tenaga Kerja Banjarnegara',
  heroSubtitle:
    'Temukan lowongan lokal dan pantau serapan kerja di 20 kecamatan Banjarnegara.',
};

export const STORAGE_KEY = 'sidakerja_banjarnegara_v3';

const LEGACY_STORAGE_KEYS = [
  'sidakerja_sijenggung_v2',
  'sidakerja_sijenggung_v1',
  'lawanggawe_local_db_v5',
  'lawanggawe_local_db_v4',
  'lawanggawe_session_uid_v1',
  'gawekerja_local_db_v1',
];

function clearLegacyStorage(): void {
  try {
    for (const key of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

export function buildAllVillageDefaultTokens(): VillageAdminToken[] {
  return BANJARNEGARA_VILLAGES.map((v) => {
    const isSijenggung = v.desaId === DEFAULT_DESA_ID;
    return {
      tokenId: isSijenggung ? 'tok_sijenggung_default' : `tok_${v.desaId.replace(/\./g, '_')}`,
      code: buildDefaultVillageTokenCode(v.kecamatanId, v.desaId, v.desaName),
      kecamatanId: v.kecamatanId,
      kecamatan: v.kecamatanName,
      desaId: v.desaId,
      desa: v.desaName,
      desaType: v.desaType,
      status: 'aktif',
      createdBy: 'sidakerja_superadmin',
      createdAtIso: '2026-11-01',
      usedByName: isSijenggung ? 'Admin Pemerintah Desa Sijenggung' : undefined,
      usedByUsername: isSijenggung ? 'admin.sijenggung' : undefined,
      note: isSijenggung
        ? 'Token resmi utama Desa Sijenggung (dapat dipakai ulang)'
        : `Token registrasi resmi ${v.desaType} ${v.desaName}`,
      isDefaultKey: true,
    };
  });
}

export function createInitialDemoDatabase(): DemoDatabaseState {
  const accounts: LocalAuthAccount[] = [
    {
      uid: 'sijenggung_w_rudi',
      username: 'rudi',
      phone: '6281327001001',
      password: '123456',
      displayName: 'Rudi Hartono',
      isAdmin: false,
    },
    {
      uid: 'sijenggung_w_siti',
      username: 'siti',
      phone: '6281327001002',
      password: '123456',
      displayName: 'Siti Aminah',
      isAdmin: false,
    },
    {
      uid: 'sijenggung_w_bagas',
      username: 'bagas',
      phone: '6281327001003',
      password: '123456',
      displayName: 'Bagas Saputra',
      isAdmin: false,
    },
    {
      uid: 'sijenggung_w_budi',
      username: 'budimitra',
      phone: '6281327002001',
      password: '123456',
      displayName: 'Budi Santoso',
      isAdmin: false,
    },
    {
      uid: 'sijenggung_w_dewi',
      username: 'dewimitra',
      phone: '6281327002002',
      password: '123456',
      displayName: 'Katering Mbak Dewi',
      isAdmin: false,
    },
    {
      uid: 'sijenggung_admin',
      username: 'admin.sijenggung',
      phone: '6281327009000',
      password: '123456',
      displayName: 'Admin Pemerintah Desa Sijenggung',
      isAdmin: true,
      adminTitle: 'Operator SID & Kaur Kesra',
      adminKecamatanId: DEFAULT_KECAMATAN_ID,
      adminKecamatan: DEFAULT_KECAMATAN,
      adminDesaId: DEFAULT_DESA_ID,
      adminDesa: DEFAULT_DESA,
    },
    {
      uid: 'sidakerja_superadmin',
      username: 'superadmin',
      phone: DEFAULT_SUPERADMIN_WHATSAPP,
      password: 'superadmin123',
      displayName: 'Superadmin SIDAKERJA Kab. Banjarnegara',
      isAdmin: false,
      isSuperadmin: true,
      adminTitle: 'Superadmin Kabupaten Banjarnegara',
    },
  ];

  const workers: WorkerProfile[] = [
    {
      workerId: 'sijenggung_w_rudi',
      uid: 'sijenggung_w_rudi',
      createdByUid: 'sijenggung_w_rudi',
      accountIntent: 'pencari_kerja',
      fullName: 'Rudi Hartono',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 1 (RW 001)',
      rtRw: 'RT 02 / RW 001',
      fullAddress: 'Dekat Masjid Al-Huda, Dusun 1, Desa Sijenggung',
      birthYear: 1986,
      profilePhoto: '',
      occupationCategory: 'Belum/Tidak Bekerja',
      skillCategories: ['Konstruksi & Tukang'],
      skills: ['Tukang batu', 'Tukang kayu', 'Kuli bangunan'],
      experienceNote:
        'Berpengalaman renovasi rumah warga, plester dinding, dan perbaikan talud saluran air.',
      wagePreference: 'Harian',
      expectedWage: 135000,
      businessType: '',
      businessAddress: '',
      businessPhoto: '',
      portfolioPhotos: [],
      availabilityStatus: 'SIAP KERJA',
      verificationStatus: 'Terverifikasi',
      isAssistedSenior: false,
      companionLabel: '',
      thumbsUpCount: 9,
      completedJobsCount: 11,
      activeJobEndDate: '',
      activeApplicationId: '',
    },
    {
      workerId: 'sijenggung_w_siti',
      uid: 'sijenggung_w_siti',
      createdByUid: 'sijenggung_w_siti',
      accountIntent: 'pencari_kerja',
      fullName: 'Siti Aminah',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 2 (RW 002)',
      rtRw: 'RT 03 / RW 002',
      fullAddress: 'Gang Posyandu RT 03/RW 002, Dusun 2, Desa Sijenggung',
      birthYear: 1994,
      profilePhoto: '',
      occupationCategory: 'Belum/Tidak Bekerja',
      skillCategories: ['UMKM & Olahan Pangan'],
      skills: ['Tenaga produksi makanan', 'Pengemasan produk UMKM', 'Penjahit'],
      experienceNote:
        'Terbiasa mengemas olahan singkong dan gula semut serta menjahit pakaian harian.',
      wagePreference: 'Harian',
      expectedWage: 95000,
      businessType: '',
      businessAddress: '',
      businessPhoto: '',
      portfolioPhotos: [],
      availabilityStatus: 'SIAP KERJA',
      verificationStatus: 'Terverifikasi',
      isAssistedSenior: false,
      companionLabel: '',
      thumbsUpCount: 6,
      completedJobsCount: 7,
      activeJobEndDate: '',
      activeApplicationId: '',
    },
    {
      workerId: 'sijenggung_w_bagas',
      uid: 'sijenggung_w_bagas',
      createdByUid: 'sijenggung_w_bagas',
      accountIntent: 'pencari_kerja',
      fullName: 'Bagas Saputra',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 3 (RW 003)',
      rtRw: 'RT 01 / RW 003',
      fullAddress: 'Dekat Kebun Salak Blok Timur RT 01/RW 003, Dusun 3',
      birthYear: 1997,
      profilePhoto: '',
      occupationCategory: 'Buruh Harian Lepas',
      skillCategories: ['Pertanian & Perkebunan', 'Jasa & Rumah Tangga'],
      skills: ['Buruh tani', 'Pemetik salak & hasil kebun', 'Kurir lokal'],
      experienceNote:
        'Aktif membantu panen salak pondoh, penyiangan kebun kapulaga, dan angkut hasil kebun.',
      wagePreference: 'Harian',
      expectedWage: 105000,
      businessType: '',
      businessAddress: '',
      businessPhoto: '',
      portfolioPhotos: [],
      availabilityStatus: 'SEDANG BEKERJA',
      verificationStatus: 'Terverifikasi',
      isAssistedSenior: false,
      companionLabel: '',
      thumbsUpCount: 5,
      completedJobsCount: 8,
      activeJobEndDate: '',
      activeApplicationId: '',
    },
    {
      workerId: 'sijenggung_w_tarmin',
      uid: 'sijenggung_w_tarmin',
      createdByUid: 'sijenggung_admin',
      accountIntent: 'pencari_kerja',
      fullName: 'Mbah Tarmin',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 3 (RW 003)',
      rtRw: 'RT 02 / RW 003',
      fullAddress: 'Area Persawahan Dusun 3 RT 02/RW 003, Desa Sijenggung',
      birthYear: 1962,
      profilePhoto: '',
      occupationCategory: 'Petani/Pekebun',
      skillCategories: ['Pertanian & Perkebunan'],
      skills: ['Buruh tani', 'Perawat ternak'],
      experienceNote:
        'Terbiasa merawat tanaman kebun dan kambing ternak milik warga secara harian.',
      wagePreference: 'Harian',
      expectedWage: 90000,
      businessType: '',
      businessAddress: '',
      businessPhoto: '',
      portfolioPhotos: [],
      availabilityStatus: 'SIAP KERJA',
      verificationStatus: 'Terverifikasi',
      isAssistedSenior: true,
      companionLabel: 'Kadus 3 (Pondeh)',
      thumbsUpCount: 7,
      completedJobsCount: 12,
      activeJobEndDate: '',
      activeApplicationId: '',
    },
    {
      workerId: 'sijenggung_w_fajar',
      uid: 'sijenggung_w_fajar',
      createdByUid: 'sijenggung_w_fajar',
      accountIntent: 'pencari_kerja',
      fullName: 'Fajar Nugroho',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 2 (RW 002)',
      rtRw: 'RT 04 / RW 002',
      fullAddress: 'Jl. Balai Desa Sijenggung RT 04/RW 002',
      birthYear: 2000,
      profilePhoto: '',
      occupationCategory: 'Pelajar/Mahasiswa',
      skillCategories: ['UMKM & Olahan Pangan', 'Jasa & Rumah Tangga'],
      skills: ['Admin penjualan daring', 'Kurir lokal'],
      experienceNote:
        'Siap membantu pengantaran paket UMKM dan pengelolaan pesanan WhatsApp.',
      wagePreference: 'Borongan',
      expectedWage: 85000,
      businessType: '',
      businessAddress: '',
      businessPhoto: '',
      portfolioPhotos: [],
      availabilityStatus: 'SIAP KERJA',
      verificationStatus: 'Menunggu Verifikasi',
      isAssistedSenior: false,
      companionLabel: '',
      thumbsUpCount: 1,
      completedJobsCount: 2,
      activeJobEndDate: '',
      activeApplicationId: '',
    },
    {
      workerId: 'sijenggung_w_budi',
      uid: 'sijenggung_w_budi',
      createdByUid: 'sijenggung_w_budi',
      accountIntent: 'pencari_tenaga',
      fullName: 'Budi Santoso',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 1 (RW 001)',
      rtRw: 'RT 01 / RW 001',
      fullAddress: 'Jl. Raya Sijenggung KM 1 RT 01/RW 001, Dusun 1',
      birthYear: 1981,
      profilePhoto: '',
      occupationCategory: 'Petani/Pekebun',
      skillCategories: [],
      skills: [],
      experienceNote: '',
      wagePreference: 'Harian',
      expectedWage: 110000,
      businessType: 'Kebun Salak & Pengolahan Gula Merah Sijenggung',
      businessAddress: 'Dusun 1 RT 01/RW 001, Desa Sijenggung',
      businessPhoto: '',
      neededJobTitle: 'Pemetik Salak & Tenaga Olah Nira',
      portfolioPhotos: [],
      availabilityStatus: 'SIAP KERJA',
      verificationStatus: 'Terverifikasi',
      isAssistedSenior: false,
      companionLabel: '',
      thumbsUpCount: 11,
      completedJobsCount: 15,
      activeJobEndDate: '',
      activeApplicationId: '',
    },
    {
      workerId: 'sijenggung_w_dewi',
      uid: 'sijenggung_w_dewi',
      createdByUid: 'sijenggung_w_dewi',
      accountIntent: 'pencari_tenaga',
      fullName: 'Katering Mbak Dewi',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 2 (RW 002)',
      rtRw: 'RT 02 / RW 002',
      fullAddress: 'Depan Lapangan Desa Sijenggung RT 02/RW 002, Dusun 2',
      birthYear: 1988,
      profilePhoto: '',
      occupationCategory: 'Pedagang',
      skillCategories: [],
      skills: [],
      experienceNote: '',
      wagePreference: 'Tetap',
      expectedWage: 1650000,
      businessType: 'Katering & Olahan Singkong Sijenggung',
      businessAddress: 'Depan Lapangan Desa RT 02/RW 002, Dusun 2, Sijenggung',
      businessPhoto: '',
      neededJobTitle: 'Tenaga Dapur & Pengemasan Produk',
      portfolioPhotos: [],
      availabilityStatus: 'SIAP KERJA',
      verificationStatus: 'Terverifikasi',
      isAssistedSenior: false,
      companionLabel: '',
      thumbsUpCount: 8,
      completedJobsCount: 9,
      activeJobEndDate: '',
      activeApplicationId: '',
    },
  ];

  const secrets: Record<string, WorkerSecret> = {
    sijenggung_w_rudi: {
      workerId: 'sijenggung_w_rudi',
      uid: 'sijenggung_w_rudi',
      createdByUid: 'sijenggung_w_rudi',
      nikEncrypted: 'enc_sha256_sijenggung_rudi',
      nikMasked: maskNik('3304091205860001'),
      whatsappNumber: '6281327001001',
      otpVerified: true,
      companionPhone: '',
    },
    sijenggung_w_siti: {
      workerId: 'sijenggung_w_siti',
      uid: 'sijenggung_w_siti',
      createdByUid: 'sijenggung_w_siti',
      nikEncrypted: 'enc_sha256_sijenggung_siti',
      nikMasked: maskNik('3304095403940002'),
      whatsappNumber: '6281327001002',
      otpVerified: true,
      companionPhone: '',
    },
    sijenggung_w_bagas: {
      workerId: 'sijenggung_w_bagas',
      uid: 'sijenggung_w_bagas',
      createdByUid: 'sijenggung_w_bagas',
      nikEncrypted: 'enc_sha256_sijenggung_bagas',
      nikMasked: maskNik('3304091807970003'),
      whatsappNumber: '6281327001003',
      otpVerified: true,
      companionPhone: '',
    },
    sijenggung_w_tarmin: {
      workerId: 'sijenggung_w_tarmin',
      uid: 'sijenggung_w_tarmin',
      createdByUid: 'sijenggung_admin',
      nikEncrypted: 'enc_sha256_sijenggung_tarmin',
      nikMasked: maskNik('3304090504620004'),
      whatsappNumber: '6281327001004',
      otpVerified: true,
      companionPhone: '6281327009003',
    },
    sijenggung_w_fajar: {
      workerId: 'sijenggung_w_fajar',
      uid: 'sijenggung_w_fajar',
      createdByUid: 'sijenggung_w_fajar',
      nikEncrypted: 'enc_sha256_sijenggung_fajar',
      nikMasked: maskNik('3304091109000005'),
      whatsappNumber: '6281327001005',
      otpVerified: true,
      companionPhone: '',
    },
    sijenggung_w_budi: {
      workerId: 'sijenggung_w_budi',
      uid: 'sijenggung_w_budi',
      createdByUid: 'sijenggung_w_budi',
      nikEncrypted: 'enc_sha256_sijenggung_budi',
      nikMasked: maskNik('3304092102810006'),
      whatsappNumber: '6281327002001',
      otpVerified: true,
      companionPhone: '',
    },
    sijenggung_w_dewi: {
      workerId: 'sijenggung_w_dewi',
      uid: 'sijenggung_w_dewi',
      createdByUid: 'sijenggung_w_dewi',
      nikEncrypted: 'enc_sha256_sijenggung_dewi',
      nikMasked: maskNik('3304094908880007'),
      whatsappNumber: '6281327002002',
      otpVerified: true,
      companionPhone: '',
    },
  };

  const jobs: JobListing[] = [
    {
      jobId: 'sijenggung_job_salak',
      employerUid: 'sijenggung_w_budi',
      employerName: 'Budi Santoso',
      businessType: 'Kebun Salak & Pengolahan Gula Merah',
      workplaceAddress: 'Blok Kebun Salak RT 01/RW 001, Dusun 1, Desa Sijenggung',
      workplacePhoto: '/src/assets/images/kerja_pertanian_desa_1797225536248.jpg',
      title: 'Pemetik Salak Pondoh & Sortir Hasil Kebun',
      category: 'Pertanian & Perkebunan',
      skillsRequired: ['Pemetik salak & hasil kebun', 'Buruh tani'],
      workType: 'Harian',
      wageEstimate: 110000,
      wageUnit: 'per hari',
      workersNeeded: 4,
      acceptedCount: 1,
      estimatedDays: 6,
      expectedEndDate: addDaysIso(6),
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 1 (RW 001)',
      description:
        'Kerja panen salak pondoh pukul 07.00–14.00 WIB. Tersedia makan siang dan air minum di lokasi kebun.',
      coverImage: '/src/assets/images/kerja_pertanian_desa_1797225536248.jpg',
      status: 'Terbuka',
    },
    {
      jobId: 'sijenggung_job_katering',
      employerUid: 'sijenggung_w_dewi',
      employerName: 'Katering Mbak Dewi',
      businessType: 'Katering & Olahan Singkong Sijenggung',
      workplaceAddress: 'Depan Lapangan Desa Sijenggung RT 02/RW 002, Dusun 2',
      workplacePhoto: '/src/assets/images/kerja_umkm_desa_1797225535558.jpg',
      title: 'Tenaga Dapur & Pengemasan Olahan Singkong',
      category: 'UMKM & Olahan Pangan',
      skillsRequired: ['Tenaga produksi makanan', 'Pengemasan produk UMKM'],
      workType: 'Tetap',
      wageEstimate: 1650000,
      wageUnit: 'per bulan',
      workersNeeded: 2,
      acceptedCount: 0,
      estimatedDays: 30,
      expectedEndDate: addDaysIso(30),
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 2 (RW 002)',
      description:
        'Membantu produksi kripik singkong dan pengemasan snack kotak desa. Jam kerja 07.30–15.00 WIB.',
      coverImage: '/src/assets/images/kerja_umkm_desa_1797225535558.jpg',
      status: 'Terbuka',
    },
    {
      jobId: 'sijenggung_job_talud',
      employerUid: 'sijenggung_w_budi',
      employerName: 'Budi Santoso',
      businessType: 'Perbaikan Akses Kebun & Talud',
      workplaceAddress: 'Akses Jalan Kebun Dusun 1, Desa Sijenggung',
      workplacePhoto: '/src/assets/images/kerja_konstruksi_desa_1797225535571.jpg',
      title: 'Tukang Batu & Kenek Perbaikan Talud Kebun',
      category: 'Konstruksi & Tukang',
      skillsRequired: ['Tukang batu', 'Kuli bangunan'],
      workType: 'Borongan',
      wageEstimate: 650000,
      wageUnit: 'borongan',
      workersNeeded: 2,
      acceptedCount: 0,
      estimatedDays: 5,
      expectedEndDate: addDaysIso(5),
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 1 (RW 001)',
      description:
        'Pemasangan batu kali dan plester talud sepanjang 12 meter di jalur kebun Dusun 1.',
      coverImage: '/src/assets/images/kerja_konstruksi_desa_1797225535571.jpg',
      status: 'Terbuka',
    },
    {
      jobId: 'sijenggung_job_kapulaga',
      employerUid: 'sijenggung_w_dewi',
      employerName: 'Katering Mbak Dewi',
      businessType: 'Pengantaran Paket & Pesanan Desa',
      workplaceAddress: 'Balai Desa Sijenggung – Dusun 3',
      workplacePhoto: '/src/assets/images/hero_gawekerja_desa_1797225534996.jpg',
      title: 'Kurir Antar Pesanan UMKM & Sembako Desa',
      category: 'Jasa & Rumah Tangga',
      skillsRequired: ['Kurir lokal'],
      workType: 'Harian',
      wageEstimate: 95000,
      wageUnit: 'per hari',
      workersNeeded: 1,
      acceptedCount: 0,
      estimatedDays: 7,
      expectedEndDate: addDaysIso(7),
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      dusun: 'Dusun 2 (RW 002)',
      description:
        'Pengantaran pesanan snack dan sembako wilayah Desa Sijenggung dan Kecamatan Banjarmangu menggunakan motor.',
      coverImage: '/src/assets/images/hero_gawekerja_desa_1797225534996.jpg',
      status: 'Terbuka',
    },
  ];

  const jobContacts: Record<string, string> = {
    sijenggung_job_salak: '6281327002001',
    sijenggung_job_katering: '6281327002002',
    sijenggung_job_talud: '6281327002001',
    sijenggung_job_kapulaga: '6281327002002',
  };

  const applications: JobApplication[] = [
    {
      applicationId: 'sijenggung_w_rudi_sijenggung_job_talud',
      jobId: 'sijenggung_job_talud',
      jobTitle: 'Tukang Batu & Kenek Perbaikan Talud Kebun',
      jobCategory: 'Konstruksi & Tukang',
      workType: 'Borongan',
      expectedEndDate: addDaysIso(5),
      employerUid: 'sijenggung_w_budi',
      employerName: 'Budi Santoso',
      employerWhatsapp: '6281327002001',
      workerId: 'sijenggung_w_rudi',
      applicantUid: 'sijenggung_w_rudi',
      applicantName: 'Rudi Hartono',
      applicantPhoto: '',
      applicantDusun: 'Dusun 1 (RW 001) (RT 02 / RW 001)',
      applicantSkills: ['Tukang batu', 'Tukang kayu', 'Kuli bangunan'],
      applicantWhatsapp: '6281327001001',
      type: 'LAMARAN',
      status: 'Menunggu',
      reviewThumbsUp: false,
      reviewNote: '',
      appliedAtIso: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      notifId: 'sijenggung_notif_1',
      recipientUid: 'sijenggung_w_rudi',
      senderUid: 'sijenggung_w_budi',
      type: 'LOWONGAN_COCOK',
      title: 'Lowongan Baru: Tukang Batu & Kenek Perbaikan Talud Kebun',
      message:
        'Ada lowongan baru di Dusun 1 (RW 001) Desa Sijenggung dari Budi Santoso.',
      waLink: buildWaLink(
        '6281327002001',
        'Halo Budi Santoso, saya Rudi Hartono tertarik melamar lowongan Tukang Batu & Kenek Perbaikan Talud Kebun di SIDAKERJA Desa Sijenggung.',
      ),
      jobId: 'sijenggung_job_talud',
      read: false,
    },
  ];

  const reports: VillageReport[] = [
    {
      reportId: 'sijenggung_rep_nov2026',
      adminUid: 'sijenggung_admin',
      adminName: 'Admin Pemerintah Desa Sijenggung',
      kecamatan: DEFAULT_KECAMATAN,
      desa: DEFAULT_DESA,
      periodType: 'Bulanan',
      periodLabel: 'November 2026',
      totalWorkers: 5,
      readyWorkers: 4,
      workingWorkers: 1,
      openJobs: 4,
      completedJobs: 38,
      notes:
        'Penyerapan tenaga kerja sektor perkebunan salak, olahan pangan UMKM, dan konstruksi talud di Dusun 1–3 Desa Sijenggung berjalan baik.',
      createdAtIso: '2026-11-30',
    },
  ];

  const adminTokens = buildAllVillageDefaultTokens();
  const pilot = buildBanjarnegaraPilotSeed();

  return {
    accounts,
    workers: [...workers, ...pilot.workers],
    secrets: {...secrets, ...pilot.secrets},
    jobs: [...jobs, ...pilot.jobs],
    jobContacts: {...jobContacts, ...pilot.jobContacts},
    applications: [...applications, ...pilot.applications],
    notifications,
    reports,
    adminTokens,
    siteSettings: {...DEFAULT_SITE_WEB_SETTINGS},
  };
}

function mergeAllVillageTokens(existingTokens: VillageAdminToken[]): VillageAdminToken[] {
  const defaults = buildAllVillageDefaultTokens();
  const byTokenId = new Map<string, VillageAdminToken>();
  const coveredDesaIds = new Set<string>();

  for (const tok of existingTokens) {
    byTokenId.set(tok.tokenId, tok);
    coveredDesaIds.add(tok.desaId);
  }

  for (const def of defaults) {
    if (!coveredDesaIds.has(def.desaId) && !byTokenId.has(def.tokenId)) {
      byTokenId.set(def.tokenId, def);
    }
  }

  return Array.from(byTokenId.values());
}

export function syncAutoClosedJobs(
  jobs: JobListing[],
  applications: JobApplication[],
  nowMs = Date.now(),
): {jobs: JobListing[]; changed: boolean} {
  const counts = buildApplicantCountsByJob(applications);
  let changed = false;

  const nextJobs = jobs.map((job) => {
    if (job.status !== 'Terbuka') return job;
    const avail = getJobApplicationAvailability(job, counts[job.jobId] || 0, nowMs);
    if (avail.isExpired) {
      changed = true;
      return {
        ...job,
        status: 'Ditutup' as const,
        closedReason: 'expired' as const,
      };
    }
    if (avail.isApplicantLimitReached) {
      changed = true;
      return {
        ...job,
        status: 'Ditutup' as const,
        closedReason: 'applicant_limit' as const,
      };
    }
    return job;
  });

  return {jobs: nextJobs, changed};
}

export function demoSyncExpiredJobs(
  dbState: DemoDatabaseState,
): DemoDatabaseState | null {
  const {jobs, changed} = syncAutoClosedJobs(dbState.jobs, dbState.applications);
  if (!changed) return null;
  const next: DemoDatabaseState = {...dbState, jobs};
  saveDemoDatabase(next);
  return next;
}

export function loadDemoDatabase(): DemoDatabaseState {
  clearLegacyStorage();
  const seeded = createInitialDemoDatabase();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoDatabaseState>;
      if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.workers)) {
        const hasSuperadmin = parsed.accounts.some((a) => a.isSuperadmin);
        const superadminAccount = seeded.accounts.find((a) => a.isSuperadmin);
        const normalizedAccounts = parsed.accounts.map((acc) => {
          if (!acc.isAdmin) return acc;
          return {
            ...acc,
            adminKecamatanId: acc.adminKecamatanId || DEFAULT_KECAMATAN_ID,
            adminKecamatan: acc.adminKecamatan || DEFAULT_KECAMATAN,
            adminDesaId: acc.adminDesaId || DEFAULT_DESA_ID,
            adminDesa: acc.adminDesa || DEFAULT_DESA,
          };
        });
        if (!hasSuperadmin && superadminAccount) {
          normalizedAccounts.push(superadminAccount);
        }
        const adminTokens =
          Array.isArray(parsed.adminTokens) && parsed.adminTokens.length > 0
            ? mergeAllVillageTokens(parsed.adminTokens)
            : seeded.adminTokens;
        const normalizedApplications = Array.isArray(parsed.applications)
          ? parsed.applications.map((a) => ({
              ...a,
              appliedAtIso:
                a.appliedAtIso ||
                (typeof a.createdAt === 'string' && a.createdAt
                  ? a.createdAt
                  : a.status === 'Menunggu'
                    ? new Date().toISOString()
                    : undefined),
            }))
          : seeded.applications;
        const rawJobs = Array.isArray(parsed.jobs) ? parsed.jobs : seeded.jobs;
        const synced = syncAutoClosedJobs(rawJobs, normalizedApplications);

        const loaded: DemoDatabaseState = {
          accounts: normalizedAccounts,
          workers: parsed.workers,
          secrets: parsed.secrets || seeded.secrets,
          jobs: synced.jobs,
          jobContacts: parsed.jobContacts || seeded.jobContacts,
          applications: normalizedApplications,
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : seeded.notifications,
          reports: Array.isArray(parsed.reports) ? parsed.reports : seeded.reports,
          adminTokens,
          siteSettings: {
            ...DEFAULT_SITE_WEB_SETTINGS,
            ...(parsed.siteSettings || {}),
          },
        };
        if (synced.changed) {
          saveDemoDatabase(loaded);
        }
        return loaded;
      }
    }
  } catch {
    // ignore
  }
  saveDemoDatabase(seeded);
  return seeded;
}

export const REALTIME_SYNC_CHANNEL = 'sidakerja_banjarnegara_sync_v1';

export function saveDemoDatabase(dbState: DemoDatabaseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dbState));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(REALTIME_SYNC_CHANNEL);
      ch.postMessage({type: 'db_updated', ts: Date.now()});
      ch.close();
    }
  } catch {
    // ignore
  }
}

export function resetDemoDatabase(): DemoDatabaseState {
  clearLegacyStorage();
  const fresh = createInitialDemoDatabase();
  saveDemoDatabase(fresh);
  return fresh;
}

export function demoAuthenticate(
  dbState: DemoDatabaseState,
  identifier: string,
  password: string,
): LocalAuthAccount | null {
  const raw = identifier.trim().toLowerCase();
  if (!raw || !password) return null;
  const cleanPhone = normalizeWhatsapp(identifier);
  return (
    dbState.accounts.find(
      (acc) =>
        acc.password === password &&
        (acc.username.toLowerCase() === raw ||
          (cleanPhone.length >= 6 && acc.phone === cleanPhone)),
    ) || null
  );
}

export interface RegisterAccountInput {
  accountIntent: AccountIntent;
  fullName: string;
  username: string;
  whatsappNumber: string;
  password: string;
  nik?: string;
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
}

export function demoRegisterAccount(
  dbState: DemoDatabaseState,
  input: RegisterAccountInput,
): {nextState: DemoDatabaseState; account: LocalAuthAccount} {
  const cleanPhone = normalizeWhatsapp(input.whatsappNumber);
  const cleanUsername = input.username.trim().toLowerCase().replace(/\s+/g, '');

  const duplicatePhone = cleanPhone
    ? dbState.accounts.find((a) => a.phone === cleanPhone)
    : undefined;
  if (duplicatePhone) {
    throw new Error('Nomor WhatsApp sudah terdaftar pada akun lain. Silakan masuk.');
  }

  const uid = `sidakerja_u_${Date.now()}`;
  const isMitra = input.accountIntent === 'pencari_tenaga';
  const cleanName = input.fullName.trim();
  const baseUsername =
    cleanUsername ||
    cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) ||
    'warga';
  const existingUsernames = new Set(
    dbState.accounts.map((a) => a.username.toLowerCase()),
  );
  let resolvedUsername = baseUsername;
  let suffix = 2;
  while (existingUsernames.has(resolvedUsername.toLowerCase())) {
    resolvedUsername = `${baseUsername}${suffix}`;
    suffix += 1;
  }

  const account: LocalAuthAccount = {
    uid,
    username: resolvedUsername,
    phone: cleanPhone,
    password: input.password,
    displayName: cleanName,
    isAdmin: false,
  };

  const cleanNik = (input.nik || '').replace(/\D/g, '');
  const worker: WorkerProfile = {
    workerId: uid,
    uid,
    createdByUid: uid,
    accountIntent: isMitra ? 'pencari_tenaga' : 'pencari_kerja',
    fullName: cleanName,
    kecamatan: input.kecamatan || DEFAULT_KECAMATAN,
    desa: input.desa || DEFAULT_DESA,
    dusun: input.dusun,
    rtRw: input.rtRw.trim() || 'RT 01 / RW 001',
    fullAddress: input.fullAddress.trim(),
    birthYear: Number(input.birthYear) || 1995,
    profilePhoto: input.profilePhoto || '',
    occupationCategory:
      input.occupationCategory ||
      (isMitra ? 'Wiraswasta' : 'Belum/Tidak Bekerja'),
    skillCategories: isMitra ? [] : input.skillCategories,
    skills: isMitra ? [] : input.skills,
    experienceNote: isMitra ? '' : input.experienceNote.trim(),
    wagePreference: input.wagePreference,
    expectedWage: Number(input.expectedWage) || 0,
    businessType: isMitra ? input.businessType.trim() : '',
    businessAddress: isMitra ? input.businessAddress.trim() : '',
    businessPhoto: isMitra ? input.businessPhoto || '' : '',
    neededJobTitle: isMitra ? (input.neededJobTitle || '').trim() : '',
    portfolioPhotos: [],
    availabilityStatus: 'SIAP KERJA',
    verificationStatus: 'Menunggu Verifikasi',
    isAssistedSenior: false,
    companionLabel: '',
    thumbsUpCount: 0,
    completedJobsCount: 0,
    activeJobEndDate: '',
    activeApplicationId: '',
  };

  const secret: WorkerSecret = {
    workerId: uid,
    uid,
    createdByUid: uid,
    nikEncrypted:
      cleanNik.length === 16
        ? `enc_sha256_sidakerja_${cleanNik.slice(-4)}`
        : `enc_sha256_sidakerja_${uid.slice(-4)}`,
    nikMasked: maskNik(cleanNik),
    whatsappNumber: cleanPhone,
    otpVerified: true,
    companionPhone: '',
  };

  const nextState: DemoDatabaseState = {
    ...dbState,
    accounts: [...dbState.accounts, account],
    workers: [worker, ...dbState.workers],
    secrets: {...dbState.secrets, [uid]: secret},
  };
  saveDemoDatabase(nextState);
  return {nextState, account};
}

export interface RegisterAdminInput {
  fullName: string;
  jabatan: string;
  username: string;
  whatsappNumber: string;
  password: string;
  confirmPassword: string;
  kecamatan: string;
  desa: string;
  villageCode: string;
}

export function demoRegisterAdminAccount(
  dbState: DemoDatabaseState,
  input: RegisterAdminInput,
): {nextState: DemoDatabaseState; account: LocalAuthAccount} {
  const cleanName = input.fullName.trim();
  const cleanJabatan = input.jabatan.trim();
  const cleanUsername = input.username.trim().toLowerCase().replace(/\s+/g, '');
  const cleanPhone = normalizeWhatsapp(input.whatsappNumber);

  if (cleanName.length < 2) {
    throw new Error('Nama lengkap Admin Desa wajib diisi.');
  }
  if (cleanJabatan.length < 2) {
    throw new Error('Jabatan perangkat desa wajib diisi.');
  }
  if (cleanUsername.length < 3) {
    throw new Error('Username minimal 3 karakter tanpa spasi.');
  }
  if (cleanPhone.length < 8) {
    throw new Error('Nomor WhatsApp aktif minimal 8 digit.');
  }
  if (input.password.length < 6) {
    throw new Error('Kata sandi Admin Desa minimal 6 karakter.');
  }
  if (input.password !== input.confirmPassword) {
    throw new Error('Konfirmasi kata sandi tidak cocok.');
  }

  const duplicate = dbState.accounts.find(
    (a) =>
      a.username.toLowerCase() === cleanUsername ||
      (cleanPhone && a.phone === cleanPhone),
  );
  if (duplicate) {
    throw new Error('Username atau nomor WhatsApp sudah digunakan akun lain.');
  }

  const targetKecamatan = input.kecamatan || DEFAULT_KECAMATAN;
  const targetDesa = input.desa || DEFAULT_DESA;
  const codeResult = verifyVillageAdminCode(
    targetKecamatan,
    targetDesa,
    input.villageCode,
    dbState.adminTokens || [],
  );
  if (!codeResult.valid || !codeResult.entry) {
    if (codeResult.reason === 'empty') {
      throw new Error(`Token / Kode Desa ${targetDesa} wajib diisi.`);
    }
    if (codeResult.reason === 'mismatch_other_village') {
      throw new Error(
        `Token tersebut terdaftar untuk ${codeResult.otherVillageName}, bukan Desa ${targetDesa}.`,
      );
    }
    if (codeResult.reason === 'already_used') {
      throw new Error(
        'Token Admin Desa ini sudah pernah dipakai. Minta token baru dari Superadmin SIDAKERJA.',
      );
    }
    if (codeResult.reason === 'inactive') {
      throw new Error(
        'Token Admin Desa ini sudah dinonaktifkan oleh Superadmin SIDAKERJA.',
      );
    }
    throw new Error(
      `Token / Kode Desa tidak valid untuk Desa ${targetDesa}, Kec. ${targetKecamatan}.`,
    );
  }

  const entry = codeResult.entry;
  const uid = `admin_${Date.now()}`;
  const account: LocalAuthAccount = {
    uid,
    username: cleanUsername,
    phone: cleanPhone,
    password: input.password,
    displayName: cleanName,
    isAdmin: true,
    adminTitle: cleanJabatan,
    adminKecamatanId: entry.kecamatanId,
    adminKecamatan: entry.kecamatanName,
    adminDesaId: entry.desaId,
    adminDesa: entry.desaName,
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const updatedTokens = (dbState.adminTokens || []).map((tok) => {
    if (
      codeResult.matchedToken &&
      tok.tokenId === codeResult.matchedToken.tokenId &&
      !tok.isDefaultKey
    ) {
      return {
        ...tok,
        status: 'terpakai' as const,
        usedByUid: uid,
        usedByUsername: cleanUsername,
        usedByName: cleanName,
        usedAtIso: todayIso,
      };
    }
    return tok;
  });

  const nextState: DemoDatabaseState = {
    ...dbState,
    accounts: [...dbState.accounts, account],
    adminTokens: updatedTokens,
  };
  saveDemoDatabase(nextState);
  return {nextState, account};
}

export function demoCreateAdminToken(
  dbState: DemoDatabaseState,
  createdByUid: string,
  kecamatanName: string,
  desaName: string,
  customCode?: string,
  note?: string,
): {nextState: DemoDatabaseState; token: VillageAdminToken} {
  const entry = getVillageRegistryEntry(kecamatanName, desaName);
  if (!entry) {
    throw new Error('Wilayah Kecamatan atau Desa tidak ditemukan di Kabupaten Banjarnegara.');
  }

  const rawCustom = (customCode || '').trim().toUpperCase().replace(/\s+/g, '');
  if (rawCustom && rawCustom.length < 6) {
    throw new Error('Kode token khusus minimal 6 karakter.');
  }

  let code = rawCustom || generateVillageTokenCode(entry.kecamatanId, entry.desaName);
  const existingCodes = new Set(
    (dbState.adminTokens || []).map((t) => t.code.trim().toUpperCase()),
  );
  if (rawCustom && existingCodes.has(code)) {
    throw new Error(
      `Kode token ${code} sudah ada. Gunakan kode lain atau kosongkan untuk acak otomatis.`,
    );
  }
  while (existingCodes.has(code)) {
    code = generateVillageTokenCode(entry.kecamatanId, entry.desaName);
  }

  const token: VillageAdminToken = {
    tokenId: `tok_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    code,
    kecamatanId: entry.kecamatanId,
    kecamatan: entry.kecamatanName,
    desaId: entry.desaId,
    desa: entry.desaName,
    desaType: entry.desaType,
    status: 'aktif',
    createdBy: createdByUid,
    createdAtIso: new Date().toISOString().slice(0, 10),
    note: note?.trim() || undefined,
  };

  const nextState: DemoDatabaseState = {
    ...dbState,
    adminTokens: [token, ...(dbState.adminTokens || [])],
  };
  saveDemoDatabase(nextState);
  return {nextState, token};
}

export interface UpdateAdminTokenInput {
  code: string;
  status: AdminTokenStatus;
  usedByName?: string;
  usedByUsername?: string;
  note?: string;
}

export function demoUpdateAdminToken(
  dbState: DemoDatabaseState,
  tokenId: string,
  updates: UpdateAdminTokenInput,
): {nextState: DemoDatabaseState; token: VillageAdminToken} {
  const normalizedCode = updates.code.trim().toUpperCase().replace(/\s+/g, '');
  if (normalizedCode.length < 6) {
    throw new Error('Kode token minimal 6 karakter tanpa spasi.');
  }

  const duplicate = (dbState.adminTokens || []).find(
    (t) => t.tokenId !== tokenId && t.code.trim().toUpperCase() === normalizedCode,
  );
  if (duplicate) {
    throw new Error(
      `Kode token ${normalizedCode} sudah digunakan untuk ${duplicate.desa}, Kec. ${duplicate.kecamatan}.`,
    );
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  let updatedToken: VillageAdminToken | null = null;

  const nextTokens = (dbState.adminTokens || []).map((tok) => {
    if (tok.tokenId !== tokenId) return tok;
    const nextUsedByName = updates.usedByName?.trim() || '';
    const nextUsedByUsername = updates.usedByUsername?.trim() || '';
    const nextTok: VillageAdminToken = {
      ...tok,
      code: normalizedCode,
      status: updates.status,
      note: updates.note?.trim() || '',
      updatedAtIso: todayIso,
      usedByName:
        updates.status === 'aktif' && !nextUsedByName
          ? undefined
          : nextUsedByName || tok.usedByName,
      usedByUsername:
        updates.status === 'aktif' && !nextUsedByUsername
          ? undefined
          : nextUsedByUsername || tok.usedByUsername,
      usedAtIso:
        updates.status === 'terpakai'
          ? tok.usedAtIso || todayIso
          : updates.status === 'aktif' && !nextUsedByName
            ? undefined
            : tok.usedAtIso,
    };
    updatedToken = nextTok;
    return nextTok;
  });

  if (!updatedToken) {
    throw new Error('Data token Admin Desa tidak ditemukan.');
  }

  const nextState: DemoDatabaseState = {
    ...dbState,
    adminTokens: nextTokens,
  };
  saveDemoDatabase(nextState);
  return {nextState, token: updatedToken};
}

export function demoToggleAdminTokenStatus(
  dbState: DemoDatabaseState,
  tokenId: string,
  nextStatus: AdminTokenStatus,
): DemoDatabaseState {
  const nextTokens = (dbState.adminTokens || []).map((tok) => {
    if (tok.tokenId !== tokenId) return tok;
    const clearUsage =
      nextStatus === 'aktif' && tok.status === 'terpakai' && !tok.isDefaultKey;
    return {
      ...tok,
      status: nextStatus,
      usedByUid: clearUsage ? undefined : tok.usedByUid,
      usedByName: clearUsage ? undefined : tok.usedByName,
      usedByUsername: clearUsage ? undefined : tok.usedByUsername,
      usedAtIso: clearUsage ? undefined : tok.usedAtIso,
      updatedAtIso: new Date().toISOString().slice(0, 10),
    };
  });
  const nextState: DemoDatabaseState = {
    ...dbState,
    adminTokens: nextTokens,
  };
  saveDemoDatabase(nextState);
  return nextState;
}

export function demoUpdateSuperadminPhone(
  dbState: DemoDatabaseState,
  rawPhone: string,
): DemoDatabaseState {
  const cleanPhone = normalizeWhatsapp(rawPhone);
  if (cleanPhone.length < 8) {
    throw new Error('Nomor WhatsApp Superadmin minimal 8 digit.');
  }
  const accounts = dbState.accounts.map((acc) =>
    acc.isSuperadmin ? {...acc, phone: cleanPhone} : acc,
  );
  const nextState: DemoDatabaseState = {...dbState, accounts};
  saveDemoDatabase(nextState);
  return nextState;
}

export interface UpdateSuperadminCredentialsInput {
  currentPassword: string;
  newUsername: string;
  newPassword?: string;
  confirmPassword?: string;
  displayName?: string;
}

export function demoUpdateSuperadminCredentials(
  dbState: DemoDatabaseState,
  input: UpdateSuperadminCredentialsInput,
): {nextState: DemoDatabaseState; account: LocalAuthAccount} {
  const superadminAcc = dbState.accounts.find((a) => a.isSuperadmin);
  if (!superadminAcc) {
    throw new Error('Akun Superadmin tidak ditemukan.');
  }
  if (!input.currentPassword || input.currentPassword !== superadminAcc.password) {
    throw new Error('Kata sandi Superadmin saat ini tidak sesuai.');
  }

  const cleanUsername = input.newUsername.trim().toLowerCase().replace(/\s+/g, '');
  if (cleanUsername.length < 3) {
    throw new Error('Username Superadmin minimal 3 karakter tanpa spasi.');
  }

  const duplicateUsername = dbState.accounts.find(
    (a) =>
      a.uid !== superadminAcc.uid &&
      a.username.toLowerCase() === cleanUsername,
  );
  if (duplicateUsername) {
    throw new Error(`Username "${cleanUsername}" sudah digunakan akun lain.`);
  }

  const nextPasswordRaw = (input.newPassword || '').trim();
  if (nextPasswordRaw) {
    if (nextPasswordRaw.length < 6) {
      throw new Error('Kata sandi baru Superadmin minimal 6 karakter.');
    }
    if (nextPasswordRaw !== (input.confirmPassword || '').trim()) {
      throw new Error('Konfirmasi kata sandi baru tidak cocok.');
    }
  }

  const cleanDisplayName = (input.displayName || '').trim();
  if (cleanDisplayName && cleanDisplayName.length < 2) {
    throw new Error('Nama tampilan Superadmin minimal 2 karakter.');
  }

  const updatedAccount: LocalAuthAccount = {
    ...superadminAcc,
    username: cleanUsername,
    password: nextPasswordRaw || superadminAcc.password,
    displayName: cleanDisplayName || superadminAcc.displayName,
  };

  const accounts = dbState.accounts.map((acc) =>
    acc.uid === superadminAcc.uid ? updatedAccount : acc,
  );
  const nextState: DemoDatabaseState = {...dbState, accounts};
  saveDemoDatabase(nextState);
  return {nextState, account: updatedAccount};
}

export function demoUpdateSiteWebSettings(
  dbState: DemoDatabaseState,
  updates: Partial<SiteWebSettings>,
): {nextState: DemoDatabaseState; siteSettings: SiteWebSettings} {
  const current = dbState.siteSettings || DEFAULT_SITE_WEB_SETTINGS;
  const heroBannerUrl = (updates.heroBannerUrl ?? current.heroBannerUrl).trim();
  if (!heroBannerUrl) {
    throw new Error('URL atau foto banner dashboard utama tidak boleh kosong.');
  }
  const isValidImageSource =
    heroBannerUrl.startsWith('/') ||
    heroBannerUrl.startsWith('http://') ||
    heroBannerUrl.startsWith('https://') ||
    heroBannerUrl.startsWith('data:image/');
  if (!isValidImageSource) {
    throw new Error(
      'Sumber foto banner harus berupa file gambar unggahan atau tautan http(s) / path lokal.',
    );
  }

  const heroHeadline = (updates.heroHeadline ?? current.heroHeadline).trim();
  const heroSubtitle = (updates.heroSubtitle ?? current.heroSubtitle).trim();
  const heroBadgeText = (updates.heroBadgeText ?? current.heroBadgeText).trim();
  const heroBannerAlt = (updates.heroBannerAlt ?? current.heroBannerAlt).trim();

  if (heroHeadline.length < 5) {
    throw new Error('Judul utama dashboard minimal 5 karakter.');
  }
  if (heroSubtitle.length < 10) {
    throw new Error('Deskripsi utama dashboard minimal 10 karakter.');
  }

  const nextSettings: SiteWebSettings = {
    heroBannerUrl,
    heroBannerAlt: heroBannerAlt || DEFAULT_SITE_WEB_SETTINGS.heroBannerAlt,
    heroBadgeText: heroBadgeText || DEFAULT_SITE_WEB_SETTINGS.heroBadgeText,
    heroHeadline,
    heroSubtitle,
    updatedAtIso: new Date().toISOString().slice(0, 10),
  };

  const nextState: DemoDatabaseState = {
    ...dbState,
    siteSettings: nextSettings,
  };
  saveDemoDatabase(nextState);
  return {nextState, siteSettings: nextSettings};
}

export function demoResetSiteWebSettings(
  dbState: DemoDatabaseState,
): {nextState: DemoDatabaseState; siteSettings: SiteWebSettings} {
  const nextSettings: SiteWebSettings = {
    ...DEFAULT_SITE_WEB_SETTINGS,
    updatedAtIso: new Date().toISOString().slice(0, 10),
  };
  const nextState: DemoDatabaseState = {
    ...dbState,
    siteSettings: nextSettings,
  };
  saveDemoDatabase(nextState);
  return {nextState, siteSettings: nextSettings};
}

export function demoSwitchAccountIntent(
  dbState: DemoDatabaseState,
  workerId: string,
  nextIntent: AccountIntent,
): DemoDatabaseState {
  const isMitra = nextIntent === 'pencari_tenaga';
  const workers = dbState.workers.map((w) => {
    if (w.workerId !== workerId) return w;
    if (isMitra) {
      return {
        ...w,
        accountIntent: 'pencari_tenaga' as const,
        occupationCategory:
          w.occupationCategory && w.occupationCategory !== 'Belum/Tidak Bekerja'
            ? w.occupationCategory
            : ('Wiraswasta' as SmartDesaOccupationCategory),
        skillCategories: [],
        skills: [],
        experienceNote: '',
        portfolioPhotos: [],
        availabilityStatus: 'SIAP KERJA' as const,
        activeJobEndDate: '',
        activeApplicationId: '',
      };
    }
    return {
      ...w,
      accountIntent: 'pencari_kerja' as const,
      occupationCategory: 'Belum/Tidak Bekerja' as SmartDesaOccupationCategory,
      skillCategories:
        w.skillCategories.length > 0
          ? w.skillCategories
          : (['Pertanian & Perkebunan'] as SkillCategory[]),
      skills: w.skills.length > 0 ? w.skills : ['Buruh tani'],
      businessType: '',
      businessAddress: '',
      businessPhoto: '',
      neededJobTitle: '',
    };
  });

  const applications = isMitra
    ? dbState.applications.filter(
        (a) => !(a.workerId === workerId && a.status === 'Menunggu'),
      )
    : dbState.applications;

  const next = {...dbState, workers, applications};
  saveDemoDatabase(next);
  return next;
}

export function demoCreateJob(
  dbState: DemoDatabaseState,
  uid: string,
  input: CreateJobInput,
): DemoDatabaseState {
  const jobId = `sijenggung_job_${Date.now()}`;
  const cleanWa = normalizeWhatsapp(input.employerWhatsapp);
  const expectedEndDate = addDaysIso(input.estimatedDays);
  const photo = input.workplacePhoto || '';
  const cleanBusinessType = input.businessType.trim();
  const cleanWorkplaceAddress = input.workplaceAddress.trim();
  const cleanJobTitle = input.title.trim();
  const parsedWage = Number(input.wageEstimate) || 0;

  const parsedMaxApplicants =
    input.maxApplicants && Number(input.maxApplicants) > 0
      ? Math.max(1, Math.floor(Number(input.maxApplicants)))
      : undefined;
  const cleanDeadlineIso = input.applyDeadlineIso?.trim()
    ? new Date(input.applyDeadlineIso.trim()).toISOString()
    : undefined;
  if (cleanDeadlineIso && Date.parse(cleanDeadlineIso) <= Date.now()) {
    throw new Error('Batas waktu pendaftaran harus lebih besar dari waktu saat ini.');
  }

  const newJob: JobListing = {
    jobId,
    employerUid: uid,
    employerName: input.employerName.trim(),
    businessType: cleanBusinessType,
    workplaceAddress: cleanWorkplaceAddress,
    workplacePhoto: photo,
    title: cleanJobTitle,
    category: input.category,
    skillsRequired: input.skillsRequired,
    workType: input.workType,
    wageEstimate: parsedWage,
    wageUnit: input.wageUnit,
    workersNeeded: Math.max(1, Number(input.workersNeeded) || 1),
    acceptedCount: 0,
    estimatedDays: Math.max(1, Number(input.estimatedDays) || 1),
    expectedEndDate,
    applyDeadlineIso: cleanDeadlineIso,
    maxApplicants: parsedMaxApplicants,
    kecamatan: input.kecamatan || DEFAULT_KECAMATAN,
    desa: input.desa || DEFAULT_DESA,
    dusun: input.dusun,
    description: input.description.trim(),
    coverImage: photo,
    status: 'Terbuka',
    createdAt: new Date().toISOString(),
  };

  const workers = dbState.workers.map((w) =>
    w.uid === uid
      ? {
          ...w,
          accountIntent: 'pencari_tenaga' as const,
          occupationCategory:
            w.occupationCategory && w.occupationCategory !== 'Belum/Tidak Bekerja'
              ? w.occupationCategory
              : ('Wiraswasta' as SmartDesaOccupationCategory),
          skillCategories: [],
          skills: [],
          experienceNote: '',
          portfolioPhotos: [],
          availabilityStatus: 'SIAP KERJA' as const,
          businessType: cleanBusinessType || w.businessType,
          businessAddress: cleanWorkplaceAddress || w.businessAddress,
          businessPhoto: photo || w.businessPhoto,
          neededJobTitle: cleanJobTitle || w.neededJobTitle,
          expectedWage: parsedWage > 0 ? parsedWage : w.expectedWage,
          wagePreference: input.workType,
          activeJobEndDate: '',
          activeApplicationId: '',
        }
      : w,
  );

  const existingSecret = dbState.secrets[uid];
  const secrets = existingSecret
    ? {
        ...dbState.secrets,
        [uid]: {...existingSecret, whatsappNumber: cleanWa || existingSecret.whatsappNumber},
      }
    : dbState.secrets;

  const matching = (input.matchingWorkers || []).filter(
    (w) =>
      w.uid !== uid &&
      w.accountIntent !== 'pencari_tenaga' &&
      w.availabilityStatus === 'SIAP KERJA' &&
      w.skillCategories.includes(input.category),
  );

  const notifs: NotificationItem[] = matching.slice(0, 6).map((w) => ({
    notifId: `sijenggung_notif_${jobId}_${w.workerId}`,
    recipientUid: w.uid,
    senderUid: uid,
    type: 'LOWONGAN_COCOK',
    title: `Lowongan Baru: ${newJob.title}`,
    message: `${newJob.businessType || newJob.employerName} di ${newJob.dusun} ${newJob.desa}, Kec. ${newJob.kecamatan} mencari ${newJob.skillsRequired.join(', ')}.`,
    waLink: buildWaLink(
      cleanWa,
      `Halo ${newJob.employerName}, saya ${w.fullName} melihat lowongan "${newJob.title}" di SIDAKERJA ${newJob.desa}.`,
    ),
    jobId,
    read: false,
  }));

  const next: DemoDatabaseState = {
    ...dbState,
    workers,
    secrets,
    jobs: [newJob, ...dbState.jobs],
    jobContacts: {...dbState.jobContacts, [jobId]: cleanWa},
    notifications: [...notifs, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return next;
}

export function demoApplyOneClick(
  dbState: DemoDatabaseState,
  uid: string,
  job: JobListing,
  myWorker: WorkerProfile,
  myWhatsapp: string,
): {nextState: DemoDatabaseState; employerWhatsapp: string} {
  if (myWorker.accountIntent === 'pencari_tenaga') {
    throw new Error('Akun Mitra Usaha tidak dapat melamar lowongan kerja.');
  }
  if (job.employerUid === uid) {
    throw new Error('Anda tidak dapat melamar pada lowongan milik sendiri.');
  }
  if (myWorker.availabilityStatus === 'SEDANG BEKERJA') {
    throw new Error('Status Anda sedang bekerja. Selesaikan pekerjaan aktif terlebih dahulu.');
  }
  const latestJob = dbState.jobs.find((j) => j.jobId === job.jobId) || job;
  const countsByJob = buildApplicantCountsByJob(dbState.applications);
  const currentApplicants = countsByJob[latestJob.jobId] || 0;
  const avail = getJobApplicationAvailability(latestJob, currentApplicants);

  if (avail.isExpired) {
    const synced = syncAutoClosedJobs(dbState.jobs, dbState.applications);
    if (synced.changed) {
      saveDemoDatabase({...dbState, jobs: synced.jobs});
    }
    throw new Error(
      'Batas waktu pendaftaran lowongan ini telah berakhir sehingga lowongan otomatis ditutup.',
    );
  }
  if (avail.isApplicantLimitReached) {
    throw new Error(
      'Batas jumlah pelamar untuk lowongan ini telah terpenuhi.',
    );
  }
  if (avail.isClosed) {
    throw new Error(
      latestJob.status === 'Ditutup'
        ? 'Lowongan ini sedang ditutup oleh Mitra Usaha.'
        : 'Kuota pekerja untuk lowongan ini sudah terpenuhi atau ditutup.',
    );
  }

  const applicationId = `${myWorker.workerId}_${latestJob.jobId}`;
  const existingApp = dbState.applications.find(
    (a) => a.applicationId === applicationId,
  );
  if (
    existingApp &&
    (existingApp.status === 'Menunggu' || existingApp.status === 'Diterima')
  ) {
    throw new Error('Anda sudah mengirim lamaran aktif untuk lowongan ini.');
  }

  const employerWa = normalizeWhatsapp(
    dbState.jobContacts[latestJob.jobId] ||
      dbState.secrets[latestJob.employerUid]?.whatsappNumber ||
      '',
  );
  const cleanMyWa = normalizeWhatsapp(myWhatsapp || '');
  const jobDesa = latestJob.desa || DEFAULT_DESA;

  const app: JobApplication = {
    applicationId,
    jobId: latestJob.jobId,
    jobTitle: latestJob.title,
    jobCategory: latestJob.category,
    workType: latestJob.workType,
    expectedEndDate: latestJob.expectedEndDate,
    employerUid: latestJob.employerUid,
    employerName: latestJob.employerName,
    employerWhatsapp: employerWa,
    workerId: myWorker.workerId,
    applicantUid: uid,
    applicantName: myWorker.fullName,
    applicantPhoto: myWorker.profilePhoto || '',
    applicantDusun: `${myWorker.dusun} (${myWorker.rtRw})`,
    applicantSkills: myWorker.skills,
    applicantWhatsapp: cleanMyWa,
    type: 'LAMARAN',
    status: 'Menunggu',
    reviewThumbsUp: false,
    reviewNote: '',
    appliedAtIso: new Date().toISOString(),
  };

  const notif: NotificationItem = {
    notifId: `sidakerja_notif_${Date.now()}`,
    recipientUid: latestJob.employerUid,
    senderUid: uid,
    type: 'LOWONGAN_COCOK',
    title: `Pelamar Baru: ${myWorker.fullName}`,
    message: `${myWorker.fullName} dari ${myWorker.dusun}, Desa ${myWorker.desa || DEFAULT_DESA} melamar lowongan "${latestJob.title}".`,
    waLink: buildWaLink(
      cleanMyWa,
      `Halo ${myWorker.fullName}, saya ${latestJob.employerName} melihat lamaran Anda untuk "${latestJob.title}" di SIDAKERJA Desa ${jobDesa}.`,
    ),
    jobId: latestJob.jobId,
    read: false,
  };

  const applications = existingApp
    ? dbState.applications.map((a) => (a.applicationId === applicationId ? app : a))
    : [app, ...dbState.applications];

  const syncedAfterApply = syncAutoClosedJobs(dbState.jobs, applications);

  const next: DemoDatabaseState = {
    ...dbState,
    jobs: syncedAfterApply.jobs,
    applications,
    notifications: [notif, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return {nextState: next, employerWhatsapp: employerWa};
}

export function demoSendDirectOffer(
  dbState: DemoDatabaseState,
  uid: string,
  worker: WorkerProfile,
  job: JobListing,
  employerWhatsapp: string,
): DemoDatabaseState {
  if (
    worker.accountIntent === 'pencari_tenaga' ||
    worker.availabilityStatus !== 'SIAP KERJA'
  ) {
    throw new Error(`${worker.fullName} saat ini tidak berstatus Siap Kerja.`);
  }
  const latestJob = dbState.jobs.find((j) => j.jobId === job.jobId) || job;
  if (
    latestJob.status !== 'Terbuka' ||
    (latestJob.acceptedCount || 0) >= Math.max(1, latestJob.workersNeeded || 1)
  ) {
    throw new Error('Kuota pekerja lowongan ini sudah terpenuhi atau ditutup.');
  }
  const existingRelated = dbState.applications.find(
    (a) =>
      a.jobId === latestJob.jobId &&
      a.workerId === worker.workerId &&
      (a.status === 'Menunggu' || a.status === 'Diterima'),
  );
  if (existingRelated) {
    throw new Error(
      `${worker.fullName} sudah memiliki tawaran atau lamaran aktif pada lowongan ini.`,
    );
  }

  const cleanEmployerWa = normalizeWhatsapp(
    employerWhatsapp || dbState.secrets[uid]?.whatsappNumber || '',
  );
  const workerWa = normalizeWhatsapp(dbState.secrets[worker.workerId]?.whatsappNumber || '');
  const applicationId = `offer_${worker.workerId}_${latestJob.jobId}`;
  const jobDesa = latestJob.desa || DEFAULT_DESA;
  const jobKec = latestJob.kecamatan || DEFAULT_KECAMATAN;

  const offer: JobApplication = {
    applicationId,
    jobId: latestJob.jobId,
    jobTitle: latestJob.title,
    jobCategory: latestJob.category,
    workType: latestJob.workType,
    expectedEndDate: latestJob.expectedEndDate,
    employerUid: uid,
    employerName: latestJob.employerName,
    employerWhatsapp: cleanEmployerWa,
    workerId: worker.workerId,
    applicantUid: worker.uid,
    applicantName: worker.fullName,
    applicantPhoto: worker.profilePhoto || '',
    applicantDusun: `${worker.dusun} (${worker.rtRw})`,
    applicantSkills: worker.skills,
    applicantWhatsapp: workerWa,
    type: 'PENAWARAN_LANGSUNG',
    status: 'Menunggu',
    reviewThumbsUp: false,
    reviewNote: '',
    appliedAtIso: new Date().toISOString(),
  };

  const notif: NotificationItem = {
    notifId: `sidakerja_notif_offer_${Date.now()}`,
    recipientUid: worker.uid,
    senderUid: uid,
    type: 'PENAWARAN_KERJA',
    title: `Tawaran Pekerjaan: ${latestJob.title}`,
    message: `${latestJob.employerName} menawarkan pekerjaan "${latestJob.title}" di ${latestJob.dusun}, Desa ${jobDesa}, Kec. ${jobKec}.`,
    waLink: buildWaLink(
      cleanEmployerWa,
      `Halo ${latestJob.employerName}, saya ${worker.fullName} menerima penawaran pekerjaan "${latestJob.title}" di SIDAKERJA Desa ${jobDesa}, Kec. ${jobKec}.`,
    ),
    jobId: latestJob.jobId,
    read: false,
  };

  const exists = dbState.applications.some((a) => a.applicationId === applicationId);
  const applications = exists
    ? dbState.applications.map((a) => (a.applicationId === applicationId ? offer : a))
    : [offer, ...dbState.applications];

  const next: DemoDatabaseState = {
    ...dbState,
    applications,
    notifications: [notif, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return next;
}

export function demoAcceptApplication(
  dbState: DemoDatabaseState,
  uid: string,
  app: JobApplication,
  employerWhatsapp: string,
): DemoDatabaseState {
  const targetWorker = dbState.workers.find((w) => w.workerId === app.workerId);
  if (targetWorker && targetWorker.availabilityStatus === 'SEDANG BEKERJA') {
    throw new Error(`${app.applicantName} saat ini sudah bekerja pada pekerjaan lain.`);
  }
  const targetJob = dbState.jobs.find((j) => j.jobId === app.jobId);
  if (
    targetJob &&
    (targetJob.status === 'Selesai' ||
      (targetJob.acceptedCount || 0) >= Math.max(1, targetJob.workersNeeded || 1))
  ) {
    throw new Error('Kuota pekerja untuk lowongan ini sudah terpenuhi.');
  }

  const cleanWa = normalizeWhatsapp(
    employerWhatsapp || app.employerWhatsapp || '',
  );

  const nextAcceptedForJob = targetJob ? (targetJob.acceptedCount || 0) + 1 : 1;
  const isJobNowFull = Boolean(
    targetJob && nextAcceptedForJob >= Math.max(1, targetJob.workersNeeded || 1),
  );

  const decidedAtIso = new Date().toISOString();
  const autoRejectedApps: JobApplication[] = [];

  const applications = dbState.applications.map((item) => {
    if (item.applicationId === app.applicationId) {
      return {
        ...item,
        status: 'Diterima' as const,
        decidedAtIso,
        decisionNote: 'Diterima bekerja sesuai kualifikasi dan kebutuhan tenaga kerja.',
      };
    }
    if (item.workerId === app.workerId && item.status === 'Menunggu') {
      return {...item, status: 'Sudah Bekerja' as const, decidedAtIso};
    }
    if (
      isJobNowFull &&
      item.jobId === app.jobId &&
      item.status === 'Menunggu'
    ) {
      const updatedRejected: JobApplication = {
        ...item,
        status: 'Ditolak' as const,
        decidedAtIso,
        decisionNote: 'Kuota tenaga kerja untuk lowongan ini telah terpenuhi.',
      };
      autoRejectedApps.push(updatedRejected);
      return updatedRejected;
    }
    return item;
  });

  const resolveAcceptedOccupation = (
    jobCategory: string,
    workType: string,
    currentOcc?: SmartDesaOccupationCategory,
  ): SmartDesaOccupationCategory => {
    if (currentOcc && currentOcc !== 'Belum/Tidak Bekerja') return currentOcc;
    if (jobCategory === 'Pertanian & Perkebunan') return 'Petani/Pekebun';
    if (workType === 'Tetap' || jobCategory === 'UMKM & Olahan Pangan') {
      return 'Karyawan Swasta';
    }
    return 'Buruh Harian Lepas';
  };

  const workers = dbState.workers.map((w) =>
    w.workerId === app.workerId
      ? {
          ...w,
          availabilityStatus: 'SEDANG BEKERJA' as const,
          occupationCategory: resolveAcceptedOccupation(
            targetJob?.category || app.jobCategory,
            targetJob?.workType || app.workType,
            w.occupationCategory,
          ),
          activeJobEndDate: app.expectedEndDate,
          activeApplicationId: app.applicationId,
          activeJobTitle: app.jobTitle,
          lastEmploymentUpdatedIso: decidedAtIso,
        }
      : w,
  );

  const jobs = dbState.jobs.map((j) => {
    if (j.jobId !== app.jobId) return j;
    const nextAccepted = (j.acceptedCount || 0) + 1;
    const nextStatus =
      nextAccepted >= Math.max(1, j.workersNeeded || 1) ? ('Berjalan' as const) : j.status;
    return {
      ...j,
      acceptedCount: nextAccepted,
      status: nextStatus,
    };
  });

  const notif: NotificationItem = {
    notifId: `sidakerja_notif_acc_${Date.now()}`,
    recipientUid: app.applicantUid,
    senderUid: uid,
    type: 'LAMARAN_DITERIMA',
    title: `Selamat! Anda Diterima: ${app.jobTitle}`,
    message: `${app.employerName} menerima Anda untuk "${app.jobTitle}". Buka Surat Terbuka di menu Aktivitas.`,
    waLink: buildWaLink(
      cleanWa,
      `Halo ${app.employerName}, saya ${app.applicantName} siap bekerja untuk "${app.jobTitle}". Terima kasih!`,
    ),
    jobId: app.jobId,
    read: false,
  };

  const rejectNotifs: NotificationItem[] = autoRejectedApps.map((rej, idx) => ({
    notifId: `sidakerja_notif_rej_${Date.now()}_${idx}`,
    recipientUid: rej.applicantUid,
    senderUid: uid,
    type: 'LAMARAN_DITOLAK',
    title: `Hasil Seleksi: ${rej.jobTitle}`,
    message: `Kuota untuk "${rej.jobTitle}" telah terpenuhi. Buka Surat Terbuka pemberitahuan di menu Aktivitas.`,
    waLink: '#',
    jobId: rej.jobId,
    read: false,
  }));

  const next: DemoDatabaseState = {
    ...dbState,
    applications,
    workers,
    jobs,
    notifications: [notif, ...rejectNotifs, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return next;
}

export function demoRejectApplication(
  dbState: DemoDatabaseState,
  uid: string,
  app: JobApplication,
  reason?: string,
): DemoDatabaseState {
  const decidedAtIso = new Date().toISOString();
  const cleanNote =
    reason?.trim() || 'Belum sesuai dengan kebutuhan kualifikasi lowongan saat ini.';

  const applications = dbState.applications.map((item) =>
    item.applicationId === app.applicationId
      ? {
          ...item,
          status: 'Ditolak' as const,
          decidedAtIso,
          decisionNote: cleanNote,
        }
      : item,
  );

  const notif: NotificationItem = {
    notifId: `sidakerja_notif_rej_${Date.now()}`,
    recipientUid: app.applicantUid,
    senderUid: uid,
    type: 'LAMARAN_DITOLAK',
    title: `Hasil Seleksi: ${app.jobTitle}`,
    message: `${app.employerName} telah menerbitkan Surat Terbuka pemberitahuan untuk lamaran "${app.jobTitle}".`,
    waLink: '#',
    jobId: app.jobId,
    read: false,
  };

  const next: DemoDatabaseState = {
    ...dbState,
    applications,
    notifications: [notif, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return next;
}

export const APPLICATION_CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;

export function demoCancelApplication(
  dbState: DemoDatabaseState,
  uid: string,
  app: JobApplication,
): DemoDatabaseState {
  const current =
    dbState.applications.find((a) => a.applicationId === app.applicationId) || app;
  if (current.applicantUid !== uid) {
    throw new Error('Anda tidak memiliki izin membatalkan lamaran ini.');
  }
  if (current.type !== 'LAMARAN' || current.status !== 'Menunggu') {
    throw new Error('Hanya lamaran yang masih menunggu yang dapat dibatalkan.');
  }
  const appliedIso =
    current.appliedAtIso ||
    (typeof current.createdAt === 'string' ? current.createdAt : '');
  if (!appliedIso) {
    throw new Error('Batas waktu pembatalan lamaran (24 jam) telah berakhir.');
  }
  const appliedMs = new Date(appliedIso).getTime();
  if (Number.isNaN(appliedMs) || Date.now() - appliedMs >= APPLICATION_CANCEL_WINDOW_MS) {
    throw new Error(
      'Waktu pembatalan lamaran sudah melewati 24 jam sehingga tidak dapat dibatalkan.',
    );
  }

  const canceledAtIso = new Date().toISOString();
  const applications = dbState.applications.map((item) =>
    item.applicationId === current.applicationId
      ? {
          ...item,
          status: 'Dibatalkan' as const,
          canceledAtIso,
        }
      : item,
  );

  const notif: NotificationItem = {
    notifId: `sidakerja_notif_cancel_${Date.now()}`,
    recipientUid: current.employerUid,
    senderUid: uid,
    type: 'LOWONGAN_COCOK',
    title: `Lamaran Dibatalkan: ${current.applicantName}`,
    message: `${current.applicantName} membatalkan lamaran pada "${current.jobTitle}" dalam batas waktu 24 jam.`,
    waLink: '#',
    jobId: current.jobId,
    read: false,
  };

  const next: DemoDatabaseState = {
    ...dbState,
    applications,
    notifications: [notif, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return next;
}

export function demoCompleteJob(
  dbState: DemoDatabaseState,
  uid: string,
  app: JobApplication,
  thumbsUp: boolean,
  reviewNote: string,
): DemoDatabaseState {
  const applications = dbState.applications.map((item) =>
    item.applicationId === app.applicationId
      ? {
          ...item,
          status: 'Selesai' as const,
          reviewThumbsUp: thumbsUp,
          reviewNote: reviewNote.trim(),
        }
      : item,
  );

  const nowIso = new Date().toISOString();
  const workers = dbState.workers.map((w) =>
    w.workerId === app.workerId
      ? {
          ...w,
          availabilityStatus: 'SIAP KERJA' as const,
          occupationCategory:
            w.occupationCategory === 'Buruh Harian Lepas' ||
            w.occupationCategory === 'Karyawan Swasta'
              ? ('Belum/Tidak Bekerja' as SmartDesaOccupationCategory)
              : w.occupationCategory || ('Belum/Tidak Bekerja' as SmartDesaOccupationCategory),
          activeJobEndDate: '',
          activeApplicationId: '',
          activeJobTitle: '',
          lastEmploymentUpdatedIso: nowIso,
          completedJobsCount: w.completedJobsCount + 1,
          thumbsUpCount: w.thumbsUpCount + (thumbsUp ? 1 : 0),
        }
      : w,
  );

  const hasRemainingActiveWorkers = applications.some(
    (item) => item.jobId === app.jobId && item.status === 'Diterima',
  );
  const jobs = dbState.jobs.map((j) => {
    if (j.jobId !== app.jobId) return j;
    if (
      !hasRemainingActiveWorkers &&
      (j.status === 'Berjalan' || (j.acceptedCount || 0) >= Math.max(1, j.workersNeeded || 1))
    ) {
      return {...j, status: 'Selesai' as const};
    }
    return j;
  });

  const notif: NotificationItem = {
    notifId: `sidakerja_notif_done_${Date.now()}`,
    recipientUid: app.applicantUid,
    senderUid: uid,
    type: 'PEKERJAAN_SELESAI',
    title: `Pekerjaan Selesai: ${app.jobTitle}`,
    message: `${app.employerName} menandai pekerjaan selesai${thumbsUp ? ' dengan rekomendasi jempol' : ''}. Status Anda kembali Siap Kerja.`,
    waLink: buildWaLink(
      app.employerWhatsapp,
      `Terima kasih ${app.employerName}, pekerjaan "${app.jobTitle}" sudah selesai dengan baik.`,
    ),
    jobId: app.jobId,
    read: false,
  };

  const next: DemoDatabaseState = {
    ...dbState,
    applications,
    workers,
    jobs,
    notifications: [notif, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return next;
}

export function demoToggleAvailability(
  dbState: DemoDatabaseState,
  workerId: string,
  nextStatus: AvailabilityStatus,
): DemoDatabaseState {
  const nowIso = new Date().toISOString();
  const workers = dbState.workers.map((w) =>
    w.workerId === workerId
      ? {
          ...w,
          availabilityStatus: nextStatus,
          occupationCategory:
            nextStatus === 'SIAP KERJA'
              ? w.occupationCategory === 'Buruh Harian Lepas' ||
                w.occupationCategory === 'Karyawan Swasta'
                ? ('Belum/Tidak Bekerja' as SmartDesaOccupationCategory)
                : w.occupationCategory || ('Belum/Tidak Bekerja' as SmartDesaOccupationCategory)
              : w.occupationCategory === 'Belum/Tidak Bekerja'
                ? ('Buruh Harian Lepas' as SmartDesaOccupationCategory)
                : w.occupationCategory,
          activeJobEndDate: nextStatus === 'SIAP KERJA' ? '' : w.activeJobEndDate,
          activeApplicationId: nextStatus === 'SIAP KERJA' ? '' : w.activeApplicationId,
          activeJobTitle: nextStatus === 'SIAP KERJA' ? '' : w.activeJobTitle,
          lastEmploymentUpdatedIso: nowIso,
        }
      : w,
  );

  const applications =
    nextStatus === 'SEDANG BEKERJA'
      ? dbState.applications.map((a) =>
          a.workerId === workerId && a.status === 'Menunggu'
            ? {...a, status: 'Sudah Bekerja' as const}
            : a,
        )
      : dbState.applications;

  const next = {...dbState, workers, applications};
  saveDemoDatabase(next);
  return next;
}

export function demoSaveProfile(
  dbState: DemoDatabaseState,
  uid: string,
  input: SaveWorkerInput,
): DemoDatabaseState {
  const isAssisted = Boolean(input.isAssistedSenior);
  const workerId = input.workerId || (isAssisted ? `sidakerja_senior_${Date.now()}` : uid);
  const existing = dbState.workers.find((w) => w.workerId === workerId);
  const cleanWa = normalizeWhatsapp(input.whatsappNumber || input.companionPhone || '');
  const cleanNik = input.nik.replace(/\D/g, '');
  const resolvedIntent: AccountIntent =
    (input.accountIntent || existing?.accountIntent || 'pencari_kerja') === 'pencari_tenaga'
      ? 'pencari_tenaga'
      : 'pencari_kerja';
  const isMitra = resolvedIntent === 'pencari_tenaga';

  const updatedWorker: WorkerProfile = {
    workerId,
    uid: existing?.uid || (isAssisted ? workerId : uid),
    createdByUid: existing?.createdByUid || uid,
    accountIntent: resolvedIntent,
    fullName: input.fullName.trim(),
    kecamatan: input.kecamatan || existing?.kecamatan || DEFAULT_KECAMATAN,
    desa: input.desa || existing?.desa || DEFAULT_DESA,
    dusun: input.dusun,
    rtRw: input.rtRw.trim(),
    fullAddress: (input.fullAddress ?? existing?.fullAddress ?? '').trim(),
    birthYear: Number(input.birthYear) || 1990,
    profilePhoto: input.profilePhoto ?? existing?.profilePhoto ?? '',
    occupationCategory:
      input.occupationCategory ||
      existing?.occupationCategory ||
      (isMitra ? 'Wiraswasta' : 'Belum/Tidak Bekerja'),
    skillCategories: isMitra ? [] : input.skillCategories,
    skills: isMitra ? [] : input.skills,
    experienceNote: isMitra ? '' : input.experienceNote.trim(),
    wagePreference: input.wagePreference,
    expectedWage: Number(input.expectedWage) || 0,
    businessType: isMitra ? (input.businessType ?? existing?.businessType ?? '').trim() : '',
    businessAddress: isMitra
      ? (input.businessAddress ?? existing?.businessAddress ?? '').trim()
      : '',
    businessPhoto: isMitra ? (input.businessPhoto ?? existing?.businessPhoto ?? '') : '',
    neededJobTitle: isMitra
      ? (input.neededJobTitle ?? existing?.neededJobTitle ?? '').trim()
      : '',
    portfolioPhotos: isMitra ? [] : input.portfolioPhotos.slice(0, 3),
    availabilityStatus: isMitra ? 'SIAP KERJA' : existing?.availabilityStatus || 'SIAP KERJA',
    verificationStatus: input.autoVerifyAsAdmin
      ? 'Terverifikasi'
      : existing?.verificationStatus || 'Menunggu Verifikasi',
    isAssistedSenior: isAssisted,
    companionLabel: input.companionLabel || existing?.companionLabel || '',
    thumbsUpCount: existing?.thumbsUpCount ?? 0,
    completedJobsCount: existing?.completedJobsCount ?? 0,
    activeJobEndDate: isMitra ? '' : existing?.activeJobEndDate ?? '',
    activeApplicationId: isMitra ? '' : existing?.activeApplicationId ?? '',
  };

  const prevSecret = dbState.secrets[workerId];
  const updatedSecret: WorkerSecret = {
    workerId,
    uid: updatedWorker.uid,
    createdByUid: updatedWorker.createdByUid,
    nikEncrypted:
      cleanNik.length === 16
        ? `enc_sha256_sidakerja_${cleanNik.slice(-4)}`
        : prevSecret?.nikEncrypted || 'enc_sha256_sidakerja',
    nikMasked:
      cleanNik.length === 16
        ? maskNik(cleanNik)
        : prevSecret?.nikMasked || maskNik(''),
    whatsappNumber: cleanWa || prevSecret?.whatsappNumber || '',
    otpVerified: true,
    companionPhone: normalizeWhatsapp(input.companionPhone || prevSecret?.companionPhone || ''),
  };

  const workers = existing
    ? dbState.workers.map((w) => (w.workerId === workerId ? updatedWorker : w))
    : [updatedWorker, ...dbState.workers];

  const next: DemoDatabaseState = {
    ...dbState,
    workers,
    secrets: {...dbState.secrets, [workerId]: updatedSecret},
  };
  saveDemoDatabase(next);
  return next;
}

export function demoVerifyCitizen(
  dbState: DemoDatabaseState,
  adminUid: string,
  worker: WorkerProfile,
  status: VerificationStatus,
): DemoDatabaseState {
  const workers = dbState.workers.map((w) =>
    w.workerId === worker.workerId ? {...w, verificationStatus: status} : w,
  );
  const notif: NotificationItem = {
    notifId: `sijenggung_notif_verify_${Date.now()}`,
    recipientUid: worker.uid,
    senderUid: adminUid,
    type: 'VERIFIKASI_AKUN',
    title:
      status === 'Terverifikasi'
        ? `Akun Warga Terverifikasi ${worker.desa || DEFAULT_DESA}`
        : 'Verifikasi Data Perlu Diperiksa',
    message:
      status === 'Terverifikasi'
        ? `Perangkat ${worker.desa || DEFAULT_DESA} telah memvalidasi data Anda. Profil kini tampil aktif di direktori.`
        : `Data NIK atau alamat dusun belum sesuai catatan RT ${worker.desa || DEFAULT_DESA}.`,
    waLink: '',
    jobId: '',
    read: false,
  };
  const next: DemoDatabaseState = {
    ...dbState,
    workers,
    notifications: [notif, ...dbState.notifications],
  };
  saveDemoDatabase(next);
  return next;
}

export function demoCreateVillageReport(
  dbState: DemoDatabaseState,
  adminUid: string,
  input: {
    adminName: string;
    kecamatan: string;
    desa: string;
    periodType: ReportPeriodType;
    periodLabel: string;
    reportDate?: string;
    totalWorkers: number;
    readyWorkers: number;
    workingWorkers: number;
    openJobs: number;
    completedJobs: number;
    notes: string;
  },
): DemoDatabaseState {
  const validDate =
    input.reportDate && /^\d{4}-\d{2}-\d{2}$/.test(input.reportDate.trim())
      ? input.reportDate.trim()
      : new Date().toISOString().slice(0, 10);
  const report: VillageReport = {
    reportId: `sijenggung_rep_${Date.now()}`,
    adminUid,
    adminName: input.adminName,
    kecamatan: input.kecamatan || DEFAULT_KECAMATAN,
    desa: input.desa || DEFAULT_DESA,
    periodType: input.periodType,
    periodLabel: input.periodLabel,
    totalWorkers: input.totalWorkers,
    readyWorkers: input.readyWorkers,
    workingWorkers: input.workingWorkers,
    openJobs: input.openJobs,
    completedJobs: input.completedJobs,
    notes: input.notes,
    createdAtIso: validDate,
  };
  const reports = [report, ...dbState.reports].sort((a, b) =>
    (b.createdAtIso || '').localeCompare(a.createdAtIso || ''),
  );
  const next: DemoDatabaseState = {
    ...dbState,
    reports,
  };
  saveDemoDatabase(next);
  return next;
}

export interface UpdateJobAvailabilityInput {
  action: 'extend_reopen' | 'close';
  applyDeadlineIso?: string;
  maxApplicants?: number;
  workersNeeded?: number;
}

export function demoUpdateJobAvailability(
  dbState: DemoDatabaseState,
  uid: string,
  jobId: string,
  input: UpdateJobAvailabilityInput,
): DemoDatabaseState {
  const target = dbState.jobs.find((j) => j.jobId === jobId);
  if (!target) {
    throw new Error('Lowongan pekerjaan tidak ditemukan.');
  }
  if (target.employerUid !== uid) {
    throw new Error('Hanya mitra pembuat lowongan yang dapat memperbarui status ini.');
  }

  if (input.action === 'close') {
    const jobs = dbState.jobs.map((j) =>
      j.jobId === jobId
        ? {
            ...j,
            status: 'Ditutup' as const,
            closedReason: 'manual' as const,
            updatedAt: new Date().toISOString(),
          }
        : j,
    );
    const next = {...dbState, jobs};
    saveDemoDatabase(next);
    return next;
  }

  const counts = buildApplicantCountsByJob(dbState.applications);
  const activeApplicantCount = counts[jobId] || 0;
  const acceptedCount = target.acceptedCount || 0;
  const nextWorkersNeeded = Math.max(
    1,
    acceptedCount,
    Number(input.workersNeeded ?? target.workersNeeded) || 1,
  );
  const nextMaxApplicants =
    input.maxApplicants && Number(input.maxApplicants) > 0
      ? Math.max(1, Math.floor(Number(input.maxApplicants)))
      : undefined;

  if (nextMaxApplicants && nextMaxApplicants <= activeApplicantCount) {
    throw new Error(
      `Saat ini sudah ada ${activeApplicantCount} pelamar aktif. Naikkan batas pelamar minimal menjadi ${activeApplicantCount + 1} atau kosongkan batas pelamar.`,
    );
  }

  let nextDeadlineIso: string | undefined;
  if (input.applyDeadlineIso && input.applyDeadlineIso.trim()) {
    const parsedMs = Date.parse(input.applyDeadlineIso.trim());
    if (!Number.isFinite(parsedMs) || parsedMs <= Date.now()) {
      throw new Error('Batas waktu baru harus lebih besar dari waktu saat ini.');
    }
    nextDeadlineIso = new Date(parsedMs).toISOString();
  }

  if (acceptedCount >= nextWorkersNeeded) {
    throw new Error(
      `Sudah ada ${acceptedCount} pekerja diterima. Tambah kuota orang dibutuhkan minimal menjadi ${acceptedCount + 1} untuk membuka kembali lowongan.`,
    );
  }

  const jobs = dbState.jobs.map((j) =>
    j.jobId === jobId
      ? {
          ...j,
          status: 'Terbuka' as const,
          applyDeadlineIso: nextDeadlineIso,
          maxApplicants: nextMaxApplicants,
          workersNeeded: nextWorkersNeeded,
          closedReason: undefined,
          updatedAt: new Date().toISOString(),
        }
      : j,
  );

  const next = {...dbState, jobs};
  saveDemoDatabase(next);
  return next;
}

export function demoDeleteActivity(
  dbState: DemoDatabaseState,
  uid: string,
  applicationId: string,
): DemoDatabaseState {
  const applications = dbState.applications.map((item) => {
    if (item.applicationId !== applicationId) return item;
    if (item.applicantUid !== uid && item.employerUid !== uid) return item;
    const prevHidden = item.hiddenForUids || [];
    if (prevHidden.includes(uid)) return item;
    return {
      ...item,
      hiddenForUids: [...prevHidden, uid],
    };
  });
  const next: DemoDatabaseState = {...dbState, applications};
  saveDemoDatabase(next);
  return next;
}

export function demoDeleteClosedActivities(
  dbState: DemoDatabaseState,
  uid: string,
  scope: 'lamaran' | 'pelamar',
): DemoDatabaseState {
  const applications = dbState.applications.map((item) => {
    const matchesScope =
      scope === 'lamaran' ? item.applicantUid === uid : item.employerUid === uid;
    if (!matchesScope) return item;
    if (item.status === 'Menunggu' || item.status === 'Diterima') return item;
    const prevHidden = item.hiddenForUids || [];
    if (prevHidden.includes(uid)) return item;
    return {
      ...item,
      hiddenForUids: [...prevHidden, uid],
    };
  });
  const next: DemoDatabaseState = {...dbState, applications};
  saveDemoDatabase(next);
  return next;
}

export function demoDeleteNotification(
  dbState: DemoDatabaseState,
  uid: string,
  notifId: string,
): DemoDatabaseState {
  const notifications = dbState.notifications.filter(
    (n) => !(n.notifId === notifId && n.recipientUid === uid),
  );
  const next: DemoDatabaseState = {...dbState, notifications};
  saveDemoDatabase(next);
  return next;
}

export function demoClearNotifications(
  dbState: DemoDatabaseState,
  uid: string,
): DemoDatabaseState {
  const notifications = dbState.notifications.filter((n) => n.recipientUid !== uid);
  const next: DemoDatabaseState = {...dbState, notifications};
  saveDemoDatabase(next);
  return next;
}

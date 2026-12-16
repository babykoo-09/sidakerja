import type {DusunName, SmartDesaOccupationCategory} from '../types/gawe';

export interface SijenggungDusunInfo {
  dusun: DusunName;
  rw: string;
  rtList: string[];
  kadusName: string;
  population: number;
  households: number;
}

export interface SmartDesaOccupationStat {
  category: SmartDesaOccupationCategory;
  populationCount: number;
  sharePct: number;
  group: 'Produktif / Bekerja' | 'Pencari Kerja / Belum Bekerja' | 'Non-Angkatan Kerja';
}

export const SIJENGGUNG_WILAYAH = {
  kabupaten: 'Kabupaten Banjarnegara',
  kecamatanId: '33.04.09',
  kecamatan: 'Banjarmangu',
  desaId: '33.04.09.2015',
  desa: 'Sijenggung',
  desaType: 'Desa' as const,
  postalCode: '53452',
  totalPopulation: 1937,
  malePopulation: 976,
  femalePopulation: 961,
  totalKk: 665,
  smartDesaUrl: 'https://sijenggung.smartdesa.net/statistik/pekerjaan',
};

export const SIJENGGUNG_DUSUN_STATS: SijenggungDusunInfo[] = [
  {
    dusun: 'Dusun 1 (RW 001)',
    rw: 'RW 001',
    rtList: ['RT 01 / RW 001', 'RT 02 / RW 001', 'RT 03 / RW 001', 'RT 04 / RW 001'],
    kadusName: 'Amin Setianto',
    population: 734,
    households: 257,
  },
  {
    dusun: 'Dusun 2 (RW 002)',
    rw: 'RW 002',
    rtList: ['RT 01 / RW 002', 'RT 02 / RW 002', 'RT 03 / RW 002', 'RT 04 / RW 002'],
    kadusName: 'Bispanto',
    population: 697,
    households: 242,
  },
  {
    dusun: 'Dusun 3 (RW 003)',
    rw: 'RW 003',
    rtList: ['RT 01 / RW 003', 'RT 02 / RW 003', 'RT 03 / RW 003'],
    kadusName: 'Pondeh',
    population: 506,
    households: 166,
  },
];

// Klasifikasi pekerjaan merujuk SmartDesa Desa Sijenggung (sijenggung.smartdesa.net/statistik/pekerjaan)
// Total penduduk monografi: 1.937 jiwa (dominan Petani/Pekebun ~50,4% & Buruh Harian Lepas ~7,5%)
export const SIJENGGUNG_SMARTDESA_OCCUPATIONS: SmartDesaOccupationStat[] = [
  {
    category: 'Petani/Pekebun',
    populationCount: 976,
    sharePct: 50.4,
    group: 'Produktif / Bekerja',
  },
  {
    category: 'Belum/Tidak Bekerja',
    populationCount: 248,
    sharePct: 12.8,
    group: 'Pencari Kerja / Belum Bekerja',
  },
  {
    category: 'Mengurus Rumah Tangga',
    populationCount: 236,
    sharePct: 12.2,
    group: 'Non-Angkatan Kerja',
  },
  {
    category: 'Pelajar/Mahasiswa',
    populationCount: 163,
    sharePct: 8.4,
    group: 'Non-Angkatan Kerja',
  },
  {
    category: 'Buruh Harian Lepas',
    populationCount: 145,
    sharePct: 7.5,
    group: 'Produktif / Bekerja',
  },
  {
    category: 'Wiraswasta',
    populationCount: 68,
    sharePct: 3.5,
    group: 'Produktif / Bekerja',
  },
  {
    category: 'Pedagang',
    populationCount: 39,
    sharePct: 2.0,
    group: 'Produktif / Bekerja',
  },
  {
    category: 'Karyawan Swasta',
    populationCount: 29,
    sharePct: 1.5,
    group: 'Produktif / Bekerja',
  },
  {
    category: 'Perangkat Desa',
    populationCount: 14,
    sharePct: 0.7,
    group: 'Produktif / Bekerja',
  },
  {
    category: 'Pensiunan',
    populationCount: 7,
    sharePct: 0.4,
    group: 'Non-Angkatan Kerja',
  },
  {
    category: 'Pekerjaan Lainnya',
    populationCount: 12,
    sharePct: 0.6,
    group: 'Produktif / Bekerja',
  },
];

export const DISNAKER_BANJARMANGU_SUMMARY = {
  kecamatan: 'Banjarmangu',
  pendaftar2021: 275,
  penempatan2021: 93,
  placementRatePct: 34,
  pendaftar2022: 428,
  pendaftar2022L: 222,
  pendaftar2022P: 206,
  umkBanjarnegara2024: 2038005,
  umkBanjarnegara2025: 2170475,
  umkBanjarnegara2026: 2327813,
  tptBanjarnegara2025Pct: 5.39,
  tptBanjarnegaraPrevPct: 5.57,
  tpakBanjarnegaraPct: 73.92,
  angkatanKerjaBanjarnegara: 615877,
  pendudukBekerjaBanjarnegara: 582693,
  pengangguranTerbukaBanjarnegara: 33184,
};

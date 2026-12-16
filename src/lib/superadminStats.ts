import {
  BANJARNEGARA_KECAMATAN_GROUPS,
  BANJARNEGARA_VILLAGES,
} from '../data/banjarnegaraWilayah';
import {
  CURRENT_WORK_STATUS_OPTIONS,
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  inferOccupationCategory,
  type JobListing,
  type LocalAuthAccount,
  type SmartDesaOccupationCategory,
  type VillageAdminToken,
  type WorkerProfile,
} from '../types/gawe';

export type ScopeLevel = 'kabupaten' | 'kecamatan' | 'desa';

export interface RegionScopeOptions {
  scopeLevel: ScopeLevel;
  selectedKecamatan: string;
  selectedDesa: string;
}

export interface WorkStatusDistributionItem {
  category: SmartDesaOccupationCategory;
  count: number;
  pct: number;
  barPct: number;
}

export interface ActiveVillageSummary {
  kecamatan: string;
  desa: string;
  desaType: 'Desa' | 'Kelurahan';
  count: number;
}

export interface WorkStatusDistributionSummary {
  totalSampleCount: number;
  citizensCount: number;
  mitraCount: number;
  items: WorkStatusDistributionItem[];
  activeVillages: ActiveVillageSummary[];
  totalVillagesInScope: number;
}

export interface ScopedKpiStats {
  totalProfiles: number;
  totalCitizens: number;
  ready: number;
  working: number;
  totalMitras: number;
  openJobs: number;
  adminCount: number;
  activeTokensInScope: number;
  totalTokensInScope: number;
}

const VALID_BANJARNEGARA_KECAMATAN = new Set(
  BANJARNEGARA_KECAMATAN_GROUPS.map((g) => normalizeRegionName(g.kecamatanName)),
);

const DESA_TYPE_LOOKUP = new Map<string, 'Desa' | 'Kelurahan'>(
  BANJARNEGARA_VILLAGES.map((v) => [
    `${normalizeRegionName(v.kecamatanName)}::${normalizeRegionName(v.desaName)}`,
    v.desaType,
  ]),
);

export function normalizeRegionName(value?: string): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .replace(/^(kecamatan|kec\.?|desa|kelurahan|kel\.?)\s+/i, '')
    .replace(/\s+/g, ' ');
}

export function getDesaTypeLabel(kecamatan: string, desa: string): 'Desa' | 'Kelurahan' {
  const key = `${normalizeRegionName(kecamatan)}::${normalizeRegionName(desa)}`;
  return DESA_TYPE_LOOKUP.get(key) || 'Desa';
}

export function matchesRegionScope(
  itemKecamatan: string | undefined,
  itemDesa: string | undefined,
  options: RegionScopeOptions,
): boolean {
  const resolvedKec = normalizeRegionName(itemKecamatan || DEFAULT_KECAMATAN);
  const resolvedDesa = normalizeRegionName(itemDesa || DEFAULT_DESA);

  if (options.scopeLevel === 'kabupaten') {
    return VALID_BANJARNEGARA_KECAMATAN.has(resolvedKec);
  }

  const targetKec = normalizeRegionName(options.selectedKecamatan);
  if (resolvedKec !== targetKec) {
    return false;
  }

  if (options.scopeLevel === 'kecamatan') {
    return true;
  }

  const targetDesa = normalizeRegionName(options.selectedDesa);
  return resolvedDesa === targetDesa;
}

export function countVillagesInScope(options: RegionScopeOptions): number {
  if (options.scopeLevel === 'kabupaten') {
    return BANJARNEGARA_VILLAGES.length;
  }
  if (options.scopeLevel === 'kecamatan') {
    const targetKec = normalizeRegionName(options.selectedKecamatan);
    const group = BANJARNEGARA_KECAMATAN_GROUPS.find(
      (g) => normalizeRegionName(g.kecamatanName) === targetKec,
    );
    return group ? group.villages.length : 0;
  }
  return 1;
}

export function computeWorkStatusDistribution(
  scopedWorkers: WorkerProfile[],
  options: RegionScopeOptions,
): WorkStatusDistributionSummary {
  const counts = new Map<SmartDesaOccupationCategory, number>();
  const villageCounts = new Map<string, ActiveVillageSummary>();
  let citizensCount = 0;
  let mitraCount = 0;

  for (const w of scopedWorkers) {
    if (w.accountIntent === 'pencari_tenaga') {
      mitraCount += 1;
    } else {
      citizensCount += 1;
    }

    const cat = inferOccupationCategory(w);
    counts.set(cat, (counts.get(cat) || 0) + 1);

    const kec = (w.kecamatan || DEFAULT_KECAMATAN).trim();
    const desa = (w.desa || DEFAULT_DESA).trim();
    const key = `${normalizeRegionName(kec)}::${normalizeRegionName(desa)}`;
    const existing = villageCounts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      villageCounts.set(key, {
        kecamatan: kec,
        desa,
        desaType: getDesaTypeLabel(kec, desa),
        count: 1,
      });
    }
  }

  const totalSampleCount = scopedWorkers.length;

  const items: WorkStatusDistributionItem[] = CURRENT_WORK_STATUS_OPTIONS.map(
    (category) => {
      const count = counts.get(category) || 0;
      const barPct = totalSampleCount > 0 ? (count / totalSampleCount) * 100 : 0;
      const pct =
        totalSampleCount > 0 ? Number(((count / totalSampleCount) * 100).toFixed(1)) : 0;
      return {
        category,
        count,
        pct,
        barPct,
      };
    },
  );

  const activeVillages = Array.from(villageCounts.values()).sort(
    (a, b) => b.count - a.count || a.desa.localeCompare(b.desa, 'id'),
  );

  return {
    totalSampleCount,
    citizensCount,
    mitraCount,
    items,
    activeVillages,
    totalVillagesInScope: countVillagesInScope(options),
  };
}

export function computeScopedKpiStats(
  scopedWorkers: WorkerProfile[],
  scopedJobs: JobListing[],
  scopedAdmins: LocalAuthAccount[],
  scopedTokens: VillageAdminToken[],
): ScopedKpiStats {
  const citizens = scopedWorkers.filter((w) => w.accountIntent !== 'pencari_tenaga');
  const mitras = scopedWorkers.filter((w) => w.accountIntent === 'pencari_tenaga');
  const ready = citizens.filter((w) => w.availabilityStatus === 'SIAP KERJA').length;
  const working = citizens.filter((w) => w.availabilityStatus === 'SEDANG BEKERJA').length;
  const openJobs = scopedJobs.filter((j) => j.status === 'Terbuka').length;
  const activeTokensInScope = scopedTokens.filter((t) => t.status === 'aktif').length;

  return {
    totalProfiles: scopedWorkers.length,
    totalCitizens: citizens.length,
    ready,
    working,
    totalMitras: mitras.length,
    openJobs,
    adminCount: scopedAdmins.length,
    activeTokensInScope,
    totalTokensInScope: scopedTokens.length,
  };
}

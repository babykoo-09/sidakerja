import banjarnegaraGeoJson from '../data/banjarnegaraGeoMap.json';
import {
  BANJARNEGARA_KECAMATAN_BPS,
  BANJARNEGARA_KECAMATAN_GROUPS,
  BANJARNEGARA_MACRO_STATS,
  BANJARNEGARA_VILLAGES,
} from '../data/banjarnegaraWilayah';
import {DISNAKER_BANJARMANGU_SUMMARY, SIJENGGUNG_WILAYAH} from '../data/sijenggungData';
import {
  inferSkillCategories,
  type JobApplication,
  type JobListing,
  type VillageAdminToken,
  type WorkerProfile,
} from '../types/gawe';
import {normalizeRegionName} from './superadminStats';

export interface GeoDesaFeature {
  id: string;
  name: string;
  type: 'Desa' | 'Kelurahan';
  kecId: string;
  kec: string;
  luasHa: number;
  cx: number;
  cy: number;
  bbox: [number, number, number, number];
  d: string;
}

export interface GeoKecamatanFeature {
  id: string;
  name: string;
  cx: number;
  cy: number;
  bbox: [number, number, number, number];
  desaCount: number;
}

export interface BanjarnegaraGeoDataset {
  viewBox: [number, number, number, number];
  source: string;
  totalKecamatan: number;
  totalDesa: number;
  kecamatans: GeoKecamatanFeature[];
  desas: GeoDesaFeature[];
}

export const BANJARNEGARA_GEO = banjarnegaraGeoJson as BanjarnegaraGeoDataset;

export interface RegionImpactMetrics {
  regionId: string;
  regionName: string;
  regionType: 'Kabupaten' | 'Kecamatan' | 'Desa' | 'Kelurahan';
  kecamatanName?: string;
  totalUsers: number;
  citizensCount: number;
  readyCount: number;
  workingCount: number;
  mitraCount: number;
  verifiedCount: number;
  openJobsCount: number;
  totalSlots: number;
  filledSlots: number;
  completedJobsTotal: number;
  thumbsUpTotal: number;
  applicationsCount: number;
  matchedApplicationsCount: number;
  acceptedApplicationsCount: number;
  /** Ketepatan kecocokan keahlian warga terhadap syarat lowongan (%) */
  skillMatchAccuracyPct: number | null;
  /** Tingkat serapan/penempatan warga terverifikasi menjadi bekerja/berpengalaman (%) */
  placementAccuracyPct: number | null;
  /** Peningkatan poin persentase dibanding penempatan konvensional Disnaker (34%) */
  placementLiftPts: number | null;
  /** Rasio profil tervalidasi perangkat desa (%) */
  verificationAccuracyPct: number | null;
  /** Rasio apresiasi jempol mitra per pekerjaan selesai (%) */
  mitraSatisfactionPct: number | null;
  /** Indeks akurasi manfaat terpadu SIDAKERJA (%) */
  benefitAccuracyScore: number | null;
  /** Estimasi nilai ekonomi/upah yang tersalurkan (Rp) */
  estimatedWageFlow: number;
  activeTokenCount: number;
  usedTokenCount: number;
  activeDesaCount: number;
  totalDesaCount: number;
  /** Data referensi BPS Kabupaten Banjarnegara (3304) & Monografi Desa */
  bpsPopulation: number | null;
  bpsLaborForce: number | null;
  bpsUnemployedBaseline: number | null;
  /** Persentase warga SIDAKERJA wilayah yang saat ini bekerja (%) */
  liveEmploymentRatePct: number | null;
  /** Persentase warga SIDAKERJA wilayah yang masih menganggur / siap kerja (%) */
  liveUnemploymentRatePct: number | null;
  /** Proyeksi TPT wilayah real-time setelah serapan kerja SIDAKERJA (%) */
  adjustedRegionalTptPct: number | null;
}

export interface RecentEmployedTransition {
  workerId: string;
  fullName: string;
  desa: string;
  kecamatan: string;
  jobTitle: string;
  occupationCategory: string;
  updatedAtIso: string;
}

export interface BanjarnegaraImpactSummary {
  kabupaten: RegionImpactMetrics;
  byKecamatanId: Record<string, RegionImpactMetrics>;
  byDesaId: Record<string, RegionImpactMetrics>;
  topKecamatans: RegionImpactMetrics[];
  topDesas: RegionImpactMetrics[];
  recentEmployedWorkers: RecentEmployedTransition[];
  baselinePlacementPct: number;
}

const DESA_LOOKUP = new Map<string, {desaId: string; kecamatanId: string; kecamatanName: string; desaName: string; desaType: 'Desa' | 'Kelurahan'}>();
const KEC_LOOKUP = new Map<string, {kecamatanId: string; kecamatanName: string; desaCount: number}>();

for (const g of BANJARNEGARA_KECAMATAN_GROUPS) {
  KEC_LOOKUP.set(normalizeRegionName(g.kecamatanName), {
    kecamatanId: g.kecamatanId,
    kecamatanName: g.kecamatanName,
    desaCount: g.villages.length,
  });
}

for (const v of BANJARNEGARA_VILLAGES) {
  DESA_LOOKUP.set(
    `${normalizeRegionName(v.kecamatanName)}::${normalizeRegionName(v.desaName)}`,
    v,
  );
}

function resolveRegionIds(kecamatan?: string, desa?: string): {
  kecamatanId: string;
  desaId: string;
} {
  const kNorm = normalizeRegionName(kecamatan || '');
  const dNorm = normalizeRegionName(desa || '');
  if (kNorm && dNorm) {
    const exact = DESA_LOOKUP.get(`${kNorm}::${dNorm}`);
    if (exact) {
      return {kecamatanId: exact.kecamatanId, desaId: exact.desaId};
    }
  }
  const kec = kNorm ? KEC_LOOKUP.get(kNorm) : undefined;
  return {
    kecamatanId: kec?.kecamatanId || '',
    desaId: '',
  };
}

function isApplicationSkillMatched(
  app: JobApplication,
  job: JobListing | undefined,
  worker: WorkerProfile | undefined,
): boolean {
  if (!job) {
    return app.applicantSkills.length > 0;
  }
  const reqSkills = job.skillsRequired.map((s) => s.trim().toLowerCase());
  const appSkills = app.applicantSkills.map((s) => s.trim().toLowerCase());
  const directMatch = appSkills.some((as) =>
    reqSkills.some((rs) => as.includes(rs) || rs.includes(as)),
  );
  if (directMatch) return true;
  const inferredCats = inferSkillCategories(app.applicantSkills);
  if (inferredCats.includes(job.category)) return true;
  if (worker && worker.skillCategories.includes(job.category)) return true;
  return false;
}

interface RawBucket {
  regionId: string;
  regionName: string;
  regionType: 'Kabupaten' | 'Kecamatan' | 'Desa' | 'Kelurahan';
  kecamatanName?: string;
  workers: WorkerProfile[];
  jobs: JobListing[];
  applications: JobApplication[];
  matchedApps: number;
  acceptedApps: number;
  activeTokens: number;
  usedTokens: number;
  activeDesaIds: Set<string>;
  totalDesaCount: number;
}

function createBucket(
  regionId: string,
  regionName: string,
  regionType: RawBucket['regionType'],
  totalDesaCount: number,
  kecamatanName?: string,
): RawBucket {
  return {
    regionId,
    regionName,
    regionType,
    kecamatanName,
    workers: [],
    jobs: [],
    applications: [],
    matchedApps: 0,
    acceptedApps: 0,
    activeTokens: 0,
    usedTokens: 0,
    activeDesaIds: new Set<string>(),
    totalDesaCount,
  };
}

function finalizeBucket(b: RawBucket): RegionImpactMetrics {
  const citizens = b.workers.filter((w) => w.accountIntent !== 'pencari_tenaga');
  const mitras = b.workers.filter((w) => w.accountIntent === 'pencari_tenaga');
  const ready = citizens.filter((w) => w.availabilityStatus === 'SIAP KERJA');
  const working = citizens.filter((w) => w.availabilityStatus === 'SEDANG BEKERJA');
  const verifiedAll = b.workers.filter((w) => w.verificationStatus === 'Terverifikasi');
  const verifiedCitizens = citizens.filter((w) => w.verificationStatus === 'Terverifikasi');

  const openJobs = b.jobs.filter((j) => j.status === 'Terbuka');
  const totalSlots = b.jobs.reduce((acc, j) => acc + (j.workersNeeded || 0), 0);
  const filledSlots = b.jobs.reduce((acc, j) => acc + (j.acceptedCount || 0), 0);

  const completedJobsTotal = citizens.reduce(
    (acc, w) => acc + (w.completedJobsCount || 0),
    0,
  );
  const workerThumbs = citizens.reduce((acc, w) => acc + (w.thumbsUpCount || 0), 0);
  const thumbsUpTotal = workerThumbs;

  // Warga yang sudah bekerja saat ini atau memiliki riwayat pekerjaan selesai lewat platform
  const placedOrExperiencedCitizens = verifiedCitizens.filter(
    (w) => w.availabilityStatus === 'SEDANG BEKERJA' || w.completedJobsCount > 0,
  ).length;

  const skillMatchAccuracyPct =
    b.applications.length > 0
      ? Math.round((b.matchedApps / b.applications.length) * 100)
      : openJobs.length > 0 && citizens.length > 0
        ? Math.round(
            (citizens.filter((c) =>
              openJobs.some((j) => c.skillCategories.includes(j.category)),
            ).length /
              citizens.length) *
              100,
          )
        : null;

  const placementAccuracyPct =
    verifiedCitizens.length > 0
      ? Math.round((placedOrExperiencedCitizens / verifiedCitizens.length) * 100)
      : null;

  const placementLiftPts =
    placementAccuracyPct !== null
      ? placementAccuracyPct - DISNAKER_BANJARMANGU_SUMMARY.placementRatePct
      : null;

  const verificationAccuracyPct =
    b.workers.length > 0
      ? Math.round((verifiedAll.length / b.workers.length) * 100)
      : null;

  const mitraSatisfactionPct =
    completedJobsTotal > 0
      ? Math.min(100, Math.round((workerThumbs / completedJobsTotal) * 100))
      : null;

  const parts: Array<{val: number; weight: number}> = [];
  if (skillMatchAccuracyPct !== null) parts.push({val: skillMatchAccuracyPct, weight: 0.3});
  if (placementAccuracyPct !== null) parts.push({val: placementAccuracyPct, weight: 0.3});
  if (verificationAccuracyPct !== null)
    parts.push({val: verificationAccuracyPct, weight: 0.2});
  if (mitraSatisfactionPct !== null) parts.push({val: mitraSatisfactionPct, weight: 0.2});

  const benefitAccuracyScore =
    parts.length > 0
      ? Math.round(
          parts.reduce((acc, p) => acc + p.val * p.weight, 0) /
            parts.reduce((acc, p) => acc + p.weight, 0),
        )
      : null;

  const avgCitizenWage =
    citizens.length > 0
      ? citizens.reduce((acc, w) => acc + (w.expectedWage || 100000), 0) / citizens.length
      : 100000;
  const estimatedWageFlow = Math.round(
    completedJobsTotal * avgCitizenWage * 3 + working.length * avgCitizenWage * 6,
  );

  // Referensi baseline BPS & real-time employment vs unemployment rates
  let bpsPopulation: number | null = null;
  let bpsLaborForce: number | null = null;
  let bpsUnemployedBaseline: number | null = null;

  if (b.regionType === 'Kabupaten') {
    bpsPopulation = BANJARNEGARA_MACRO_STATS.totalPenduduk;
    bpsLaborForce = BANJARNEGARA_MACRO_STATS.angkatanKerja;
    bpsUnemployedBaseline = BANJARNEGARA_MACRO_STATS.pengangguranTerbuka;
  } else if (b.regionType === 'Kecamatan') {
    const kecBps = BANJARNEGARA_KECAMATAN_BPS[b.regionId];
    if (kecBps) {
      bpsPopulation = kecBps.population;
      bpsLaborForce = kecBps.estLaborForce;
      bpsUnemployedBaseline = kecBps.estUnemployed;
    }
  } else if (b.regionId === SIJENGGUNG_WILAYAH.desaId) {
    bpsPopulation = SIJENGGUNG_WILAYAH.totalPopulation;
    bpsLaborForce = Math.round(
      SIJENGGUNG_WILAYAH.totalPopulation *
        (BANJARNEGARA_MACRO_STATS.angkatanKerja / BANJARNEGARA_MACRO_STATS.totalPenduduk),
    );
    bpsUnemployedBaseline = Math.round(
      bpsLaborForce * (BANJARNEGARA_MACRO_STATS.tptPct / 100),
    );
  }

  const liveEmploymentRatePct =
    citizens.length > 0 ? Math.round((working.length / citizens.length) * 100) : null;
  const liveUnemploymentRatePct =
    citizens.length > 0 ? Math.round((ready.length / citizens.length) * 100) : null;
  const adjustedRegionalTptPct =
    bpsLaborForce && bpsLaborForce > 0 && bpsUnemployedBaseline !== null
      ? Number(
          Math.max(
            0,
            ((bpsUnemployedBaseline - working.length) / bpsLaborForce) * 100,
          ).toFixed(2),
        )
      : null;

  return {
    regionId: b.regionId,
    regionName: b.regionName,
    regionType: b.regionType,
    kecamatanName: b.kecamatanName,
    totalUsers: b.workers.length,
    citizensCount: citizens.length,
    readyCount: ready.length,
    workingCount: working.length,
    mitraCount: mitras.length,
    verifiedCount: verifiedAll.length,
    openJobsCount: openJobs.length,
    totalSlots,
    filledSlots,
    completedJobsTotal,
    thumbsUpTotal,
    applicationsCount: b.applications.length,
    matchedApplicationsCount: b.matchedApps,
    acceptedApplicationsCount: b.acceptedApps,
    skillMatchAccuracyPct,
    placementAccuracyPct,
    placementLiftPts,
    verificationAccuracyPct,
    mitraSatisfactionPct,
    benefitAccuracyScore,
    estimatedWageFlow,
    activeTokenCount: b.activeTokens,
    usedTokenCount: b.usedTokens,
    activeDesaCount: b.activeDesaIds.size,
    totalDesaCount: b.totalDesaCount,
    bpsPopulation,
    bpsLaborForce,
    bpsUnemployedBaseline,
    liveEmploymentRatePct,
    liveUnemploymentRatePct,
    adjustedRegionalTptPct,
  };
}

export function computeBanjarnegaraImpact(
  workers: WorkerProfile[],
  jobs: JobListing[],
  applications: JobApplication[],
  adminTokens: VillageAdminToken[],
): BanjarnegaraImpactSummary {
  const kabBucket = createBucket(
    '33.04',
    'Kabupaten Banjarnegara',
    'Kabupaten',
    BANJARNEGARA_VILLAGES.length,
  );

  const kecBuckets = new Map<string, RawBucket>();
  for (const g of BANJARNEGARA_KECAMATAN_GROUPS) {
    kecBuckets.set(
      g.kecamatanId,
      createBucket(g.kecamatanId, g.kecamatanName, 'Kecamatan', g.villages.length),
    );
  }

  const desaBuckets = new Map<string, RawBucket>();
  for (const v of BANJARNEGARA_VILLAGES) {
    desaBuckets.set(
      v.desaId,
      createBucket(v.desaId, v.desaName, v.desaType, 1, v.kecamatanName),
    );
  }

  const workerById = new Map<string, WorkerProfile>();
  for (const w of workers) {
    workerById.set(w.workerId, w);
    workerById.set(w.uid, w);
    const {kecamatanId, desaId} = resolveRegionIds(w.kecamatan, w.desa);
    kabBucket.workers.push(w);
    if (desaId) {
      kabBucket.activeDesaIds.add(desaId);
    }
    const kb = kecBuckets.get(kecamatanId);
    if (kb) {
      kb.workers.push(w);
      if (desaId) kb.activeDesaIds.add(desaId);
    }
    const db = desaId ? desaBuckets.get(desaId) : undefined;
    if (db) {
      db.workers.push(w);
      db.activeDesaIds.add(desaId);
    }
  }

  const jobById = new Map<string, JobListing>();
  for (const j of jobs) {
    jobById.set(j.jobId, j);
    const {kecamatanId, desaId} = resolveRegionIds(j.kecamatan, j.desa);
    kabBucket.jobs.push(j);
    if (desaId) kabBucket.activeDesaIds.add(desaId);
    const kb = kecBuckets.get(kecamatanId);
    if (kb) {
      kb.jobs.push(j);
      if (desaId) kb.activeDesaIds.add(desaId);
    }
    const db = desaId ? desaBuckets.get(desaId) : undefined;
    if (db) {
      db.jobs.push(j);
      db.activeDesaIds.add(desaId);
    }
  }

  for (const app of applications) {
    const job = jobById.get(app.jobId);
    const worker = workerById.get(app.workerId) || workerById.get(app.applicantUid);
    const {kecamatanId, desaId} = resolveRegionIds(
      job?.kecamatan || worker?.kecamatan,
      job?.desa || worker?.desa,
    );
    const matched = isApplicationSkillMatched(app, job, worker);
    const accepted =
      app.status === 'Diterima' ||
      app.status === 'Selesai' ||
      app.status === 'Sudah Bekerja';

    const targets = [
      kabBucket,
      kecBuckets.get(kecamatanId),
      desaId ? desaBuckets.get(desaId) : undefined,
    ];
    for (const target of targets) {
      if (!target) continue;
      target.applications.push(app);
      if (matched) target.matchedApps += 1;
      if (accepted) target.acceptedApps += 1;
    }
  }

  for (const tok of adminTokens) {
    const {kecamatanId, desaId} = resolveRegionIds(tok.kecamatan, tok.desa);
    const targets = [
      kabBucket,
      kecBuckets.get(kecamatanId),
      desaId ? desaBuckets.get(desaId) : undefined,
    ];
    for (const target of targets) {
      if (!target) continue;
      if (tok.status === 'aktif') target.activeTokens += 1;
      if (tok.status === 'terpakai' || (tok.status === 'aktif' && tok.usedByUsername)) {
        target.usedTokens += 1;
      }
    }
  }

  const byKecamatanId: Record<string, RegionImpactMetrics> = {};
  for (const [id, b] of kecBuckets.entries()) {
    byKecamatanId[id] = finalizeBucket(b);
  }

  const byDesaId: Record<string, RegionImpactMetrics> = {};
  for (const [id, b] of desaBuckets.entries()) {
    byDesaId[id] = finalizeBucket(b);
  }

  const topKecamatans = Object.values(byKecamatanId).sort(
    (a, b) =>
      b.totalUsers - a.totalUsers ||
      b.openJobsCount - a.openJobsCount ||
      a.regionName.localeCompare(b.regionName, 'id'),
  );

  const topDesas = Object.values(byDesaId)
    .filter((d) => d.totalUsers > 0 || d.openJobsCount > 0)
    .sort(
      (a, b) =>
        b.totalUsers - a.totalUsers ||
        b.openJobsCount - a.openJobsCount ||
        a.regionName.localeCompare(b.regionName, 'id'),
    );

  const appById = new Map<string, JobApplication>();
  for (const a of applications) {
    appById.set(a.applicationId, a);
  }

  const recentEmployedWorkers: RecentEmployedTransition[] = workers
    .filter(
      (w) =>
        w.accountIntent !== 'pencari_tenaga' && w.availabilityStatus === 'SEDANG BEKERJA',
    )
    .map((w) => {
      const activeApp = w.activeApplicationId
        ? appById.get(w.activeApplicationId)
        : undefined;
      return {
        workerId: w.workerId,
        fullName: w.fullName,
        desa: w.desa,
        kecamatan: w.kecamatan,
        jobTitle:
          w.activeJobTitle ||
          activeApp?.jobTitle ||
          w.occupationCategory ||
          'Sedang Bekerja',
        occupationCategory: w.occupationCategory || 'Buruh Harian Lepas',
        updatedAtIso:
          w.lastEmploymentUpdatedIso || activeApp?.decidedAtIso || '',
      };
    })
    .sort((a, b) => (b.updatedAtIso || '').localeCompare(a.updatedAtIso || ''));

  return {
    kabupaten: finalizeBucket(kabBucket),
    byKecamatanId,
    byDesaId,
    topKecamatans,
    topDesas,
    recentEmployedWorkers,
    baselinePlacementPct: DISNAKER_BANJARMANGU_SUMMARY.placementRatePct,
  };
}

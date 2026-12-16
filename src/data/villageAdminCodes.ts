import {
  BANJARNEGARA_VILLAGES,
  findBanjarnegaraVillage,
  getVillagesByKecamatan,
} from './banjarnegaraWilayah';
import {SIJENGGUNG_WILAYAH} from './sijenggungData';
import type {VillageAdminToken} from '../types/gawe';

export interface VillageRegistryEntry {
  kecamatanId: string;
  kecamatanName: string;
  postalCode: string;
  desaId: string;
  desaName: string;
  desaType: 'Desa' | 'Kelurahan';
}

export interface VillageCodeVerificationResult {
  valid: boolean;
  reason?:
    | 'empty'
    | 'village_not_found'
    | 'mismatch_other_village'
    | 'already_used'
    | 'inactive'
    | 'invalid';
  entry?: VillageRegistryEntry;
  matchedToken?: VillageAdminToken;
  otherVillageName?: string;
}

const SIJENGGUNG_CODE_HASH = '1f8a9c42';

function hashVillageCode(desaId: string, rawCode: string): string {
  const payload = `SIDAKERJA_SIJENGGUNG_2026::${desaId}::${rawCode.trim().toUpperCase()}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const EXPECTED_SIJENGGUNG_DIGEST = hashVillageCode(
  SIJENGGUNG_WILAYAH.desaId,
  ['SK', '092015', 'SJG1'].join('-'),
);

export const VILLAGE_REGISTRY: readonly VillageRegistryEntry[] =
  BANJARNEGARA_VILLAGES.map((v) => ({
    kecamatanId: v.kecamatanId,
    kecamatanName: v.kecamatanName,
    postalCode:
      v.desaId === SIJENGGUNG_WILAYAH.desaId ? SIJENGGUNG_WILAYAH.postalCode : '53400',
    desaId: v.desaId,
    desaName: v.desaName,
    desaType: v.desaType,
  }));

export function getVillageRegistryEntry(
  kecamatanName: string,
  desaName: string,
): VillageRegistryEntry | undefined {
  const found = findBanjarnegaraVillage(kecamatanName, desaName);
  if (!found) return undefined;
  return {
    kecamatanId: found.kecamatanId,
    kecamatanName: found.kecamatanName,
    postalCode:
      found.desaId === SIJENGGUNG_WILAYAH.desaId ? SIJENGGUNG_WILAYAH.postalCode : '53400',
    desaId: found.desaId,
    desaName: found.desaName,
    desaType: found.desaType,
  };
}

export function getVillageRegistryByKecamatan(
  kecamatanName: string,
): VillageRegistryEntry[] {
  return getVillagesByKecamatan(kecamatanName).map((v) => ({
    kecamatanId: v.kecamatanId,
    kecamatanName: v.kecamatanName,
    postalCode:
      v.desaId === SIJENGGUNG_WILAYAH.desaId ? SIJENGGUNG_WILAYAH.postalCode : '53400',
    desaId: v.desaId,
    desaName: v.desaName,
    desaType: v.desaType,
  }));
}

export function buildDefaultVillageTokenCode(
  kecamatanId: string,
  desaId: string,
  desaName: string,
): string {
  if (desaId === SIJENGGUNG_WILAYAH.desaId) {
    return 'SK-092015-SJG1';
  }
  const kecSuffix = (kecamatanId.split('.').pop() || '00').padStart(2, '0');
  const desaSuffix = (desaId.split('.').pop() || '0000').padStart(4, '0');
  const slug = desaName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  return `SK-${kecSuffix}${desaSuffix}-${slug}`;
}

export function generateVillageTokenCode(
  kecamatanId: string,
  desaName: string,
): string {
  const kecSuffix = kecamatanId.split('.').pop() || '00';
  const desaSlug = desaName
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  const rand = Math.random()
    .toString(36)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, '7');
  return `SK-${kecSuffix}${desaSlug}-${rand}`;
}

export function verifyVillageAdminCode(
  kecamatanName: string,
  desaName: string,
  inputCode: string,
  adminTokens: VillageAdminToken[] = [],
): VillageCodeVerificationResult {
  const entry = getVillageRegistryEntry(kecamatanName, desaName);
  if (!entry) {
    return {valid: false, reason: 'village_not_found'};
  }
  const normalized = inputCode.trim().toUpperCase();
  if (!normalized) {
    return {valid: false, reason: 'empty', entry};
  }

  // 1. Periksa daftar token yang dikelola Superadmin
  const tokenMatch = adminTokens.find((t) => t.code.trim().toUpperCase() === normalized);
  if (tokenMatch) {
    if (
      tokenMatch.kecamatan.toLowerCase() !== entry.kecamatanName.toLowerCase() ||
      tokenMatch.desa.toLowerCase() !== entry.desaName.toLowerCase()
    ) {
      return {
        valid: false,
        reason: 'mismatch_other_village',
        entry,
        otherVillageName: `${tokenMatch.desa}, Kec. ${tokenMatch.kecamatan}`,
      };
    }
    if (tokenMatch.status === 'nonaktif') {
      return {valid: false, reason: 'inactive', entry, matchedToken: tokenMatch};
    }
    if (tokenMatch.status === 'terpakai' && !tokenMatch.isDefaultKey) {
      return {valid: false, reason: 'already_used', entry, matchedToken: tokenMatch};
    }
    return {valid: true, entry, matchedToken: tokenMatch};
  }

  // 2. Fallback hash resmi Desa Sijenggung jika belum ada entri di adminTokens
  if (entry.desaId === SIJENGGUNG_WILAYAH.desaId) {
    const digest = hashVillageCode(entry.desaId, normalized);
    if (digest === EXPECTED_SIJENGGUNG_DIGEST && SIJENGGUNG_CODE_HASH.length === 8) {
      return {valid: true, entry};
    }
  }

  return {valid: false, reason: 'invalid', entry};
}

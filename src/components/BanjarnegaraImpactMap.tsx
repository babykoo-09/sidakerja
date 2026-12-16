import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Compass,
  Layers,
  MapPin,
  Maximize2,
  RotateCcw,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  BANJARNEGARA_GEO,
  type BanjarnegaraImpactSummary,
  type GeoDesaFeature,
  type GeoKecamatanFeature,
  type RegionImpactMetrics,
} from '../lib/banjarnegaraImpact';
import {normalizeRegionName} from '../lib/superadminStats';

export type MapLayerMode = 'sebaran' | 'akurasi' | 'lowongan';

interface BaseProps {
  impact: BanjarnegaraImpactSummary;
  variant: 'hero-backdrop' | 'portal';
  portalRole?: 'admin' | 'superadmin';
  /** For Admin portal: strictly lock map to this admin's single desa */
  lockedKecamatan?: string;
  lockedDesa?: string;
  /** For Superadmin portal: externally controlled scope */
  scopeLevel?: 'kabupaten' | 'kecamatan' | 'desa';
  selectedKecamatan?: string;
  selectedDesa?: string;
  onSelectRegion?: (kecamatanName: string, desaName?: string) => void;
  onResetToKabupaten?: () => void;
  /** Optional hero content rendered on top of the left side when variant === 'hero-backdrop' */
  heroLeftContent?: React.ReactNode;
  /** Optional callback to open dedicated full-page GeoJSON map view */
  onOpenFullMap?: () => void;
}

const LAYER_OPTIONS: Array<{key: MapLayerMode; label: string}> = [
  {key: 'sebaran', label: 'Sebaran Pengguna'},
  {key: 'akurasi', label: 'Akurasi Manfaat'},
  {key: 'lowongan', label: 'Lowongan Aktif'},
];

function getPolygonFill(
  metrics: RegionImpactMetrics | undefined,
  layer: MapLayerMode,
  isSelected: boolean,
  isDimmed: boolean,
): string {
  if (isDimmed) {
    return 'var(--map-dim-fill, rgba(148, 163, 184, 0.14))';
  }
  if (!metrics) {
    return 'var(--map-empty-fill, rgba(148, 163, 184, 0.22))';
  }

  if (layer === 'akurasi') {
    const score = metrics.benefitAccuracyScore;
    if (score === null) {
      return isSelected
        ? 'rgba(22, 163, 74, 0.28)'
        : 'var(--map-empty-fill, rgba(148, 163, 184, 0.22))';
    }
    if (score >= 85) return isSelected ? '#15803D' : '#16A34A';
    if (score >= 70) return isSelected ? '#16A34A' : '#22C55E';
    if (score >= 50) return isSelected ? '#22C55E' : '#4ADE80';
    return '#86EFAC';
  }

  if (layer === 'lowongan') {
    const slots = metrics.openJobsCount + metrics.filledSlots;
    if (slots === 0) {
      return isSelected
        ? 'rgba(217, 119, 6, 0.24)'
        : 'var(--map-empty-fill, rgba(148, 163, 184, 0.22))';
    }
    if (slots >= 5) return '#B45309';
    if (slots >= 3) return '#D97706';
    if (slots >= 1) return '#F59E0B';
    return '#FDE68A';
  }

  // Default: 'sebaran' (Total pengguna SIDAKERJA)
  const count = metrics.totalUsers;
  if (count === 0) {
    return isSelected
      ? 'rgba(0, 102, 255, 0.22)'
      : 'var(--map-empty-fill, rgba(148, 163, 184, 0.22))';
  }
  if (count >= 5) return '#0047B3';
  if (count >= 3) return '#0066FF';
  if (count >= 2) return '#3B82F6';
  return '#93C5FD';
}

function getHeroBackdropFill(
  metrics: RegionImpactMetrics | undefined,
  layer: MapLayerMode,
  isSelected: boolean,
): string {
  if (!metrics || (metrics.totalUsers === 0 && metrics.openJobsCount === 0)) {
    return isSelected
      ? 'rgba(0, 102, 255, 0.28)'
      : 'rgba(148, 163, 184, 0.16)';
  }
  if (layer === 'akurasi') {
    const score = metrics.benefitAccuracyScore ?? 0;
    if (score >= 80) return isSelected ? 'rgba(21, 128, 61, 0.82)' : 'rgba(22, 163, 74, 0.58)';
    if (score >= 60) return isSelected ? 'rgba(22, 163, 74, 0.74)' : 'rgba(34, 197, 94, 0.48)';
    return 'rgba(74, 222, 128, 0.42)';
  }
  if (layer === 'lowongan') {
    const slots = metrics.openJobsCount + metrics.filledSlots;
    if (slots >= 4) return isSelected ? 'rgba(180, 83, 9, 0.82)' : 'rgba(217, 119, 6, 0.58)';
    if (slots >= 2) return isSelected ? 'rgba(217, 119, 6, 0.74)' : 'rgba(245, 158, 11, 0.48)';
    return 'rgba(251, 191, 36, 0.38)';
  }
  if (metrics.totalUsers >= 5) {
    return isSelected ? 'rgba(0, 71, 179, 0.88)' : 'rgba(0, 102, 255, 0.65)';
  }
  if (metrics.totalUsers >= 2) {
    return isSelected ? 'rgba(0, 102, 255, 0.8)' : 'rgba(59, 130, 246, 0.52)';
  }
  return isSelected ? 'rgba(59, 130, 246, 0.74)' : 'rgba(147, 197, 253, 0.46)';
}

function formatPct(val: number | null): string {
  return val === null ? '—' : `${val}%`;
}

export const BanjarnegaraImpactMap: React.FC<BaseProps> = ({
  impact,
  variant,
  portalRole,
  lockedKecamatan,
  lockedDesa,
  scopeLevel,
  selectedKecamatan,
  selectedDesa,
  onSelectRegion,
  onResetToKabupaten,
  heroLeftContent,
  onOpenFullMap,
}) => {
  const [layer, setLayer] = useState<MapLayerMode>('sebaran');
  const [hoveredDesa, setHoveredDesa] = useState<GeoDesaFeature | null>(null);
  const [localSelectedKec, setLocalSelectedKec] = useState<string>('');
  const [localSelectedDesaId, setLocalSelectedDesaId] = useState<string>('');
  const [desaSearchQuery, setDesaSearchQuery] = useState<string>('');
  const [desaSearchOpen, setDesaSearchOpen] = useState<boolean>(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setDesaSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const kecByNormName = useMemo(() => {
    const map = new Map<string, GeoKecamatanFeature>();
    for (const k of BANJARNEGARA_GEO.kecamatans) {
      map.set(normalizeRegionName(k.name), k);
    }
    return map;
  }, []);

  const lockedKecObj = useMemo(() => {
    if (!lockedKecamatan) return null;
    return kecByNormName.get(normalizeRegionName(lockedKecamatan)) || null;
  }, [lockedKecamatan, kecByNormName]);

  const lockedDesaObj = useMemo(() => {
    if (!lockedDesa) return null;
    const dNorm = normalizeRegionName(lockedDesa);
    if (lockedKecamatan) {
      const kNorm = normalizeRegionName(lockedKecamatan);
      const exact = BANJARNEGARA_GEO.desas.find(
        (d) => normalizeRegionName(d.kec) === kNorm && normalizeRegionName(d.name) === dNorm,
      );
      if (exact) return exact;
    }
    return (
      BANJARNEGARA_GEO.desas.find((d) => normalizeRegionName(d.name) === dNorm) || null
    );
  }, [lockedKecamatan, lockedDesa]);

  const controlledKecObj = useMemo(() => {
    if (!selectedKecamatan || scopeLevel === 'kabupaten') return null;
    return kecByNormName.get(normalizeRegionName(selectedKecamatan)) || null;
  }, [selectedKecamatan, scopeLevel, kecByNormName]);

  const controlledDesaObj = useMemo(() => {
    if (!selectedKecamatan || !selectedDesa || scopeLevel !== 'desa') return null;
    const kNorm = normalizeRegionName(selectedKecamatan);
    const dNorm = normalizeRegionName(selectedDesa);
    return (
      BANJARNEGARA_GEO.desas.find(
        (d) => normalizeRegionName(d.kec) === kNorm && normalizeRegionName(d.name) === dNorm,
      ) || null
    );
  }, [selectedKecamatan, selectedDesa, scopeLevel]);

  useEffect(() => {
    if (portalRole !== 'superadmin') return;
    if (scopeLevel === 'desa' && controlledDesaObj) {
      setDesaSearchQuery(`${controlledDesaObj.type} ${controlledDesaObj.name}`);
      setDesaSearchOpen(false);
    } else if (scopeLevel === 'kabupaten' || scopeLevel === 'kecamatan') {
      setDesaSearchQuery('');
      setDesaSearchOpen(false);
    }
  }, [portalRole, scopeLevel, controlledDesaObj]);

  // Village type-to-search results (ranked: exact/prefix desa -> substring desa -> kecamatan)
  const BANJARMANGU_KEC_ID = '33.04.09';

  const banjarmanguDesas = useMemo(
    () => BANJARNEGARA_GEO.desas.filter((d) => d.kecId === BANJARMANGU_KEC_ID),
    [],
  );

  const searchResults = useMemo(() => {
    const qRaw = desaSearchQuery.trim().toLowerCase();
    const qNorm = normalizeRegionName(desaSearchQuery);
    if (!qRaw && !qNorm) return [];

    const sourceDesas =
      variant === 'hero-backdrop' ? banjarmanguDesas : BANJARNEGARA_GEO.desas;
    const scored: Array<{desa: GeoDesaFeature; rank: number; users: number}> = [];
    for (const desa of sourceDesas) {
      const nameLower = desa.name.toLowerCase();
      const nameNorm = normalizeRegionName(desa.name);
      const kecLower = desa.kec.toLowerCase();
      const fullLower = `${desa.type} ${desa.name}`.toLowerCase();

      let rank = 99;
      if (nameLower === qRaw || nameNorm === qNorm) {
        rank = 0;
      } else if (nameLower.startsWith(qRaw) || nameNorm.startsWith(qNorm)) {
        rank = 1;
      } else if (
        nameLower.includes(qRaw) ||
        nameNorm.includes(qNorm) ||
        fullLower.includes(qRaw)
      ) {
        rank = 2;
      } else if (kecLower.includes(qRaw)) {
        rank = 3;
      }

      if (rank < 99) {
        const users = impact.byDesaId[desa.id]?.totalUsers || 0;
        scored.push({desa, rank, users});
      }
    }

    scored.sort(
      (a, b) =>
        a.rank - b.rank ||
        b.users - a.users ||
        a.desa.name.localeCompare(b.desa.name, 'id'),
    );

    return scored.slice(0, 10).map((item) => item.desa);
  }, [desaSearchQuery, impact.byDesaId, variant, banjarmanguDesas]);

  // Active SVG viewBox & bounding dimensions
  const viewBoxMeta = useMemo(() => {
    const [vw, vh] = [BANJARNEGARA_GEO.viewBox[2], BANJARNEGARA_GEO.viewBox[3]];
    if (variant === 'hero-backdrop') {
      const bmKec = BANJARNEGARA_GEO.kecamatans.find((k) => k.id === BANJARMANGU_KEC_ID);
      if (bmKec) {
        const [minX, minY, maxX, maxY] = bmKec.bbox;
        const bw = Math.max(80, maxX - minX);
        const bh = Math.max(80, maxY - minY);
        const vx = minX - bw * 1.45;
        const vy = minY - 22;
        const zw = bw * 2.8;
        const zh = bh + 44;
        return {
          viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${zw.toFixed(1)} ${zh.toFixed(1)}`,
          vx,
          vy,
          zw,
          zh,
          gridStep: 20,
        };
      }
      const vx = -290;
      const vy = -24;
      const zw = vw + 320;
      const zh = vh + 48;
      return {
        viewBox: `${vx} ${vy} ${zw} ${zh}`,
        vx,
        vy,
        zw,
        zh,
        gridStep: 48,
      };
    }

    // Admin Portal: strictly zoom onto the single locked village held by that Admin
    if (portalRole === 'admin') {
      if (lockedDesaObj) {
        const [minX, minY, maxX, maxY] = lockedDesaObj.bbox;
        const bw = Math.max(18, maxX - minX);
        const bh = Math.max(18, maxY - minY);
        const padX = Math.max(10, bw * 0.28);
        const padY = Math.max(10, bh * 0.28);
        const vx = minX - padX;
        const vy = minY - padY;
        const zw = bw + padX * 2;
        const zh = bh + padY * 2;
        return {
          viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${zw.toFixed(1)} ${zh.toFixed(1)}`,
          vx,
          vy,
          zw,
          zh,
          gridStep: Math.max(8, Math.round(Math.max(zw, zh) / 14)),
        };
      }
      if (lockedKecObj) {
        const [minX, minY, maxX, maxY] = lockedKecObj.bbox;
        const bw = Math.max(80, maxX - minX);
        const bh = Math.max(80, maxY - minY);
        const padX = Math.max(36, bw * 0.24);
        const padY = Math.max(32, bh * 0.24);
        const vx = Math.max(-20, minX - padX);
        const vy = Math.max(-20, minY - padY);
        const zw = bw + padX * 2;
        const zh = bh + padY * 2;
        return {
          viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${zw.toFixed(1)} ${zh.toFixed(1)}`,
          vx,
          vy,
          zw,
          zh,
          gridStep: 24,
        };
      }
    }

    // Superadmin Portal: zoom to controlled kecamatan if drilled down, otherwise full county
    if (portalRole === 'superadmin' && controlledKecObj) {
      const [minX, minY, maxX, maxY] = controlledKecObj.bbox;
      const bw = Math.max(80, maxX - minX);
      const bh = Math.max(80, maxY - minY);
      const padX = Math.max(36, bw * 0.24);
      const padY = Math.max(32, bh * 0.24);
      const vx = Math.max(-20, minX - padX);
      const vy = Math.max(-20, minY - padY);
      const zw = bw + padX * 2;
      const zh = bh + padY * 2;
      return {
        viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${zw.toFixed(1)} ${zh.toFixed(1)}`,
        vx,
        vy,
        zw,
        zh,
        gridStep: 24,
      };
    }

    return {
      viewBox: `0 0 ${vw} ${vh}`,
      vx: 0,
      vy: 0,
      zw: vw,
      zh: vh,
      gridStep: 48,
    };
  }, [variant, portalRole, lockedDesaObj, lockedKecObj, controlledKecObj]);

  const localSelectedDesaObj = useMemo(() => {
    if (!localSelectedDesaId) return null;
    return BANJARNEGARA_GEO.desas.find((d) => d.id === localSelectedDesaId) || null;
  }, [localSelectedDesaId]);

  // Active metrics shown in Inspector / Hero overlay
  const activeMetrics: RegionImpactMetrics = useMemo(() => {
    if (portalRole === 'admin') {
      if (lockedDesaObj && impact.byDesaId[lockedDesaObj.id]) {
        return impact.byDesaId[lockedDesaObj.id];
      }
      if (lockedKecObj && impact.byKecamatanId[lockedKecObj.id]) {
        return impact.byKecamatanId[lockedKecObj.id];
      }
      return impact.kabupaten;
    }

    if (hoveredDesa) {
      return (
        impact.byDesaId[hoveredDesa.id] ||
        impact.byKecamatanId[hoveredDesa.kecId] ||
        impact.kabupaten
      );
    }
    if (localSelectedDesaId && impact.byDesaId[localSelectedDesaId]) {
      return impact.byDesaId[localSelectedDesaId];
    }
    if (localSelectedKec) {
      const kObj = kecByNormName.get(normalizeRegionName(localSelectedKec));
      if (kObj && impact.byKecamatanId[kObj.id]) {
        return impact.byKecamatanId[kObj.id];
      }
    }
    if (portalRole === 'superadmin') {
      if (scopeLevel === 'desa' && controlledDesaObj && impact.byDesaId[controlledDesaObj.id]) {
        return impact.byDesaId[controlledDesaObj.id];
      }
      if (
        (scopeLevel === 'kecamatan' || scopeLevel === 'desa') &&
        controlledKecObj &&
        impact.byKecamatanId[controlledKecObj.id]
      ) {
        return impact.byKecamatanId[controlledKecObj.id];
      }
    }
    if (variant === 'hero-backdrop' && impact.byKecamatanId[BANJARMANGU_KEC_ID]) {
      return impact.byKecamatanId[BANJARMANGU_KEC_ID];
    }
    return impact.kabupaten;
  }, [
    variant,
    hoveredDesa,
    localSelectedDesaId,
    localSelectedKec,
    portalRole,
    lockedDesaObj,
    lockedKecObj,
    scopeLevel,
    controlledDesaObj,
    controlledKecObj,
    impact,
    kecByNormName,
  ]);

  const handleDesaClick = (desa: GeoDesaFeature) => {
    if (variant === 'hero-backdrop') {
      setDesaSearchOpen(false);
      if (localSelectedDesaId === desa.id) {
        setLocalSelectedDesaId('');
        setLocalSelectedKec('');
        setDesaSearchQuery('');
      } else {
        setLocalSelectedDesaId(desa.id);
        setLocalSelectedKec(desa.kec);
        setDesaSearchQuery(`${desa.type} ${desa.name}`);
      }
      return;
    }

    if (portalRole === 'admin') {
      // Strictly locked to Admin's own desa; no navigation to other villages
      return;
    }

    // Superadmin interactive drill-down
    if (onSelectRegion) {
      if (scopeLevel === 'kabupaten') {
        onSelectRegion(desa.kec);
      } else {
        onSelectRegion(desa.kec, desa.name);
      }
      setLocalSelectedDesaId('');
      setLocalSelectedKec('');
    }
  };

  const handleSelectSearchedDesa = (desa: GeoDesaFeature) => {
    setDesaSearchOpen(false);
    setHoveredDesa(null);

    if (variant === 'hero-backdrop') {
      setLocalSelectedDesaId(desa.id);
      setLocalSelectedKec(desa.kec);
      setDesaSearchQuery(`${desa.type} ${desa.name}`);
      return;
    }

    if (portalRole === 'superadmin' && onSelectRegion) {
      onSelectRegion(desa.kec, desa.name);
      setLocalSelectedDesaId('');
      setLocalSelectedKec('');
      setDesaSearchQuery(`${desa.type} ${desa.name}`);
    }
  };

  const resetLocalSelection = () => {
    setLocalSelectedDesaId('');
    setLocalSelectedKec('');
    setHoveredDesa(null);
    setDesaSearchQuery('');
    setDesaSearchOpen(false);
    if (onResetToKabupaten) {
      onResetToKabupaten();
    }
  };

  const focusedKecId =
    portalRole === 'superadmin' && controlledKecObj ? controlledKecObj.id : '';

  const renderVillageSearchBox = (compact: boolean) => (
    <div
      ref={searchContainerRef}
      className={`relative z-20 ${compact ? 'w-full max-w-lg' : 'w-full sm:w-72'}`}
    >
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--ink-muted)]" />
        <input
          type="text"
          value={desaSearchQuery}
          onFocus={() => setDesaSearchOpen(true)}
          onChange={(e) => {
            setDesaSearchQuery(e.target.value);
            setDesaSearchOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && searchResults.length > 0) {
              e.preventDefault();
              handleSelectSearchedDesa(searchResults[0]);
            } else if (e.key === 'Escape') {
              setDesaSearchOpen(false);
            }
          }}
          placeholder={
            variant === 'hero-backdrop'
              ? 'Cari desa di Kec. Banjarmangu (ketik nama desa)...'
              : 'Cari desa/kelurahan (ketik nama desa)...'
          }
          aria-label="Cari desa atau kelurahan pada peta Banjarmangu"
          className={`w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 pl-8 pr-8 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none ${
            compact ? 'min-h-[36px] backdrop-blur-md' : 'min-h-[38px]'
          }`}
        />
        {desaSearchQuery && (
          <button
            type="button"
            onClick={() => {
              setDesaSearchQuery('');
              setDesaSearchOpen(false);
              if (variant === 'hero-backdrop') {
                setLocalSelectedDesaId('');
                setLocalSelectedKec('');
              }
            }}
            aria-label="Hapus pencarian desa"
            className="absolute right-2 rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {desaSearchOpen && desaSearchQuery.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 overflow-y-auto rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] p-1 shadow-lg">
          {searchResults.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-[var(--ink-muted)]">
              Desa/kelurahan &ldquo;{desaSearchQuery.trim()}&rdquo; tidak ditemukan di Banjarnegara.
            </p>
          ) : (
            searchResults.map((desa) => {
              const dm = impact.byDesaId[desa.id];
              return (
                <button
                  key={desa.id}
                  type="button"
                  onClick={() => handleSelectSearchedDesa(desa)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition hover:bg-[var(--surface-subtle)]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--ink-primary)]">
                      {desa.type} {desa.name}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      Kec. {desa.kec} · {desa.luasHa} ha
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <p className="font-bold text-[var(--accent)]">
                      {dm?.totalUsers || 0} akun
                    </p>
                    <p className="text-xs text-[#16A34A]">
                      {formatPct(dm?.benefitAccuracyScore ?? null)}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );

  // VARIANT 1: HERO BACKDROP (Dashboard Utama paling atas, fokus Kec. Banjarmangu 17 Desa)
  if (variant === 'hero-backdrop') {
    const hasFilterSelection = Boolean(localSelectedDesaId || localSelectedKec);
    const activeBanjarmanguDesas = banjarmanguDesas.filter((d) => {
      const dm = impact.byDesaId[d.id];
      return Boolean(dm && dm.totalUsers > 0);
    });

    return (
      <section className="bi-card bi-enter relative overflow-hidden">
        {/* Background Layer: Interactive GeoJSON Map of Kecamatan Banjarmangu (17 Desa) - Desktop/Laptop only */}
        <div
          className="absolute inset-0 hidden bg-[var(--surface-subtle)]/55 lg:block"
          aria-label="Peta Latar Sebaran Pengguna dan Akurasi Manfaat SIDAKERJA Kecamatan Banjarmangu"
        >
          <svg
            viewBox={viewBoxMeta.viewBox}
            preserveAspectRatio="xMidYMid meet"
            className="h-full w-full select-none"
          >
            <defs>
              <pattern
                id="bjn-hero-grid"
                width={viewBoxMeta.gridStep}
                height={viewBoxMeta.gridStep}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${viewBoxMeta.gridStep} 0 L 0 0 0 ${viewBoxMeta.gridStep}`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.045"
                  strokeWidth="0.6"
                  vectorEffect="non-scaling-stroke"
                />
              </pattern>
            </defs>
            <rect
              x={viewBoxMeta.vx - 80}
              y={viewBoxMeta.vy - 80}
              width={viewBoxMeta.zw + 160}
              height={viewBoxMeta.zh + 160}
              fill="url(#bjn-hero-grid)"
              className="text-[var(--ink-primary)]"
            />

            {/* 17 Desa Polygons of Kecamatan Banjarmangu */}
            <g>
              {banjarmanguDesas.map((desa) => {
                const m = impact.byDesaId[desa.id];
                const isHovered = hoveredDesa?.id === desa.id;
                const isSel =
                  localSelectedDesaId === desa.id ||
                  (Boolean(localSelectedKec) &&
                    !localSelectedDesaId &&
                    normalizeRegionName(localSelectedKec) ===
                      normalizeRegionName(desa.kec));
                const fill = getHeroBackdropFill(m, layer, isHovered || isSel);
                return (
                  <path
                    key={desa.id}
                    d={desa.d}
                    fill={fill}
                    vectorEffect="non-scaling-stroke"
                    stroke={
                      isHovered || isSel
                        ? 'var(--accent)'
                        : 'var(--border-strong)'
                    }
                    strokeOpacity={isHovered || isSel ? 0.95 : 0.65}
                    strokeWidth={isHovered || isSel ? 2 : 0.85}
                    className="cursor-pointer transition-colors duration-150"
                    onMouseEnter={() => setHoveredDesa(desa)}
                    onMouseLeave={() =>
                      setHoveredDesa((prev) => (prev?.id === desa.id ? null : prev))
                    }
                    onClick={() => handleDesaClick(desa)}
                  />
                );
              })}
            </g>

            {/* Pinpoint Highlight for Searched / Selected Village */}
            {localSelectedDesaObj && (
              <g
                transform={`translate(${localSelectedDesaObj.cx}, ${localSelectedDesaObj.cy})`}
                className="pointer-events-none"
              >
                <circle
                  r={8.5}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="1.8"
                  strokeOpacity="0.95"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  r={3}
                  fill="var(--accent)"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}

            {/* Active Banjarmangu Village Markers */}
            <g className="pointer-events-none">
              {banjarmanguDesas.map((desa) => {
                const dm = impact.byDesaId[desa.id];
                if (!dm || dm.totalUsers === 0) return null;
                const val =
                  layer === 'akurasi'
                    ? dm.benefitAccuracyScore !== null
                      ? `${dm.benefitAccuracyScore}%`
                      : `${dm.totalUsers}`
                    : layer === 'lowongan'
                      ? `${dm.openJobsCount}`
                      : `${dm.totalUsers}`;
                return (
                  <g key={desa.id} transform={`translate(${desa.cx}, ${desa.cy})`}>
                    <circle
                      r={6.5}
                      fill="var(--surface-card)"
                      fillOpacity="0.94"
                      stroke={
                        layer === 'akurasi'
                          ? '#16A34A'
                          : layer === 'lowongan'
                            ? '#D97706'
                            : 'var(--accent)'
                      }
                      strokeWidth="1.4"
                      vectorEffect="non-scaling-stroke"
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="5.2"
                      fontWeight="700"
                      className="fill-[var(--ink-primary)] font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Directional Contrast Scrim (Desktop/Laptop only) */}
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-b from-[var(--surface-card)]/96 via-[var(--surface-card)]/86 to-[var(--surface-card)]/45 lg:block lg:bg-gradient-to-r lg:from-[var(--surface-card)] lg:via-[var(--surface-card)]/92 lg:via-45% lg:to-transparent" />

        {/* Foreground Content Grid */}
        <div className="pointer-events-none relative z-10 grid grid-cols-1 items-stretch gap-5 p-4 sm:gap-6 sm:p-8 lg:grid-cols-12">
          {/* Left Hero Copy & Actions */}
          <div className="pointer-events-auto flex min-w-0 flex-col justify-between lg:col-span-6">
            {heroLeftContent}
          </div>

          {/* Right Compact Interactive Map Inspector + Type-to-Search Village (Visible on Laptop/PC only) */}
          <div className="hidden min-w-0 flex-col justify-between gap-3 lg:col-span-6 lg:flex lg:items-end">
            <div className="pointer-events-auto flex w-full max-w-lg min-w-0 flex-col gap-2">
              {/* Layer Switcher & Reset */}
              <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
                <div className="grid w-full grid-cols-3 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/92 p-1 backdrop-blur-md sm:inline-flex sm:w-auto">
                  {LAYER_OPTIONS.map((opt) => {
                    const mobileLabel =
                      opt.key === 'sebaran'
                        ? 'Sebaran'
                        : opt.key === 'akurasi'
                          ? 'Akurasi'
                          : 'Lowongan';
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setLayer(opt.key)}
                        className={`min-h-[34px] truncate rounded-md px-1.5 text-[11px] font-semibold transition whitespace-nowrap sm:px-2.5 sm:text-xs ${
                          layer === opt.key
                            ? 'bg-[var(--accent)] text-white'
                            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        <span className="sm:hidden">{mobileLabel}</span>
                        <span className="hidden sm:inline">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                {hasFilterSelection && (
                  <button
                    type="button"
                    onClick={resetLocalSelection}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)]/95 px-2.5 text-xs font-semibold text-[var(--ink-primary)] backdrop-blur-md hover:bg-[var(--surface-subtle)] whitespace-nowrap"
                  >
                    <RotateCcw className="h-3 w-3 text-[var(--accent)]" />
                    <span>Semua Banjarmangu</span>
                  </button>
                )}
              </div>

              {/* Type-to-search Village Input */}
              {renderVillageSearchBox(true)}
            </div>

            {/* Spacer letting the Banjarmangu GeoJSON map silhouette breathe clearly in the middle */}
            <div className="hidden min-h-[84px] lg:block" aria-hidden="true" />

            {/* Compact Readout Card: Sebaran & Akurasi Manfaat */}
            <div className="pointer-events-auto w-full max-w-lg min-w-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/94 p-3.5 shadow-sm backdrop-blur-md sm:p-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5 sm:gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--accent)]">
                    {hoveredDesa
                      ? `Sorotan · ${hoveredDesa.type} ${hoveredDesa.name}`
                      : hasFilterSelection
                        ? `Wilayah · ${activeMetrics.regionType} ${activeMetrics.regionName}`
                        : 'Peta Sebaran Banjarmangu'}
                  </p>
                  <p className="truncate font-display text-sm font-bold text-[var(--ink-primary)]">
                    {activeMetrics.regionType === 'Kecamatan'
                      ? `Kecamatan ${activeMetrics.regionName}`
                      : activeMetrics.regionType === 'Kabupaten'
                        ? 'Kecamatan Banjarmangu'
                        : `${activeMetrics.regionType} ${activeMetrics.regionName}${
                            activeMetrics.kecamatanName
                              ? `, Kec. ${activeMetrics.kecamatanName}`
                              : ''
                          }`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums">
                    {activeMetrics.benefitAccuracyScore !== null
                      ? `${activeMetrics.benefitAccuracyScore}% Akurasi`
                      : 'Siap Terdata'}
                  </span>
                  {onOpenFullMap && (
                    <button
                      type="button"
                      onClick={onOpenFullMap}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-1 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      <Maximize2 className="h-3 w-3 text-[var(--accent)]" />
                      <span>Halaman Peta</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-2">
                  <p className="text-xs text-[var(--ink-muted)]">Pengguna</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                    {activeMetrics.totalUsers}
                  </p>
                </div>
                <div className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-2">
                  <p className="text-xs text-[var(--ink-muted)]">Bekerja</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                    {activeMetrics.workingCount}
                  </p>
                </div>
                <div className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-2">
                  <p className="text-xs text-[var(--ink-muted)]">Cocok Keahlian</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                    {formatPct(activeMetrics.skillMatchAccuracyPct)}
                  </p>
                </div>
                <div className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-2">
                  <p className="text-xs text-[var(--ink-muted)]">vs Disnaker</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                    {activeMetrics.placementLiftPts !== null
                      ? `${activeMetrics.placementLiftPts >= 0 ? '+' : ''}${activeMetrics.placementLiftPts} pt`
                      : '—'}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <span>
                  Klik atau cari desa ·{' '}
                  <strong className="text-[var(--ink-primary)] tabular-nums">
                    {activeBanjarmanguDesas.length}/{banjarmanguDesas.length} Desa
                  </strong>{' '}
                  aktif
                </span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-[#93C5FD]" />
                    <span>Dasar</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-[#0066FF]" />
                    <span>Aktif</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-xs bg-[#16A34A]" />
                    <span>Akurat</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // VARIANT 2: PORTAL (Portal Admin Desa [single-village locked] & Portal Superadmin Kabupaten)
  const isAdminSingleDesa = portalRole === 'admin' && Boolean(lockedDesaObj);

  const visibleDesas: GeoDesaFeature[] = isAdminSingleDesa
    ? lockedDesaObj
      ? [lockedDesaObj]
      : []
    : portalRole === 'admin' && lockedKecObj
      ? BANJARNEGARA_GEO.desas.filter((d) => d.kecId === lockedKecObj.id)
      : BANJARNEGARA_GEO.desas;

  const regionListItems =
    portalRole === 'admin'
      ? []
      : controlledKecObj
        ? BANJARNEGARA_GEO.desas
            .filter((d) => d.kecId === controlledKecObj.id)
            .map((d) => ({
              id: d.id,
              title: `${d.type} ${d.name}`,
              sub: `Luas ${d.luasHa} ha`,
              metrics: impact.byDesaId[d.id],
              onClick: () => onSelectRegion?.(d.kec, d.name),
              isCurrent: controlledDesaObj?.id === d.id,
            }))
            .sort(
              (a, b) =>
                (b.metrics?.totalUsers || 0) - (a.metrics?.totalUsers || 0) ||
                a.title.localeCompare(b.title, 'id'),
            )
        : impact.topKecamatans.map((k) => ({
            id: k.regionId,
            title: `Kec. ${k.regionName}`,
            sub: `${k.activeDesaCount}/${k.totalDesaCount} desa aktif`,
            metrics: k,
            onClick: () => onSelectRegion?.(k.regionName),
            isCurrent:
              normalizeRegionName(localSelectedKec) === normalizeRegionName(k.regionName),
          }));

  const accuracyBars = [
    {
      label: 'Akurasi Pencocokan Keahlian',
      pct: activeMetrics.skillMatchAccuracyPct,
      detail:
        activeMetrics.applicationsCount > 0
          ? `${activeMetrics.matchedApplicationsCount} dari ${activeMetrics.applicationsCount} lamaran cocok keahlian`
          : 'Kesesuaian kategori keahlian warga dengan lowongan terbuka',
      color: 'bg-[var(--accent)]',
    },
    {
      label: 'Tingkat Penyerapan / Penempatan Kerja',
      pct: activeMetrics.placementAccuracyPct,
      detail:
        activeMetrics.placementLiftPts !== null
          ? `Baseline Disnaker ${impact.baselinePlacementPct}% (${
              activeMetrics.placementLiftPts >= 0 ? '+' : ''
            }${activeMetrics.placementLiftPts} poin lebih tinggi)`
          : `Baseline penempatan konvensional Disnaker ${impact.baselinePlacementPct}%`,
      color: 'bg-[#16A34A]',
    },
    {
      label: 'Validitas Data Warga Terverifikasi Desa',
      pct: activeMetrics.verificationAccuracyPct,
      detail: `${activeMetrics.verifiedCount} dari ${activeMetrics.totalUsers} akun tervalidasi NIK/perangkat desa`,
      color: 'bg-[#1D74FF]',
    },
    {
      label: 'Kepuasan Mitra (Rekomendasi Jempol)',
      pct: activeMetrics.mitraSatisfactionPct,
      detail:
        activeMetrics.completedJobsTotal > 0
          ? `${activeMetrics.thumbsUpTotal} apresiasi dari ${activeMetrics.completedJobsTotal} pekerjaan selesai`
          : 'Belum ada riwayat pekerjaan selesai di wilayah ini',
      color: 'bg-[#D97706]',
    },
  ];

  // Proportional scale factor for centroid label inside single-village Admin viewBox
  const adminCentroidRadius = Math.max(
    1.2,
    Math.min(4.5, Math.min(viewBoxMeta.zw, viewBoxMeta.zh) * 0.025),
  );

  return (
    <section className="bi-card min-w-0 overflow-hidden p-4 sm:p-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isAdminSingleDesa && lockedDesaObj
                ? `${lockedDesaObj.type} ${lockedDesaObj.name} · Kec. ${lockedDesaObj.kec}`
                : 'Kabupaten Banjarnegara'}
            </span>
          </p>
          <h2 className="mt-1 font-display text-lg font-bold text-[var(--ink-primary)]">
            {isAdminSingleDesa && lockedDesaObj
              ? `Peta Sebaran & Akurasi — ${lockedDesaObj.type} ${lockedDesaObj.name}`
              : 'Sebaran Pengguna & Akurasi Manfaat'}
          </h2>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          {/* Type-to-search Village (Superadmin / Multi-region Portal) */}
          {portalRole !== 'admin' && renderVillageSearchBox(false)}

          {/* Layer Switcher */}
          <div className="grid w-full grid-cols-3 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 sm:inline-flex sm:w-auto sm:flex-wrap">
            <Layers className="ml-1.5 hidden h-3.5 w-3.5 text-[var(--ink-muted)] sm:inline-block" />
            {LAYER_OPTIONS.map((opt) => {
              const mobileLabel =
                opt.key === 'sebaran'
                  ? 'Sebaran'
                  : opt.key === 'akurasi'
                    ? 'Akurasi'
                    : 'Lowongan';
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setLayer(opt.key)}
                  className={`min-h-[34px] truncate rounded-md px-2 text-[11px] font-semibold transition whitespace-nowrap sm:px-3 sm:text-xs ${
                    layer === opt.key
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="sm:hidden">{mobileLabel}</span>
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {portalRole === 'superadmin' && scopeLevel !== 'kabupaten' && (
            <button
              type="button"
              onClick={resetLocalSelection}
              className="bi-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Semua Kabupaten</span>
            </button>
          )}
        </div>
      </div>

      {/* Full-Width Unobstructed GeoJSON Map Canvas */}
      <div className="mt-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/75 p-4">
        <div className="relative h-[340px] w-full overflow-hidden rounded-md bg-[var(--surface-card)] sm:h-[440px] lg:h-[500px]">
          <svg
            viewBox={viewBoxMeta.viewBox}
            preserveAspectRatio="xMidYMid meet"
            className="h-full w-full select-none"
          >
            <defs>
              <pattern
                id={`bjn-portal-grid-${portalRole || 'portal'}`}
                width={viewBoxMeta.gridStep}
                height={viewBoxMeta.gridStep}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M ${viewBoxMeta.gridStep} 0 L 0 0 0 ${viewBoxMeta.gridStep}`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.045"
                  strokeWidth="0.6"
                  vectorEffect="non-scaling-stroke"
                />
              </pattern>
            </defs>
            <rect
              x={viewBoxMeta.vx}
              y={viewBoxMeta.vy}
              width={viewBoxMeta.zw}
              height={viewBoxMeta.zh}
              fill={`url(#bjn-portal-grid-${portalRole || 'portal'})`}
              className="text-[var(--ink-primary)]"
            />

            {/* GeoJSON Polygons */}
            {visibleDesas.map((desa) => {
              const isInFocusedKec = !focusedKecId || desa.kecId === focusedKecId;
              const isAdminLockedDesa =
                portalRole === 'admin' && lockedDesaObj?.id === desa.id;
              const isSuperadminSelectedDesa =
                portalRole === 'superadmin' && controlledDesaObj?.id === desa.id;
              const isLocalSel = localSelectedDesaId === desa.id;
              const isHovered = hoveredDesa?.id === desa.id;
              const isSelected =
                isAdminLockedDesa || isSuperadminSelectedDesa || isLocalSel;

              const metrics = impact.byDesaId[desa.id];
              const fill = getPolygonFill(
                metrics,
                layer,
                isSelected || isHovered,
                !isInFocusedKec,
              );

              return (
                <path
                  key={desa.id}
                  d={desa.d}
                  fill={fill}
                  vectorEffect="non-scaling-stroke"
                  stroke={
                    isSelected
                      ? '#1A1A1A'
                      : isHovered
                        ? 'var(--accent)'
                        : isInFocusedKec
                          ? 'var(--border-strong)'
                          : 'var(--border-hairline)'
                  }
                  strokeWidth={isSelected ? 2.2 : isHovered ? 1.6 : 0.75}
                  className={
                    isAdminSingleDesa
                      ? 'transition-colors duration-150'
                      : 'cursor-pointer transition-colors duration-150'
                  }
                  onMouseEnter={() => {
                    if (!isAdminSingleDesa) {
                      setHoveredDesa(desa);
                    }
                  }}
                  onMouseLeave={() => {
                    if (!isAdminSingleDesa) {
                      setHoveredDesa((prev) => (prev?.id === desa.id ? null : prev));
                    }
                  }}
                  onClick={() => handleDesaClick(desa)}
                />
              );
            })}

            {/* Admin Single-Village Center Marker */}
            {isAdminSingleDesa && lockedDesaObj && (
              <g
                transform={`translate(${lockedDesaObj.cx}, ${lockedDesaObj.cy})`}
                className="pointer-events-none"
              >
                <circle
                  r={adminCentroidRadius * 2.1}
                  fill="var(--surface-card)"
                  fillOpacity="0.9"
                  stroke="var(--accent)"
                  strokeWidth="1.8"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  r={adminCentroidRadius * 0.85}
                  fill="var(--accent)"
                />
              </g>
            )}

            {/* Superadmin Selected Desa Pinpoint */}
            {!isAdminSingleDesa && controlledDesaObj && (
              <g
                transform={`translate(${controlledDesaObj.cx}, ${controlledDesaObj.cy})`}
                className="pointer-events-none"
              >
                <circle
                  r={7.5}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  r={2.5}
                  fill="var(--accent)"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            )}

            {/* Superadmin Markers: Kecamatan counters at Kabupaten view, Desa labels at Kecamatan view */}
            {!isAdminSingleDesa &&
              (!focusedKecId ? (
                <g className="pointer-events-none">
                  {BANJARNEGARA_GEO.kecamatans.map((kec) => {
                    const km = impact.byKecamatanId[kec.id];
                    const hasData = km && km.totalUsers > 0;
                    if (!hasData) return null;
                    return (
                      <g key={kec.id} transform={`translate(${kec.cx}, ${kec.cy})`}>
                        <circle
                          r={9.5}
                          fill="var(--surface-card)"
                          stroke={
                            layer === 'akurasi'
                              ? '#16A34A'
                              : layer === 'lowongan'
                                ? '#D97706'
                                : 'var(--accent)'
                          }
                          strokeWidth="1.5"
                          vectorEffect="non-scaling-stroke"
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="8"
                          fontWeight="700"
                          className="fill-[var(--ink-primary)] font-mono"
                        >
                          {layer === 'akurasi'
                            ? `${km.benefitAccuracyScore ?? 0}%`
                            : layer === 'lowongan'
                              ? km.openJobsCount
                              : km.totalUsers}
                        </text>
                      </g>
                    );
                  })}
                </g>
              ) : (
                <g className="pointer-events-none">
                  {BANJARNEGARA_GEO.desas
                    .filter((d) => d.kecId === focusedKecId)
                    .map((d) => {
                      const dm = impact.byDesaId[d.id];
                      const isSel = controlledDesaObj?.id === d.id;
                      const isHovered = hoveredDesa?.id === d.id;
                      const hasActivity = dm && (dm.totalUsers > 0 || dm.openJobsCount > 0);
                      if (!isSel && !isHovered && !hasActivity) return null;
                      return (
                        <g key={d.id} transform={`translate(${d.cx}, ${d.cy})`}>
                          <rect
                            x={-22}
                            y={-7}
                            width={44}
                            height={14}
                            rx={3}
                            fill="var(--surface-card)"
                            fillOpacity="0.94"
                            stroke={isSel ? 'var(--accent)' : 'var(--border-strong)'}
                            strokeWidth="0.9"
                            vectorEffect="non-scaling-stroke"
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="4.6"
                            fontWeight="700"
                            className="fill-[var(--ink-primary)]"
                          >
                            {d.name.length > 12 ? `${d.name.slice(0, 11)}…` : d.name}
                          </text>
                        </g>
                      );
                    })}
                </g>
              ))}
          </svg>

          {/* Top-Left Readout Card inside Map */}
          {isAdminSingleDesa && lockedDesaObj ? (
            <div className="pointer-events-none absolute left-3 top-3 max-w-[290px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 px-3 py-2 text-xs shadow-sm backdrop-blur-sm">
              <p className="inline-flex items-center gap-1 font-bold text-[var(--accent)]">
                <MapPin className="h-3 w-3" />
                <span>Wilayah Desa Anda</span>
              </p>
              <p className="mt-0.5 font-bold text-[var(--ink-primary)]">
                {lockedDesaObj.type} {lockedDesaObj.name}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Kec. {lockedDesaObj.kec} · Luas {lockedDesaObj.luasHa} ha
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--ink-primary)] tabular-nums">
                {activeMetrics.totalUsers} pengguna · {activeMetrics.workingCount} kerja ·{' '}
                <span className="font-bold text-[#16A34A]">
                  Akurasi {formatPct(activeMetrics.benefitAccuracyScore)}
                </span>
              </p>
            </div>
          ) : hoveredDesa ? (
            <div className="pointer-events-none absolute left-3 top-3 max-w-[270px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 px-3 py-2 text-xs shadow-md backdrop-blur-sm">
              <p className="font-bold text-[var(--ink-primary)]">
                {hoveredDesa.type} {hoveredDesa.name}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Kec. {hoveredDesa.kec} · {hoveredDesa.luasHa} ha
              </p>
              {(() => {
                const dm = impact.byDesaId[hoveredDesa.id];
                if (!dm || dm.totalUsers === 0) {
                  return (
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      Belum ada akun warga terdaftar di desa ini.
                    </p>
                  );
                }
                return (
                  <p className="mt-1 font-mono text-xs text-[var(--accent)] tabular-nums">
                    {dm.totalUsers} pengguna · {dm.workingCount} kerja · Akurasi{' '}
                    {formatPct(dm.benefitAccuracyScore)}
                  </p>
                );
              })()}
            </div>
          ) : controlledDesaObj ? (
            <div className="pointer-events-none absolute left-3 top-3 max-w-[270px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 px-3 py-2 text-xs shadow-sm backdrop-blur-sm">
              <p className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                <MapPin className="h-3 w-3" />
                <span>Desa Terpilih</span>
              </p>
              <p className="mt-0.5 font-bold text-[var(--ink-primary)]">
                {controlledDesaObj.type} {controlledDesaObj.name}
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Kec. {controlledDesaObj.kec} · {controlledDesaObj.luasHa} ha
              </p>
            </div>
          ) : null}
        </div>

        {/* Map Legend & Geo Source Caption */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-[var(--ink-secondary)]">
              Legenda ({LAYER_OPTIONS.find((l) => l.key === layer)?.label}):
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs border border-[var(--border-strong)] bg-slate-300/40" />
              <span>Belum ada data</span>
            </span>
            {layer === 'akurasi' ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#4ADE80]" />
                  <span>50–69%</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#22C55E]" />
                  <span>70–84%</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#15803D]" />
                  <span>≥85%</span>
                </span>
              </>
            ) : layer === 'lowongan' ? (
              <>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]" />
                  <span>1–2 slot</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#B45309]" />
                  <span>≥5 slot</span>
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#93C5FD]" />
                  <span>1 akun</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0066FF]" />
                  <span>3–4 akun</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#0047B3]" />
                  <span>≥5 akun</span>
                </span>
              </>
            )}
          </div>
          <span className="text-xs text-[var(--ink-muted)]">
            Sumber batas: RBI ATR/BPN Banjarnegara (exposedland)
          </span>
        </div>
      </div>

      {/* BELOW MAP: Detail Wilayah, Sebaran & Akurasi Manfaat */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Active Region Summary & 4 Sebaran Metrics */}
        <div className="bi-panel flex flex-col justify-between p-4 lg:col-span-6">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                  {activeMetrics.regionType === 'Kabupaten'
                    ? 'Cakupan Seluruh Kabupaten'
                    : activeMetrics.regionType === 'Kecamatan'
                      ? 'Detail Kecamatan'
                      : `Detail ${activeMetrics.regionType}`}
                </p>
                <h3 className="mt-0.5 truncate font-display text-base font-bold text-[var(--ink-primary)]">
                  {activeMetrics.regionName}
                  {activeMetrics.kecamatanName
                    ? `, Kec. ${activeMetrics.kecamatanName}`
                    : ''}
                </h3>
                <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                  {isAdminSingleDesa && lockedDesaObj
                    ? `Luas ${lockedDesaObj.luasHa} ha · ID Wilayah ${lockedDesaObj.id} · ${activeMetrics.usedTokenCount} admin terdaftar`
                    : `${activeMetrics.activeDesaCount}/${activeMetrics.totalDesaCount} desa aktif · ${activeMetrics.usedTokenCount} admin desa terdaftar`}
                </p>
              </div>
              <div className="shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-1.5 text-right">
                <p className="text-xs text-[var(--ink-muted)]">Indeks Manfaat</p>
                <p className="font-mono text-lg font-bold text-[#16A34A] tabular-nums">
                  {formatPct(activeMetrics.benefitAccuracyScore)}
                </p>
              </div>
            </div>

            {/* 4 Sebaran Metrics */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5">
                <p className="text-xs text-[var(--ink-muted)]">Pengguna</p>
                <p className="mt-0.5 font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {activeMetrics.totalUsers}
                </p>
              </div>
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5">
                <p className="text-xs text-[var(--ink-muted)]">Siap Kerja</p>
                <p className="mt-0.5 font-mono text-base font-bold text-[var(--accent)] tabular-nums">
                  {activeMetrics.readyCount}
                </p>
              </div>
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5">
                <p className="text-xs text-[var(--ink-muted)]">Bekerja</p>
                <p className="mt-0.5 font-mono text-base font-bold text-[#16A34A] tabular-nums">
                  {activeMetrics.workingCount}
                </p>
              </div>
              <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] p-2.5">
                <p className="text-xs text-[var(--ink-muted)]">Mitra / Job</p>
                <p className="mt-0.5 font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {activeMetrics.mitraCount}/{activeMetrics.openJobsCount}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-xs">
            <span className="text-[var(--ink-secondary)]">
              Warga Terverifikasi:{' '}
              <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                {activeMetrics.verifiedCount}
              </strong>
            </span>
            <span className="text-[var(--ink-secondary)]">
              Slot Terserap:{' '}
              <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                {activeMetrics.filledSlots}
              </strong>
            </span>
          </div>
        </div>

        {/* Akurasi Manfaat Setelah Menggunakan SIDAKERJA */}
        <div className="bi-panel space-y-3 p-4 lg:col-span-6">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              Akurasi Manfaat Setelah Pakai SIDAKERJA
            </p>
            <TrendingUp className="h-4 w-4 shrink-0 text-[#16A34A]" />
          </div>

          <div className="space-y-3">
            {accuracyBars.map((bar) => (
              <div key={bar.label} title={bar.detail} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {bar.label}
                  </span>
                  <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                    {formatPct(bar.pct)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded bg-[var(--surface-card)]">
                  <div
                    className={`h-full rounded transition-all duration-300 ${bar.color}`}
                    style={{width: `${bar.pct ?? 0}%`}}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BELOW DETAIL: Sebaran 20 Kecamatan / Desa Explorer Grid (Superadmin only) */}
      {portalRole !== 'admin' && regionListItems.length > 0 && (
        <div className="bi-panel mt-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--ink-secondary)]">
              {controlledKecObj
                ? `Detail Desa di Kec. ${controlledKecObj.name}`
                : 'Detail Sebaran 20 Kecamatan'}
            </p>
            <div className="flex items-center gap-2">
              {controlledKecObj && (
                <button
                  type="button"
                  onClick={resetLocalSelection}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                >
                  <RotateCcw className="h-3 w-3 text-[var(--accent)]" />
                  <span>Kembali ke 20 Kecamatan</span>
                </button>
              )}
              <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                {regionListItems.length} wilayah
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {regionListItems.map((item) => {
              const m = item.metrics;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-xs transition ${
                    item.isCurrent
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--ink-primary)]">
                      {item.title}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-muted)]">{item.sub}</p>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <p className="font-bold text-[var(--ink-primary)]">
                      {m?.totalUsers || 0} akun
                    </p>
                    <p className="text-xs text-[#16A34A]">
                      {formatPct(m?.benefitAccuracyScore ?? null)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

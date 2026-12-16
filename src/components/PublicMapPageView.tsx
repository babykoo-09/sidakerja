import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Layers,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  BANJARNEGARA_GEO,
  type BanjarnegaraImpactSummary,
  type GeoDesaFeature,
  type GeoKecamatanFeature,
  type RegionImpactMetrics,
} from '../lib/banjarnegaraImpact';
import {BANJARNEGARA_MACRO_STATS} from '../data/banjarnegaraWilayah';
import {normalizeRegionName} from '../lib/superadminStats';
import {formatRupiah} from '../lib/utils';
import type {MapLayerMode} from './BanjarnegaraImpactMap';

interface PublicMapPageViewProps {
  impact: BanjarnegaraImpactSummary;
  onBackToDashboard: () => void;
}

type FullMapLayerMode = MapLayerMode | 'serapan';
type DesaListFilterMode = 'aktif' | 'semua';
type DesaSortMode = 'pemanfaat' | 'akurasi' | 'nama';

const LAYER_OPTIONS: Array<{
  key: FullMapLayerMode;
  label: string;
  desc: string;
}> = [
  {
    key: 'sebaran',
    label: 'Sebaran Pemanfaat',
    desc: 'Jumlah warga, pekerja, dan mitra usaha per desa',
  },
  {
    key: 'serapan',
    label: 'Bekerja vs Menganggur',
    desc: 'Pemantauan real-time penurunan pengangguran & warga bekerja per desa',
  },
  {
    key: 'akurasi',
    label: 'Akurasi Manfaat',
    desc: 'Indeks ketepatan keahlian, serapan kerja, & validasi desa (%)',
  },
  {
    key: 'lowongan',
    label: 'Lowongan Aktif',
    desc: 'Ketersediaan lowongan dan slot kerja terserap per desa',
  },
];

function getMapPolygonFill(
  metrics: RegionImpactMetrics | undefined,
  layer: FullMapLayerMode,
  isSelected: boolean,
  isDimmed: boolean,
): string {
  if (isDimmed) {
    return 'var(--map-dim-fill, rgba(148, 163, 184, 0.14))';
  }
  if (!metrics) {
    return 'var(--map-empty-fill, rgba(148, 163, 184, 0.22))';
  }

  if (layer === 'serapan') {
    if (metrics.citizensCount === 0) {
      return isSelected
        ? 'rgba(22, 163, 74, 0.22)'
        : 'var(--map-empty-fill, rgba(148, 163, 184, 0.22))';
    }
    const rate = metrics.liveEmploymentRatePct ?? 0;
    if (rate >= 60) return isSelected ? '#15803D' : '#16A34A';
    if (rate >= 30) return isSelected ? '#0284C7' : '#0EA5E9';
    if (rate > 0) return isSelected ? '#D97706' : '#F59E0B';
    return isSelected ? '#B45309' : '#FBBF24';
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

function formatPct(val: number | null): string {
  return val === null ? '—' : `${val}%`;
}

export const PublicMapPageView: React.FC<PublicMapPageViewProps> = ({
  impact,
  onBackToDashboard,
}) => {
  const [layer, setLayer] = useState<FullMapLayerMode>('sebaran');
  const [selectedKecId, setSelectedKecId] = useState<string>('');
  const [selectedDesaId, setSelectedDesaId] = useState<string>('');
  const [hoveredDesa, setHoveredDesa] = useState<GeoDesaFeature | null>(null);
  const [zoomFactor, setZoomFactor] = useState<number>(1);
  const [desaSearchQuery, setDesaSearchQuery] = useState<string>('');
  const [desaSearchOpen, setDesaSearchOpen] = useState<boolean>(false);
  const [listFilterMode, setListFilterMode] = useState<DesaListFilterMode>('aktif');
  const [sortMode, setSortMode] = useState<DesaSortMode>('pemanfaat');

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const mapTopRef = useRef<HTMLDivElement | null>(null);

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

  const selectedKecObj: GeoKecamatanFeature | null = useMemo(
    () => BANJARNEGARA_GEO.kecamatans.find((k) => k.id === selectedKecId) || null,
    [selectedKecId],
  );

  const selectedDesaObj: GeoDesaFeature | null = useMemo(
    () => BANJARNEGARA_GEO.desas.find((d) => d.id === selectedDesaId) || null,
    [selectedDesaId],
  );

  // Search results across all 278 villages
  const searchResults = useMemo(() => {
    const qRaw = desaSearchQuery.trim().toLowerCase();
    const qNorm = normalizeRegionName(desaSearchQuery);
    if (!qRaw && !qNorm) return [];

    const scored: Array<{desa: GeoDesaFeature; rank: number; users: number}> = [];
    for (const desa of BANJARNEGARA_GEO.desas) {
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

    return scored.slice(0, 12).map((item) => item.desa);
  }, [desaSearchQuery, impact.byDesaId]);

  // Dynamic GeoJSON SVG viewBox supporting smooth Kecamatan zoom + manual zoom controls
  const viewBoxMeta = useMemo(() => {
    const [fullW, fullH] = [BANJARNEGARA_GEO.viewBox[2], BANJARNEGARA_GEO.viewBox[3]];

    let baseX = -16;
    let baseY = -16;
    let baseW = fullW + 32;
    let baseH = fullH + 32;
    let baseGrid = 48;

    if (selectedKecObj) {
      const [minX, minY, maxX, maxY] = selectedKecObj.bbox;
      const bw = Math.max(76, maxX - minX);
      const bh = Math.max(76, maxY - minY);
      const padX = Math.max(28, bw * 0.2);
      const padY = Math.max(24, bh * 0.2);
      baseX = Math.max(-24, minX - padX);
      baseY = Math.max(-24, minY - padY);
      baseW = bw + padX * 2;
      baseH = bh + padY * 2;
      baseGrid = 24;
    }

    // Center zoom around selected village (if zoomed in) or center of base box
    const centerX = selectedDesaObj
      ? selectedDesaObj.cx
      : baseX + baseW / 2;
    const centerY = selectedDesaObj
      ? selectedDesaObj.cy
      : baseY + baseH / 2;

    const zw = baseW / zoomFactor;
    const zh = baseH / zoomFactor;
    const vx = zoomFactor > 1 ? centerX - zw / 2 : baseX;
    const vy = zoomFactor > 1 ? centerY - zh / 2 : baseY;

    return {
      viewBox: `${vx.toFixed(1)} ${vy.toFixed(1)} ${zw.toFixed(1)} ${zh.toFixed(1)}`,
      vx,
      vy,
      zw,
      zh,
      gridStep: baseGrid,
    };
  }, [selectedKecObj, selectedDesaObj, zoomFactor]);

  // Metrics currently displayed in Inspector (Hover -> Selected Desa -> Selected Kecamatan -> Kabupaten)
  const activeMetrics: RegionImpactMetrics = useMemo(() => {
    if (hoveredDesa) {
      return (
        impact.byDesaId[hoveredDesa.id] ||
        impact.byKecamatanId[hoveredDesa.kecId] ||
        impact.kabupaten
      );
    }
    if (selectedDesaId && impact.byDesaId[selectedDesaId]) {
      return impact.byDesaId[selectedDesaId];
    }
    if (selectedKecId && impact.byKecamatanId[selectedKecId]) {
      return impact.byKecamatanId[selectedKecId];
    }
    return impact.kabupaten;
  }, [hoveredDesa, selectedDesaId, selectedKecId, impact]);

  const handleSelectDesa = (desa: GeoDesaFeature, scrollToMap = false) => {
    setDesaSearchOpen(false);
    setHoveredDesa(null);
    setSelectedKecId(desa.kecId);
    setSelectedDesaId(desa.id);
    setDesaSearchQuery(`${desa.type} ${desa.name}`);
    if (scrollToMap && mapTopRef.current) {
      mapTopRef.current.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const handleSelectKecamatan = (kecId: string) => {
    setDesaSearchOpen(false);
    setHoveredDesa(null);
    setSelectedKecId(kecId);
    setSelectedDesaId('');
    setDesaSearchQuery('');
    setZoomFactor(1);
  };

  const handleResetAll = () => {
    setSelectedKecId('');
    setSelectedDesaId('');
    setHoveredDesa(null);
    setDesaSearchQuery('');
    setDesaSearchOpen(false);
    setZoomFactor(1);
  };

  // Directory rows for easy reading across every village
  const villageDirectoryRows = useMemo(() => {
    const q = desaSearchQuery.trim().toLowerCase();
    const list = BANJARNEGARA_GEO.desas
      .filter((d) => {
        if (selectedKecId && d.kecId !== selectedKecId) return false;
        const m = impact.byDesaId[d.id];
        if (listFilterMode === 'aktif' && (!m || (m.totalUsers === 0 && m.openJobsCount === 0))) {
          return false;
        }
        if (q && !selectedDesaId) {
          return (
            d.name.toLowerCase().includes(q) ||
            d.kec.toLowerCase().includes(q) ||
            `${d.type} ${d.name}`.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .map((desa) => ({
        desa,
        metrics: impact.byDesaId[desa.id],
      }));

    list.sort((a, b) => {
      if (sortMode === 'akurasi') {
        const aScore = a.metrics?.benefitAccuracyScore ?? -1;
        const bScore = b.metrics?.benefitAccuracyScore ?? -1;
        return (
          bScore - aScore ||
          (b.metrics?.totalUsers || 0) - (a.metrics?.totalUsers || 0) ||
          a.desa.name.localeCompare(b.desa.name, 'id')
        );
      }
      if (sortMode === 'nama') {
        return a.desa.name.localeCompare(b.desa.name, 'id');
      }
      return (
        (b.metrics?.totalUsers || 0) - (a.metrics?.totalUsers || 0) ||
        (b.metrics?.benefitAccuracyScore ?? -1) - (a.metrics?.benefitAccuracyScore ?? -1) ||
        a.desa.name.localeCompare(b.desa.name, 'id')
      );
    });

    return list;
  }, [
    selectedKecId,
    selectedDesaId,
    listFilterMode,
    sortMode,
    desaSearchQuery,
    impact.byDesaId,
  ]);

  const accuracyBars = [
    {
      label: 'Kecocokan Keahlian Pelamar',
      pct: activeMetrics.skillMatchAccuracyPct,
      detail:
        activeMetrics.applicationsCount > 0
          ? `${activeMetrics.matchedApplicationsCount} dari ${activeMetrics.applicationsCount} lamaran cocok keahlian`
          : 'Kesesuaian kategori keahlian warga dengan lowongan terbuka',
      color: 'bg-[var(--accent)]',
    },
    {
      label: 'Serapan / Penempatan Kerja',
      pct: activeMetrics.placementAccuracyPct,
      detail:
        activeMetrics.placementLiftPts !== null
          ? `Baseline Disnaker ${impact.baselinePlacementPct}% (${
              activeMetrics.placementLiftPts >= 0 ? '+' : ''
            }${activeMetrics.placementLiftPts} poin lebih tinggi)`
          : `Baseline penempatan Disnaker ${impact.baselinePlacementPct}%`,
      color: 'bg-[#16A34A]',
    },
    {
      label: 'Validitas Profil Terverifikasi Desa',
      pct: activeMetrics.verificationAccuracyPct,
      detail: `${activeMetrics.verifiedCount} dari ${activeMetrics.totalUsers} akun tervalidasi perangkat desa`,
      color: 'bg-[#1D74FF]',
    },
    {
      label: 'Kepuasan Mitra (Rekomendasi)',
      pct: activeMetrics.mitraSatisfactionPct,
      detail:
        activeMetrics.completedJobsTotal > 0
          ? `${activeMetrics.thumbsUpTotal} apresiasi dari ${activeMetrics.completedJobsTotal} pekerjaan selesai`
          : 'Belum ada riwayat pekerjaan selesai di wilayah ini',
      color: 'bg-[#D97706]',
    },
  ];

  const activeLayerMeta = LAYER_OPTIONS.find((l) => l.key === layer) || LAYER_OPTIONS[0];

  return (
    <div ref={mapTopRef} className="space-y-6">
      {/* Page Header & Back Navigation */}
      <section className="bi-card bi-enter p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onBackToDashboard}
                className="bi-btn-secondary inline-flex min-h-[36px] items-center gap-1.5 px-3 text-xs whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Dashboard</span>
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-ink)]">
                <Compass className="h-3.5 w-3.5" />
                <span>Peta GeoJSON · 20 Kec. · 278 Desa/Kel.</span>
              </span>
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold text-[var(--ink-primary)] sm:text-3xl">
              Peta Sebaran Pemanfaat &amp; Akurasi Desa
            </h1>
            <p className="mt-1.5 max-w-[75ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
              Pantau penyebaran warga pencari kerja, mitra usaha, dan tingkat akurasi
              manfaat SIDAKERJA di setiap desa/kelurahan Kabupaten Banjarnegara. Pilih
              kecamatan atau ketik nama desa untuk memperbesar tampilan wilayah.
            </p>
          </div>

          {/* Kabupaten Quick Summary Pills (Live SIDAKERJA + BPS 3304) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:shrink-0">
            <div className="bi-panel px-3.5 py-2.5">
              <p className="text-xs text-[var(--ink-muted)]">Desa Aktif</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                {impact.kabupaten.activeDesaCount}
                <span className="text-xs font-normal text-[var(--ink-muted)]">
                  /{impact.kabupaten.totalDesaCount}
                </span>
              </p>
            </div>
            <div className="bi-panel px-3.5 py-2.5">
              <p className="text-xs text-[var(--ink-muted)]">Menganggur / Siap</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[#D97706] tabular-nums">
                {impact.kabupaten.readyCount}
                <span className="ml-1 text-xs font-normal text-[var(--ink-muted)]">
                  ({formatPct(impact.kabupaten.liveUnemploymentRatePct)})
                </span>
              </p>
            </div>
            <div className="bi-panel px-3.5 py-2.5">
              <p className="text-xs text-[var(--ink-muted)]">Warga Bekerja</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[#16A34A] tabular-nums">
                {impact.kabupaten.workingCount}
                <span className="ml-1 text-xs font-normal text-[#16A34A]">
                  ({formatPct(impact.kabupaten.liveEmploymentRatePct)})
                </span>
              </p>
            </div>
            <div className="bi-panel px-3.5 py-2.5">
              <p className="text-xs text-[var(--ink-muted)]">TPT BPS (3304)</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
                {BANJARNEGARA_MACRO_STATS.tptPct}%
                <span className="ml-1 text-[11px] font-normal text-[var(--ink-muted)]">
                  / 33.184
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Map Controls Row: Layer Switcher + Kecamatan Select + Search Village + Reset */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1">
              <Layers className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-[var(--ink-muted)]" />
              {LAYER_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setLayer(opt.key)}
                  className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition whitespace-nowrap ${
                    layer === opt.key
                      ? 'bg-[var(--accent)] text-white shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="hidden text-xs text-[var(--ink-muted)] md:inline">
              {activeLayerMeta.desc}
            </span>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <select
              aria-label="Filter Kecamatan pada peta"
              value={selectedKecId}
              onChange={(e) => handleSelectKecamatan(e.target.value)}
              className="bi-input min-h-[40px] px-3 text-xs font-medium sm:w-52"
            >
              <option value="">Semua 20 Kecamatan</option>
              {BANJARNEGARA_GEO.kecamatans
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name, 'id'))
                .map((k) => {
                  const km = impact.byKecamatanId[k.id];
                  return (
                    <option key={k.id} value={k.id}>
                      Kec. {k.name} ({km?.totalUsers || 0} akun)
                    </option>
                  );
                })}
            </select>

            {/* Village Search Input */}
            <div ref={searchContainerRef} className="relative z-20 sm:w-72">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  value={desaSearchQuery}
                  onFocus={() => setDesaSearchOpen(true)}
                  onChange={(e) => {
                    setDesaSearchQuery(e.target.value);
                    setDesaSearchOpen(true);
                    if (!e.target.value.trim()) {
                      setSelectedDesaId('');
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchResults.length > 0) {
                      e.preventDefault();
                      handleSelectDesa(searchResults[0]);
                    } else if (e.key === 'Escape') {
                      setDesaSearchOpen(false);
                    }
                  }}
                  placeholder="Cari nama desa / kelurahan..."
                  aria-label="Cari desa atau kelurahan"
                  className="bi-input min-h-[40px] w-full pl-8 pr-8 text-xs"
                />
                {desaSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setDesaSearchQuery('');
                      setSelectedDesaId('');
                      setDesaSearchOpen(false);
                    }}
                    aria-label="Hapus pencarian desa"
                    className="absolute right-2 rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {desaSearchOpen && desaSearchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] p-1 shadow-xl">
                  {searchResults.length === 0 ? (
                    <p className="px-3 py-2.5 text-xs text-[var(--ink-muted)]">
                      Desa/kelurahan &ldquo;{desaSearchQuery.trim()}&rdquo; tidak ditemukan.
                    </p>
                  ) : (
                    searchResults.map((desa) => {
                      const dm = impact.byDesaId[desa.id];
                      return (
                        <button
                          key={desa.id}
                          type="button"
                          onClick={() => handleSelectDesa(desa)}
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
                              {dm?.totalUsers || 0} pemanfaat
                            </p>
                            <p className="text-xs text-[#16A34A]">
                              Akurasi {formatPct(dm?.benefitAccuracyScore ?? null)}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {(selectedKecId || selectedDesaId || zoomFactor > 1) && (
              <button
                type="button"
                onClick={handleResetAll}
                className="bi-btn-secondary inline-flex min-h-[40px] items-center justify-center gap-1.5 px-3 text-xs whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Reset Peta</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Full-Width Horizontal GeoJSON Map Canvas */}
      <section className="bi-card flex flex-col justify-between p-4 sm:p-5">
        <div className="relative h-[440px] w-full overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/75 sm:h-[560px] lg:h-[640px]">
            <svg
              viewBox={viewBoxMeta.viewBox}
              preserveAspectRatio="xMidYMid meet"
              className="h-full w-full select-none"
              aria-label="Peta GeoJSON interaktif sebaran dan akurasi per desa Kabupaten Banjarnegara"
            >
              <defs>
                <pattern
                  id="bjn-fullpage-grid"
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
                x={viewBoxMeta.vx - 100}
                y={viewBoxMeta.vy - 100}
                width={viewBoxMeta.zw + 200}
                height={viewBoxMeta.zh + 200}
                fill="url(#bjn-fullpage-grid)"
                className="text-[var(--ink-primary)]"
              />

              {/* All 278 Village Polygons */}
              <g>
                {BANJARNEGARA_GEO.desas.map((desa) => {
                  const isInFocusedKec = !selectedKecId || desa.kecId === selectedKecId;
                  const isSel = selectedDesaId === desa.id;
                  const isHovered = hoveredDesa?.id === desa.id;
                  const metrics = impact.byDesaId[desa.id];
                  const fill = getMapPolygonFill(
                    metrics,
                    layer,
                    isSel || isHovered,
                    !isInFocusedKec,
                  );

                  return (
                    <path
                      key={desa.id}
                      d={desa.d}
                      fill={fill}
                      vectorEffect="non-scaling-stroke"
                      stroke={
                        isSel
                          ? '#1A1A1A'
                          : isHovered
                            ? 'var(--accent)'
                            : isInFocusedKec
                              ? 'var(--border-strong)'
                              : 'var(--border-hairline)'
                      }
                      strokeWidth={isSel ? 2.4 : isHovered ? 1.8 : isInFocusedKec ? 0.85 : 0.45}
                      className="cursor-pointer transition-colors duration-150"
                      onMouseEnter={() => setHoveredDesa(desa)}
                      onMouseLeave={() =>
                        setHoveredDesa((prev) => (prev?.id === desa.id ? null : prev))
                      }
                      onClick={() => {
                        if (!selectedKecId) {
                          setSelectedKecId(desa.kecId);
                          setSelectedDesaId(desa.id);
                          setDesaSearchQuery(`${desa.type} ${desa.name}`);
                        } else if (selectedDesaId === desa.id) {
                          setSelectedDesaId('');
                          setDesaSearchQuery('');
                        } else {
                          handleSelectDesa(desa);
                        }
                      }}
                    />
                  );
                })}
              </g>

              {/* Selected Village Pinpoint */}
              {selectedDesaObj && (
                <g
                  transform={`translate(${selectedDesaObj.cx}, ${selectedDesaObj.cy})`}
                  className="pointer-events-none"
                >
                  <circle
                    r={selectedKecObj ? 7.5 : 13}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.2"
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle
                    r={selectedKecObj ? 2.6 : 4.2}
                    fill="var(--accent)"
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              )}

              {/* Map Overlay Markers: Kecamatan counters on County view, Village name tags when Kecamatan is focused */}
              {!selectedKecObj ? (
                <g className="pointer-events-none">
                  {BANJARNEGARA_GEO.kecamatans.map((kec) => {
                    const km = impact.byKecamatanId[kec.id];
                    if (!km || km.totalUsers === 0) return null;
                    const labelText =
                      layer === 'serapan'
                        ? `${km.liveEmploymentRatePct ?? 0}%`
                        : layer === 'akurasi'
                          ? `${km.benefitAccuracyScore ?? 0}%`
                          : layer === 'lowongan'
                            ? `${km.openJobsCount}`
                            : `${km.totalUsers}`;
                    return (
                      <g key={kec.id} transform={`translate(${kec.cx}, ${kec.cy})`}>
                        <circle
                          r={11}
                          fill="var(--surface-card)"
                          fillOpacity="0.95"
                          stroke={
                            layer === 'serapan' || layer === 'akurasi'
                              ? '#16A34A'
                              : layer === 'lowongan'
                                ? '#D97706'
                                : 'var(--accent)'
                          }
                          strokeWidth="1.6"
                          vectorEffect="non-scaling-stroke"
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="8.5"
                          fontWeight="700"
                          className="fill-[var(--ink-primary)] font-mono"
                        >
                          {labelText}
                        </text>
                      </g>
                    );
                  })}
                </g>
              ) : (
                <g className="pointer-events-none">
                  {BANJARNEGARA_GEO.desas
                    .filter((d) => d.kecId === selectedKecObj.id)
                    .map((d) => {
                      const dm = impact.byDesaId[d.id];
                      const isSel = selectedDesaId === d.id;
                      const isHovered = hoveredDesa?.id === d.id;
                      const hasData = dm && (dm.totalUsers > 0 || dm.openJobsCount > 0);
                      if (!isSel && !isHovered && !hasData && zoomFactor < 1.35) return null;
                      const shortName =
                        d.name.length > 13 ? `${d.name.slice(0, 12)}…` : d.name;
                      const metricTag =
                        dm && dm.totalUsers > 0
                          ? layer === 'serapan'
                            ? `${dm.workingCount}/${dm.citizensCount} kerja`
                            : layer === 'akurasi'
                              ? `${formatPct(dm.benefitAccuracyScore)}`
                              : layer === 'lowongan'
                                ? `${dm.openJobsCount} job`
                                : `${dm.totalUsers}`
                          : '';
                      const label = metricTag ? `${shortName} (${metricTag})` : shortName;
                      const boxWidth = Math.max(44, label.length * 3.1 + 10);
                      return (
                        <g key={d.id} transform={`translate(${d.cx}, ${d.cy})`}>
                          <rect
                            x={-boxWidth / 2}
                            y={-7.5}
                            width={boxWidth}
                            height={15}
                            rx={3.5}
                            fill="var(--surface-card)"
                            fillOpacity="0.95"
                            stroke={isSel ? 'var(--accent)' : 'var(--border-strong)'}
                            strokeWidth={isSel ? '1.3' : '0.8'}
                            vectorEffect="non-scaling-stroke"
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="4.6"
                            fontWeight="700"
                            className="fill-[var(--ink-primary)]"
                          >
                            {label}
                          </text>
                        </g>
                      );
                    })}
                </g>
              )}
            </svg>

            {/* Floating Hover / Selected Village Info Chip (Top-Left) */}
            {(hoveredDesa || selectedDesaObj || selectedKecObj) && (
              <div className="pointer-events-none absolute left-3.5 top-3.5 max-w-[300px] rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-card)]/95 px-3.5 py-2.5 text-xs shadow-md backdrop-blur-md">
                {hoveredDesa ? (
                  <>
                    <p className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>
                        {hoveredDesa.type} {hoveredDesa.name}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Kec. {hoveredDesa.kec} · Luas {hoveredDesa.luasHa} ha
                    </p>
                    {(() => {
                      const dm = impact.byDesaId[hoveredDesa.id];
                      if (!dm || dm.totalUsers === 0) {
                        return (
                          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                            Belum ada akun pemanfaat tercatat di desa ini.
                          </p>
                        );
                      }
                      return (
                        <p className="mt-1 font-mono text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
                          {dm.totalUsers} pemanfaat · {dm.workingCount} bekerja ·{' '}
                          <span className="text-[#16A34A]">
                            Akurasi {formatPct(dm.benefitAccuracyScore)}
                          </span>
                        </p>
                      );
                    })()}
                  </>
                ) : selectedDesaObj ? (
                  <>
                    <p className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>
                        {selectedDesaObj.type} {selectedDesaObj.name}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Kec. {selectedDesaObj.kec} · Luas {selectedDesaObj.luasHa} ha
                    </p>
                  </>
                ) : selectedKecObj ? (
                  <>
                    <p className="inline-flex items-center gap-1 font-semibold text-[var(--accent)]">
                      <Compass className="h-3.5 w-3.5" />
                      <span>Kecamatan {selectedKecObj.name}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Klik desa pada peta untuk melihat detail per desa
                    </p>
                  </>
                ) : null}
              </div>
            )}

            {/* Map Zoom Controls (Top-Right inside Canvas) */}
            <div className="absolute right-3.5 top-3.5 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setZoomFactor((z) => Math.min(2.6, Number((z + 0.4).toFixed(1))))}
                aria-label="Perbesar peta"
                title="Perbesar peta"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)]/95 text-[var(--ink-primary)] shadow-sm backdrop-blur-md transition hover:bg-[var(--surface-subtle)]"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomFactor((z) => Math.max(1, Number((z - 0.4).toFixed(1))))}
                disabled={zoomFactor <= 1}
                aria-label="Perkecil peta"
                title="Perkecil peta"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)]/95 text-[var(--ink-primary)] shadow-sm backdrop-blur-md transition hover:bg-[var(--surface-subtle)] disabled:opacity-45"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Spacious Legend & Source Caption */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-[var(--ink-secondary)]">
                Legenda ({activeLayerMeta.label}):
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-xs border border-[var(--border-strong)] bg-slate-300/40" />
                <span>Belum ada data</span>
              </span>
              {layer === 'serapan' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#F59E0B]" />
                    <span>&lt;30% bekerja</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#0EA5E9]" />
                    <span>30–59% bekerja</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#16A34A]" />
                    <span>≥60% bekerja (Pengangguran turun)</span>
                  </span>
                </>
              ) : layer === 'akurasi' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#4ADE80]" />
                    <span>50–69%</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#22C55E]" />
                    <span>70–84%</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#15803D]" />
                    <span>≥85% (Sangat Akurat)</span>
                  </span>
                </>
              ) : layer === 'lowongan' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#F59E0B]" />
                    <span>1–2 slot</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#D97706]" />
                    <span>3–4 slot</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#B45309]" />
                    <span>≥5 slot</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#93C5FD]" />
                    <span>1 pemanfaat</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#0066FF]" />
                    <span>3–4 pemanfaat</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-xs bg-[#0047B3]" />
                    <span>≥5 pemanfaat</span>
                  </span>
                </>
              )}
            </div>
            <span className="text-xs text-[var(--ink-muted)]">
              Sumber: RBI ATR/BPN Banjarnegara · BPS Kab. Banjarnegara (3304) &amp; OpenData
            </span>
          </div>
      </section>

      {/* Full-Width Coverage & Accuracy Inspector Panel Below Map */}
      <section className="bi-card space-y-6 p-5 sm:p-6">
        {/* Active Region Header + Accuracy Badge + Wage Flow */}
        <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-5 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              {activeMetrics.regionType === 'Kabupaten'
                ? 'Cakupan Seluruh Kabupaten'
                : activeMetrics.regionType === 'Kecamatan'
                  ? 'Detail Wilayah Kecamatan'
                  : `Detail ${activeMetrics.regionType}`}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[var(--ink-primary)]">
              {activeMetrics.regionName}
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {activeMetrics.kecamatanName
                ? `Kecamatan ${activeMetrics.kecamatanName} · `
                : ''}
              {activeMetrics.activeDesaCount}/{activeMetrics.totalDesaCount} desa aktif ·{' '}
              {activeMetrics.usedTokenCount} admin desa
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-3">
            <div className="shrink-0 rounded-lg border border-[#16A34A]/25 bg-[#16A34A]/10 px-4 py-2.5 text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#15803D] dark:text-[#4ADE80]">
                Akurasi Manfaat
              </p>
              <p className="font-mono text-2xl font-bold text-[#16A34A] tabular-nums">
                {formatPct(activeMetrics.benefitAccuracyScore)}
              </p>
            </div>
          </div>
        </div>

        {/* Horizontal 2-Column Details Below Map: Beneficiaries + Accuracy Indicators */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Pemanfaat Breakdown Grid */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Pemantauan Bekerja vs Menganggur (Real-Time)</span>
              </p>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="bi-panel p-3.5">
                  <p className="text-xs text-[var(--ink-muted)]">Menganggur / Siap Kerja</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#D97706] tabular-nums">
                    {activeMetrics.readyCount}{' '}
                    <span className="text-xs font-normal text-[var(--ink-muted)]">
                      ({formatPct(activeMetrics.liveUnemploymentRatePct)})
                    </span>
                  </p>
                </div>
                <div className="bi-panel p-3.5">
                  <p className="text-xs text-[var(--ink-muted)]">Sudah Bekerja</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[#16A34A] tabular-nums">
                    {activeMetrics.workingCount}{' '}
                    <span className="text-xs font-normal text-[#16A34A]">
                      ({formatPct(activeMetrics.liveEmploymentRatePct)})
                    </span>
                  </p>
                </div>
                <div className="bi-panel p-3.5">
                  <p className="text-xs text-[var(--ink-muted)]">Total Pemanfaat</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {activeMetrics.totalUsers}
                  </p>
                </div>
                <div className="bi-panel p-3.5">
                  <p className="text-xs text-[var(--ink-muted)]">Mitra / Lowongan</p>
                  <p className="mt-1 font-mono text-xl font-bold text-[var(--ink-primary)] tabular-nums">
                    {activeMetrics.mitraCount}{' '}
                    <span className="text-xs font-normal text-[var(--ink-muted)]">
                      / {activeMetrics.openJobsCount} job
                    </span>
                  </p>
                </div>
              </div>

              {/* BPS 3304 Baseline & Live Unemployment Reduction Box */}
              {activeMetrics.bpsPopulation !== null && (
                <div className="mt-3 rounded-lg border border-[var(--accent)]/25 bg-[var(--accent-soft)]/50 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[var(--ink-primary)]">
                      Data BPS Wilayah (3304)
                    </span>
                    <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                      Penduduk {activeMetrics.bpsPopulation.toLocaleString('id-ID')} jiwa
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 text-[var(--ink-secondary)]">
                    <span>
                      Angkatan Kerja:{' '}
                      <strong className="font-mono text-[var(--ink-primary)] tabular-nums">
                        {activeMetrics.bpsLaborForce?.toLocaleString('id-ID') ?? '—'}
                      </strong>
                    </span>
                    <span>
                      Pengangguran Terbuka:{' '}
                      <strong className="font-mono text-[#D97706] tabular-nums">
                        {activeMetrics.bpsUnemployedBaseline?.toLocaleString('id-ID') ?? '—'}
                      </strong>
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                    Proyeksi TPT real-time setelah serapan SIDAKERJA ({activeMetrics.workingCount} bekerja):{' '}
                    <strong className="font-mono text-[#16A34A] tabular-nums">
                      {activeMetrics.adjustedRegionalTptPct ?? BANJARNEGARA_MACRO_STATS.tptPct}%
                    </strong>{' '}
                    (acuan BPS {BANJARNEGARA_MACRO_STATS.tptPct}% · UMK 2026{' '}
                    {formatRupiah(BANJARNEGARA_MACRO_STATS.umk2026)})
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
              <span>Warga Terverifikasi: <strong className="font-mono text-[var(--ink-primary)]">{activeMetrics.verifiedCount}</strong></span>
              <span>Slot Terserap: <strong className="font-mono text-[var(--ink-primary)]">{activeMetrics.filledSlots}</strong></span>
            </div>
          </div>

          {/* Akurasi Manfaat Breakdown Bars (2x2 Horizontal Grid) */}
          <div className="space-y-4 lg:border-l lg:border-[var(--border-hairline)] lg:pl-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                <TrendingUp className="h-3.5 w-3.5 text-[#16A34A]" />
                <span>Indikator Akurasi Manfaat</span>
              </p>
              {activeMetrics.placementLiftPts !== null && (
                <span className="font-mono text-xs font-bold text-[#16A34A] tabular-nums">
                  {activeMetrics.placementLiftPts >= 0 ? '+' : ''}
                  {activeMetrics.placementLiftPts} pt vs Disnaker
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {accuracyBars.map((bar) => (
                <div key={bar.label} className="bi-panel space-y-1.5 p-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {bar.label}
                    </span>
                    <span className="font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                      {formatPct(bar.pct)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${bar.color}`}
                      style={{width: `${bar.pct ?? 0}%`}}
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-[var(--ink-muted)]">
                    {bar.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Spacious Per-Village Table / Explorer */}
      <section className="bi-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              {selectedKecObj
                ? `Data Pemanfaat & Akurasi Desa di Kec. ${selectedKecObj.name}`
                : 'Daftar Sebaran, Pemanfaat & Akurasi Per Desa'}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Klik baris desa mana saja untuk menyorot batas wilayah GeoJSON-nya di peta atas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => setListFilterMode('aktif')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition whitespace-nowrap ${
                  listFilterMode === 'aktif'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Desa Aktif ({impact.topDesas.length})
              </button>
              <button
                type="button"
                onClick={() => setListFilterMode('semua')}
                className={`min-h-[34px] rounded-md px-3 text-xs font-semibold transition whitespace-nowrap ${
                  listFilterMode === 'semua'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Semua Wilayah ({BANJARNEGARA_GEO.totalDesa})
              </button>
            </div>

            <select
              aria-label="Urutkan daftar desa"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as DesaSortMode)}
              className="bi-input min-h-[38px] px-3 text-xs font-medium"
            >
              <option value="pemanfaat">Urut: Pemanfaat Terbanyak</option>
              <option value="akurasi">Urut: Akurasi Tertinggi</option>
              <option value="nama">Urut: Nama Desa (A–Z)</option>
            </select>
          </div>
        </div>

        {villageDirectoryRows.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--ink-secondary)]">
            Belum ada desa yang sesuai filter saat ini. Coba pilih tab{' '}
            <button
              type="button"
              onClick={() => setListFilterMode('semua')}
              className="font-semibold text-[var(--accent)] underline underline-offset-2"
            >
              Semua Wilayah ({BANJARNEGARA_GEO.totalDesa})
            </button>{' '}
            atau reset pencarian.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="py-3 pr-4">Desa / Kelurahan &amp; Kecamatan</th>
                  <th className="py-3 px-3 text-right">Total Pemanfaat</th>
                  <th className="py-3 px-3 text-right">Siap Kerja</th>
                  <th className="py-3 px-3 text-right">Bekerja</th>
                  <th className="py-3 px-3 text-right">Mitra / Lowongan</th>
                  <th className="py-3 px-3 text-right">Cocok Keahlian</th>
                  <th className="py-3 px-3 text-right">Akurasi Manfaat</th>
                  <th className="py-3 pl-3 text-right">Peta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {villageDirectoryRows.map(({desa, metrics}) => {
                  const isSel = selectedDesaId === desa.id;
                  const acc = metrics?.benefitAccuracyScore ?? null;
                  return (
                    <tr
                      key={desa.id}
                      onClick={() => handleSelectDesa(desa, true)}
                      className={`cursor-pointer transition ${
                        isSel
                          ? 'bg-[var(--accent-soft)]'
                          : 'hover:bg-[var(--surface-subtle)]/75'
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              acc !== null && acc >= 80
                                ? 'bg-[#16A34A]'
                                : (metrics?.totalUsers || 0) > 0
                                  ? 'bg-[var(--accent)]'
                                  : 'bg-[var(--border-strong)]'
                            }`}
                          />
                          <div>
                            <p className="font-semibold text-[var(--ink-primary)]">
                              {desa.type} {desa.name}
                            </p>
                            <p className="text-xs text-[var(--ink-muted)]">
                              Kec. {desa.kec} · {desa.luasHa} ha
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[var(--ink-primary)] tabular-nums">
                        {metrics?.totalUsers || 0}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[var(--accent)] tabular-nums">
                        {metrics?.readyCount || 0}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#16A34A] tabular-nums">
                        {metrics?.workingCount || 0}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                        {metrics?.mitraCount || 0} / {metrics?.openJobsCount || 0}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[var(--ink-secondary)] tabular-nums">
                        {formatPct(metrics?.skillMatchAccuracyPct ?? null)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {acc !== null ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#16A34A]/12 px-2 py-0.5 font-mono font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>{acc}%</span>
                          </span>
                        ) : (
                          <span className="font-mono text-[var(--ink-muted)]">—</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectDesa(desa, true);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          <MapPin className="h-3 w-3" />
                          <span>Fokus</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

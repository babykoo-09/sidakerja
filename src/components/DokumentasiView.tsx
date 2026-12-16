import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  KeyRound,
  LogIn,
  Map as MapIcon,
  MessageCircle,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  DEMO_ACCOUNT_QUICK_GUIDE,
  GUIDE_CHAPTERS,
  GUIDE_FAQS,
  GUIDE_ROLE_FILTERS,
  PANDUAN_PDF_URL,
  ROLE_MATRIX,
  type GuideChapter,
  type GuideRoleFilter,
} from '../data/bukuPanduanData';
import {DEFAULT_SUPERADMIN_WHATSAPP} from '../types/gawe';
import {buildWaLink, normalizeWhatsapp} from '../lib/utils';

interface Props {
  onBackToDashboard: () => void;
  onNavigateSection?: (section: 'dashboard' | 'peta' | 'masuk' | 'daftar') => void;
  onOpenAdminPortal?: (tab: 'admin_masuk' | 'daftar_admin' | 'superadmin') => void;
  superadminWhatsapp?: string;
}

type ReaderMode = 'interaktif' | 'pdf';

export const DokumentasiView: React.FC<Props> = ({
  onBackToDashboard,
  onNavigateSection,
  onOpenAdminPortal,
  superadminWhatsapp = DEFAULT_SUPERADMIN_WHATSAPP,
}) => {
  const [readerMode, setReaderMode] = useState<ReaderMode>('interaktif');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<GuideRoleFilter>('semua');
  const [activeChapterId, setActiveChapterId] = useState<string>('matriks-peran');
  const [openFaqCodes, setOpenFaqCodes] = useState<Record<string, boolean>>({
    'FAQ 01': true,
    'FAQ 02': true,
    'FAQ 03': true,
    'FAQ 04': true,
  });

  const cleanWa = useMemo(
    () => normalizeWhatsapp(superadminWhatsapp || DEFAULT_SUPERADMIN_WHATSAPP),
    [superadminWhatsapp],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredRoleMatrix = useMemo(() => {
    return ROLE_MATRIX.filter((item) => {
      const matchRole = roleFilter === 'semua' || item.id === roleFilter;
      if (!matchRole) return false;
      if (!normalizedQuery) return true;
      return (
        item.role.toLowerCase().includes(normalizedQuery) ||
        item.target.toLowerCase().includes(normalizedQuery) ||
        item.accessPath.toLowerCase().includes(normalizedQuery) ||
        item.mainFunctions.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [roleFilter, normalizedQuery]);

  const filteredChapters = useMemo<GuideChapter[]>(() => {
    return GUIDE_CHAPTERS.map((chapter) => {
      const matchRole =
        roleFilter === 'semua' || chapter.roleKeys.includes(roleFilter);
      if (!matchRole) return null;

      if (!normalizedQuery) return chapter;

      const chapterHeaderMatch =
        chapter.title.toLowerCase().includes(normalizedQuery) ||
        chapter.intro.toLowerCase().includes(normalizedQuery) ||
        chapter.audienceLabel.toLowerCase().includes(normalizedQuery);

      if (chapterHeaderMatch) return chapter;

      const matchingSections = chapter.sections.filter((sec) => {
        const secMatch =
          sec.title.toLowerCase().includes(normalizedQuery) ||
          sec.summary.toLowerCase().includes(normalizedQuery) ||
          (sec.callout &&
            (sec.callout.title.toLowerCase().includes(normalizedQuery) ||
              sec.callout.body.toLowerCase().includes(normalizedQuery))) ||
          sec.steps.some(
            (st) =>
              st.title.toLowerCase().includes(normalizedQuery) ||
              st.description.toLowerCase().includes(normalizedQuery),
          ) ||
          (sec.table &&
            sec.table.rows.some(
              (r) =>
                r.field.toLowerCase().includes(normalizedQuery) ||
                r.instruction.toLowerCase().includes(normalizedQuery) ||
                r.example.toLowerCase().includes(normalizedQuery),
            )) ||
          (sec.figures &&
            sec.figures.some(
              (f) =>
                f.title.toLowerCase().includes(normalizedQuery) ||
                f.caption.toLowerCase().includes(normalizedQuery) ||
                f.annotations.some(
                  (a) =>
                    a.label.toLowerCase().includes(normalizedQuery) ||
                    a.detail.toLowerCase().includes(normalizedQuery),
                ),
            ));
        return secMatch;
      });

      if (matchingSections.length === 0 && chapter.id !== 'bab-07') {
        return null;
      }

      if (chapter.id === 'bab-07') {
        const hasFaqMatch = GUIDE_FAQS.some(
          (f) =>
            f.question.toLowerCase().includes(normalizedQuery) ||
            f.answer.toLowerCase().includes(normalizedQuery),
        );
        return hasFaqMatch ? chapter : null;
      }

      return {
        ...chapter,
        sections: matchingSections,
      };
    }).filter((c): c is GuideChapter => c !== null);
  }, [roleFilter, normalizedQuery]);

  const filteredFaqs = useMemo(() => {
    return GUIDE_FAQS.filter((faq) => {
      const matchRole =
        roleFilter === 'semua' || faq.relatedRoles.includes(roleFilter);
      if (!matchRole) return false;
      if (!normalizedQuery) return true;
      return (
        faq.question.toLowerCase().includes(normalizedQuery) ||
        faq.answer.toLowerCase().includes(normalizedQuery) ||
        faq.code.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [roleFilter, normalizedQuery]);

  const scrollToSection = (id: string) => {
    setActiveChapterId(id);
    if (readerMode !== 'interaktif') {
      setReaderMode('interaktif');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 60);
      return;
    }
    document.getElementById(id)?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const toggleFaq = (code: string) => {
    setOpenFaqCodes((prev) => ({...prev, [code]: !prev[code]}));
  };

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      {/* Top Documentation Header */}
      <section className="bi-card bi-enter min-w-0 p-4 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Halaman Utama</span>
          </button>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="grid w-full grid-cols-2 items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1 sm:flex sm:w-auto">
              <button
                type="button"
                onClick={() => setReaderMode('interaktif')}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 truncate rounded-md px-2.5 text-xs font-semibold transition whitespace-nowrap sm:px-3 ${
                  readerMode === 'interaktif'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span>Panduan Web</span>
              </button>
              <button
                type="button"
                onClick={() => setReaderMode('pdf')}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 truncate rounded-md px-2.5 text-xs font-semibold transition whitespace-nowrap sm:px-3 ${
                  readerMode === 'pdf'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span className="sm:hidden">PDF (33 Hal.)</span>
                <span className="hidden sm:inline">Dokumen PDF (33 Hal.)</span>
              </button>
            </div>

            <a
              href={PANDUAN_PDF_URL}
              download="Buku-Panduan-Lengkap-SIDAKERJA.pdf"
              className="bi-btn-primary inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 px-3.5 text-xs whitespace-nowrap sm:w-auto"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh PDF</span>
            </a>
          </div>
        </div>

        <div className="mt-5 border-t border-[var(--border-hairline)] pt-5">
          <p className="text-xs font-semibold text-[var(--accent)]">
            E-Book Panduan Operasional Lengkap · Kabupaten Banjarnegara
          </p>
          <h1 className="mt-1.5 font-display text-[clamp(1.75rem,3.2vw,2.45rem)] font-bold leading-tight text-[var(--ink-primary)]">
            Manual Pengguna &amp; Cara Kerja SIDAKERJA
          </h1>
          <p className="mt-2.5 max-w-[70ch] text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
            Panduan langkah demi langkah untuk memahami cara kerja portal, mendaftar akun,
            mencari pekerjaan, merekrut tenaga kerja lokal, memverifikasi data warga, dan
            mengelola token desa pada Sistem Informasi &amp; Data Ketenagakerjaan Desa.
          </p>
          <p className="mt-3 text-xs text-[var(--ink-muted)] tabular-nums">
            Cakupan: 20 Kecamatan · 278 Desa/Kelurahan · 5 Peran Pengguna · 7 Bab Panduan · 23 Keterangan Layar
          </p>
        </div>

        {/* Search & Role Filter */}
        {readerMode === 'interaktif' && (
          <div className="mt-5 space-y-3 border-t border-[var(--border-hairline)] pt-5">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari panduan, misal: cara melamar, token desa, warga senior, pasang lowongan..."
                  className="bi-input w-full min-h-[44px] pl-10 pr-4 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                {GUIDE_ROLE_FILTERS.map((rf) => {
                  const active = roleFilter === rf.key;
                  return (
                    <button
                      key={rf.key}
                      type="button"
                      onClick={() => setRoleFilter(rf.key)}
                      className={`min-h-[36px] rounded-md px-3 text-xs font-semibold transition whitespace-nowrap ${
                        active
                          ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {rf.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Navigation Pills for Mobile / Tablet */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
              <button
                type="button"
                onClick={() => scrollToSection('matriks-peran')}
                className="bi-btn-secondary min-h-[36px] shrink-0 px-3 text-xs whitespace-nowrap"
              >
                Matriks Peran
              </button>
              {filteredChapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => scrollToSection(ch.id)}
                  className="bi-btn-secondary min-h-[36px] shrink-0 px-3 text-xs whitespace-nowrap"
                >
                  Bab {ch.number}
                </button>
              ))}
              <button
                type="button"
                onClick={() => scrollToSection('akun-demo')}
                className="bi-btn-secondary min-h-[36px] shrink-0 px-3 text-xs whitespace-nowrap"
              >
                Akun Demo
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PDF Viewer Mode */}
      {readerMode === 'pdf' ? (
        <section className="bi-card overflow-hidden p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Buku Panduan Lengkap SIDAKERJA (Format PDF Asli · 33 Halaman)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Menampilkan dokumen resmi langsung di peramban Anda. Gunakan tombol buka tab baru jika peramban membatasi pratinjau PDF.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={PANDUAN_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Buka di Tab Baru</span>
              </a>
              <a
                href={PANDUAN_PDF_URL}
                download="Buku-Panduan-Lengkap-SIDAKERJA.pdf"
                className="bi-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh PDF</span>
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]">
            <iframe
              src={PANDUAN_PDF_URL}
              title="Buku Panduan Lengkap SIDAKERJA"
              className="h-[75vh] w-full"
            />
          </div>
        </section>
      ) : (
        /* Interactive Web Guide Mode */
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-start">
          {/* Sticky Desktop Table of Contents */}
          <aside className="hidden lg:sticky lg:top-24 lg:block">
            <nav
              aria-label="Daftar Isi Buku Panduan"
              className="bi-card space-y-1 p-4"
            >
              <p className="px-2.5 pb-2 text-xs font-semibold text-[var(--ink-muted)]">
                Struktur Bab Panduan
              </p>

              <button
                type="button"
                onClick={() => scrollToSection('matriks-peran')}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition ${
                  activeChapterId === 'matriks-peran'
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]'
                    : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span>Matriks Peran &amp; Akses</span>
              </button>

              {filteredChapters.map((ch) => {
                const isActive = activeChapterId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => scrollToSection(ch.id)}
                    className={`flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left text-xs transition ${
                      isActive
                        ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]'
                        : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <span className="shrink-0 font-mono font-bold text-[var(--accent)] tabular-nums">
                      {ch.number}
                    </span>
                    <span className="leading-snug">{ch.title}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => scrollToSection('akun-demo')}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition ${
                  activeChapterId === 'akun-demo'
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]'
                    : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span>Referensi Akun Demo</span>
              </button>

              <div className="mt-3 border-t border-[var(--border-hairline)] pt-3">
                <p className="px-2.5 text-xs font-semibold text-[var(--ink-muted)]">
                  Pintasan Fitur
                </p>
                <div className="mt-2 space-y-1.5">
                  {onNavigateSection && (
                    <>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('daftar')}
                        className="bi-btn-secondary flex w-full min-h-[38px] items-center gap-2 px-3 text-xs"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Buka Daftar Warga</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('masuk')}
                        className="bi-btn-secondary flex w-full min-h-[38px] items-center gap-2 px-3 text-xs"
                      >
                        <LogIn className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Masuk Akun</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('peta')}
                        className="bi-btn-secondary flex w-full min-h-[38px] items-center gap-2 px-3 text-xs"
                      >
                        <MapIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Peta Sebaran Desa</span>
                      </button>
                    </>
                  )}
                  {onOpenAdminPortal && (
                    <button
                      type="button"
                      onClick={() => onOpenAdminPortal('admin_masuk')}
                      className="bi-btn-secondary flex w-full min-h-[38px] items-center gap-2 px-3 text-xs"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>Portal Admin Desa</span>
                    </button>
                  )}
                </div>
              </div>
            </nav>
          </aside>

          {/* Main Documentation Content Stream */}
          <div className="min-w-0 space-y-10">
              {/* Matriks Peran & Hak Akses Pengguna */}
            {filteredRoleMatrix.length > 0 && (
              <section id="matriks-peran" className="bi-card min-w-0 scroll-mt-24 p-4 sm:p-7">
                <div className="border-b border-[var(--border-hairline)] pb-4">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                    Matriks Peran &amp; Hak Akses Pengguna
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Setiap pihak pada ekosistem SIDAKERJA memiliki peran dan ruang kerja
                    tersendiri. Tabel berikut merangkum cara akses dan tugas utama
                    masing-masing pengguna.
                  </p>
                </div>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-xs font-semibold text-[var(--ink-muted)]">
                        <th className="py-3 pr-4">Peran Pengguna</th>
                        <th className="py-3 pr-4">Sasaran Pihak</th>
                        <th className="py-3 pr-4">Cara Mengakses</th>
                        <th className="py-3">Fungsi Operasional Utama</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {filteredRoleMatrix.map((row) => (
                        <tr
                          key={row.id}
                          className="align-top transition hover:bg-[var(--surface-subtle)]/50"
                        >
                          <td className="py-3.5 pr-4 font-semibold text-[var(--ink-primary)] whitespace-nowrap">
                            {row.role}
                          </td>
                          <td className="py-3.5 pr-4 text-[var(--ink-secondary)]">
                            {row.target}
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-xs text-[var(--accent)]">
                            {row.accessPath}
                          </td>
                          <td className="py-3.5 leading-relaxed text-[var(--ink-secondary)]">
                            {row.mainFunctions}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Empty State when search yields nothing */}
            {filteredChapters.length === 0 && filteredRoleMatrix.length === 0 && (
              <div className="bi-card p-10 text-center">
                <Search className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
                <p className="mt-3 text-base font-bold text-[var(--ink-primary)]">
                  Materi panduan tidak ditemukan
                </p>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  Coba kata kunci lain seperti &quot;token&quot;, &quot;lamaran&quot;, &quot;warga senior&quot;, atau tampilkan semua peran.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setRoleFilter('semua');
                  }}
                  className="bi-btn-primary mt-4 inline-flex min-h-[40px] items-center gap-2 px-4 text-xs"
                >
                  <span>Tampilkan Semua Bab</span>
                </button>
              </div>
            )}

            {/* Chapters 01 - 07 */}
            {filteredChapters.map((chapter) => (
              <article
                key={chapter.id}
                id={chapter.id}
                className="bi-card min-w-0 scroll-mt-24 p-4 sm:p-7"
              >
                {/* Chapter Header */}
                <header className="border-b border-[var(--border-hairline)] pb-5">
                  <p className="text-xs font-semibold text-[var(--accent)]">
                    Bab {chapter.number} · {chapter.audienceLabel} · {chapter.readTime}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-[var(--ink-primary)] sm:text-2xl">
                    {chapter.title}
                  </h2>
                  <p className="mt-2.5 max-w-[70ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {chapter.intro}
                  </p>
                </header>

                {/* Sections */}
                <div className="mt-6 space-y-8">
                  {chapter.sections.map((section) => (
                    <section key={section.id} className="space-y-4">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                          {section.code} {section.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {section.summary}
                        </p>
                      </div>

                      {/* Steps List */}
                      {section.steps.length > 0 && (
                        <div className="grid grid-cols-1 gap-3">
                          {section.steps.map((step) => (
                            <div
                              key={step.number}
                              className="bi-panel flex items-start gap-3.5 p-4"
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent)] font-mono text-xs font-bold text-white tabular-nums">
                                {step.number}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[var(--ink-primary)]">
                                  Langkah {step.number} — {step.title}
                                </p>
                                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
                                  {step.description}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Optional Callout (Clean subtle hairline border, no thick left stripe) */}
                      {section.callout && (
                        <div
                          className={`rounded-lg border p-4 text-sm ${
                            section.callout.tone === 'warning'
                              ? 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03]/30 dark:text-[#FDE68A]'
                              : 'border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--ink-primary)]'
                          }`}
                        >
                          <p className="text-xs font-bold">{section.callout.title}</p>
                          <p className="mt-1 text-sm leading-relaxed">
                            {section.callout.body}
                          </p>
                        </div>
                      )}

                      {/* Optional Table (e.g. Tabel 4.1) */}
                      {section.table && (
                        <div className="rounded-lg border border-[var(--border-hairline)] p-4">
                          <p className="text-xs font-bold text-[var(--ink-primary)]">
                            {section.table.title}
                          </p>
                          <div className="mt-3 overflow-x-auto">
                            <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                              <thead>
                                <tr className="border-b border-[var(--border-hairline)] text-xs font-semibold text-[var(--ink-muted)]">
                                  <th className="py-2 pr-4">{section.table.headers[0]}</th>
                                  <th className="py-2 pr-4">{section.table.headers[1]}</th>
                                  <th className="py-2">{section.table.headers[2]}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--border-hairline)]">
                                {section.table.rows.map((row) => (
                                  <tr key={row.field} className="align-top">
                                    <td className="py-2.5 pr-4 font-semibold text-[var(--ink-primary)]">
                                      {row.field}
                                    </td>
                                    <td className="py-2.5 pr-4 text-[var(--ink-secondary)]">
                                      {row.instruction}
                                    </td>
                                    <td className="py-2.5 font-mono text-xs text-[var(--accent)]">
                                      {row.example}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Figures / Keterangan Elemen Antarmuka */}
                      {section.figures && section.figures.length > 0 && (
                        <div className="space-y-3 pt-1">
                          {section.figures.map((fig) => (
                            <div
                              key={fig.figNumber}
                              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-4"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-xs font-bold text-[var(--ink-primary)]">
                                  <span className="font-mono text-[var(--accent)]">
                                    {fig.figNumber}
                                  </span>{' '}
                                  · {fig.title}
                                </p>
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                                {fig.caption}
                              </p>
                              <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[var(--border-hairline)] pt-3 sm:grid-cols-2">
                                {fig.annotations.map((ann) => (
                                  <div
                                    key={ann.code}
                                    className="flex items-start gap-2 text-xs"
                                  >
                                    <span className="shrink-0 font-mono font-bold text-[var(--accent)] tabular-nums">
                                      {ann.code}
                                    </span>
                                    <p className="leading-relaxed text-[var(--ink-secondary)]">
                                      <strong className="text-[var(--ink-primary)]">
                                        {ann.label}:
                                      </strong>{' '}
                                      {ann.detail}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* FAQ Accordion inside Bab 07 */}
                      {chapter.id === 'bab-07' && (
                        <div className="space-y-2.5 pt-2">
                          {filteredFaqs.map((faq) => {
                            const isOpen = Boolean(openFaqCodes[faq.code]);
                            return (
                              <div
                                key={faq.code}
                                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]"
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleFaq(faq.code)}
                                  aria-expanded={isOpen}
                                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                                >
                                  <div className="min-w-0">
                                    <span className="font-mono text-xs font-bold text-[var(--accent)]">
                                      {faq.code}
                                    </span>
                                    <p className="mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                                      {faq.question}
                                    </p>
                                  </div>
                                  <ChevronDown
                                    className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${
                                      isOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>
                                {isOpen && (
                                  <div className="border-t border-[var(--border-hairline)] px-4 py-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                                    {faq.answer}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              </article>
            ))}

            {/* Referensi Akun Demo Pelatihan */}
            <section id="akun-demo" className="bi-card min-w-0 scroll-mt-24 p-4 sm:p-7">
              <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    Referensi Akun Demo untuk Pelatihan &amp; Sosialisasi
                  </h2>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                    Gunakan akun simulasi berikut melalui menu Masuk Akun atau Portal Admin untuk mencoba seluruh alur kerja secara langsung.
                  </p>
                </div>
                {onNavigateSection && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection('masuk')}
                    className="bi-btn-primary inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 px-4 text-xs whitespace-nowrap sm:w-auto"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Coba Masuk Akun</span>
                  </button>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {DEMO_ACCOUNT_QUICK_GUIDE.map((demo) => (
                  <div key={demo.username} className="bi-panel min-w-0 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--accent)]">
                          {demo.role}
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                          {demo.name}
                        </p>
                      </div>
                      <span className="min-w-0 break-all font-mono text-xs font-semibold text-[var(--ink-primary)]">
                        @{demo.username}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {demo.desc}
                    </p>
                    <p className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
                      Kata sandi: <strong className="text-[var(--ink-primary)]">{demo.password}</strong>
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Bottom Help & Quick Action Strip */}
            <section className="bi-card p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--ink-primary)]">
                    <HelpCircle className="h-5 w-5 text-[var(--accent)]" />
                    <span>Siap Menggunakan SIDAKERJA?</span>
                  </h2>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
                    Mulai telusuri lowongan terbuka, daftarkan akun warga/mitra usaha, atau hubungi Superadmin Kabupaten jika membutuhkan Token Admin Desa.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onNavigateSection && (
                    <>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('dashboard')}
                        className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                      >
                        <Briefcase className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>Bursa Lowongan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection('daftar')}
                        className="bi-btn-primary inline-flex min-h-[40px] items-center gap-1.5 px-4 text-xs whitespace-nowrap"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Daftar Sekarang</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  {onOpenAdminPortal && (
                    <button
                      type="button"
                      onClick={() => onOpenAdminPortal('daftar_admin')}
                      className="bi-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3.5 text-xs whitespace-nowrap"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>Aktivasi Admin Desa</span>
                    </button>
                  )}
                  {cleanWa && (
                    <a
                      href={buildWaLink(
                        cleanWa,
                        'Halo Superadmin SIDAKERJA Kab. Banjarnegara, saya membutuhkan bantuan terkait panduan penggunaan SIDAKERJA.',
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#16A34A] px-3.5 text-xs font-semibold text-white transition hover:bg-[#15803D] whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Bantuan WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

import React, {useEffect, useState} from 'react';
import {Briefcase, CalendarClock, Camera, MapPin, Trash2, X} from 'lucide-react';
import {
  CATEGORY_LIST,
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  DUSUN_LIST,
  parseManualSkills,
  type CreateJobInput,
  type DusunName,
  type SkillCategory,
  type WorkType,
  type WorkerProfile,
} from '../types/gawe';
import {compressImageUnder500KB, normalizeWhatsapp} from '../lib/utils';

interface Props {
  open: boolean;
  myWorker: WorkerProfile | null;
  defaultEmployerName: string;
  defaultWhatsapp: string;
  availableWorkers: WorkerProfile[];
  onClose: () => void;
  onCreated: () => void;
  onCreateJob: (input: CreateJobInput) => Promise<void>;
}

export const PostJobSheet: React.FC<Props> = ({
  open,
  myWorker,
  defaultEmployerName,
  defaultWhatsapp,
  availableWorkers,
  onClose,
  onCreated,
  onCreateJob,
}) => {
  const [title, setTitle] = useState('');
  const [employerName, setEmployerName] = useState(defaultEmployerName);
  const [employerWhatsapp, setEmployerWhatsapp] = useState(defaultWhatsapp || '');
  const [businessType, setBusinessType] = useState('');
  const [workplaceAddress, setWorkplaceAddress] = useState('');
  const [workplacePhoto, setWorkplacePhoto] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Pertanian & Perkebunan');
  const [skillsText, setSkillsText] = useState('Pemetik salak, Buruh tani');
  const [workType, setWorkType] = useState<WorkType>('Harian');
  const [wageEstimate, setWageEstimate] = useState('110000');
  const [workersNeeded, setWorkersNeeded] = useState('1');
  const [estimatedDays, setEstimatedDays] = useState('5');
  const [useDeadline, setUseDeadline] = useState(true);
  const [deadlineLocal, setDeadlineLocal] = useState('');
  const [maxApplicants, setMaxApplicants] = useState('');
  const [dusun, setDusun] = useState<DusunName>('Dusun 1 (RW 001)');
  const [description, setDescription] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const buildDefaultDeadlineLocal = (days = 7) => {
    const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(
      target.getDate(),
    )}T23:59`;
  };

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setEmployerName(myWorker?.fullName || defaultEmployerName || '');
    setEmployerWhatsapp(defaultWhatsapp || '');
    setBusinessType(myWorker?.businessType || '');
    setWorkplaceAddress(myWorker?.businessAddress || myWorker?.fullAddress || '');
    setWorkplacePhoto(myWorker?.businessPhoto || '');
    setUseDeadline(true);
    setDeadlineLocal(buildDefaultDeadlineLocal(7));
    setMaxApplicants('');
    if (myWorker?.dusun) setDusun(myWorker.dusun);
  }, [open, myWorker, defaultEmployerName, defaultWhatsapp]);

  if (!open) return null;

  const handleCategoryChange = (nextCat: SkillCategory) => {
    setCategory(nextCat);
    if (nextCat === 'Pertanian & Perkebunan') setSkillsText('Pemetik salak, Buruh tani');
    if (nextCat === 'Konstruksi & Tukang') setSkillsText('Tukang batu, Kuli bangunan');
    if (nextCat === 'UMKM & Olahan Pangan')
      setSkillsText('Tenaga produksi makanan, Pengemasan');
    if (nextCat === 'Jasa & Rumah Tangga') setSkillsText('Kurir lokal, Kebersihan');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setErrorMsg('');
    try {
      const compressed = await compressImageUnder500KB(file);
      setWorkplacePhoto(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengompres foto.');
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (title.trim().length < 3) {
      setErrorMsg('Isi judul pekerjaan minimal 3 karakter.');
      return;
    }
    if (businessType.trim().length < 2) {
      setErrorMsg('Isi nama usaha atau jenis pemberi kerja.');
      return;
    }
    if (employerName.trim().length < 2) {
      setErrorMsg('Isi nama pemilik atau penanggung jawab lowongan.');
      return;
    }
    const cleanWa = normalizeWhatsapp(employerWhatsapp);
    if (!cleanWa || cleanWa.length < 9) {
      setErrorMsg('Nomor WhatsApp aktif wajib diisi minimal 8 digit.');
      return;
    }
    const parsedSkills = parseManualSkills(skillsText);
    if (parsedSkills.length === 0) {
      setErrorMsg('Ketik minimal 1 keahlian yang dibutuhkan.');
      return;
    }

    let applyDeadlineIso: string | undefined;
    if (useDeadline) {
      if (!deadlineLocal.trim()) {
        setErrorMsg('Pilih tanggal & jam batas waktu melamar atau pilih Tanpa Batas.');
        return;
      }
      const parsedDeadlineMs = Date.parse(deadlineLocal);
      if (!Number.isFinite(parsedDeadlineMs) || parsedDeadlineMs <= Date.now()) {
        setErrorMsg('Batas waktu melamar harus lebih besar dari waktu sekarang.');
        return;
      }
      applyDeadlineIso = new Date(parsedDeadlineMs).toISOString();
    }

    const parsedMaxApplicants =
      maxApplicants.trim() && Number(maxApplicants) > 0
        ? Math.max(1, Math.floor(Number(maxApplicants)))
        : undefined;

    setSaving(true);
    try {
      await onCreateJob({
        employerName,
        employerWhatsapp: cleanWa,
        businessType,
        workplaceAddress,
        workplacePhoto,
        title,
        category,
        skillsRequired: parsedSkills,
        workType,
        wageEstimate: Number(wageEstimate) || 0,
        wageUnit:
          workType === 'Tetap'
            ? 'per bulan'
            : workType === 'Borongan'
              ? 'borongan'
              : 'per hari',
        workersNeeded: Math.max(1, Number(workersNeeded) || 1),
        estimatedDays: Math.max(1, Number(estimatedDays) || 1),
        applyDeadlineIso,
        maxApplicants: parsedMaxApplicants,
        dusun,
        kecamatan: myWorker?.kecamatan || DEFAULT_KECAMATAN,
        desa: myWorker?.desa || DEFAULT_DESA,
        description,
        matchingWorkers: availableWorkers,
      });
      setTitle('');
      setDescription('');
      onCreated();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menerbitkan lowongan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end justify-center bg-[#1A1A1A]/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bi-card max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 shadow-2xl sm:rounded-lg sm:p-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--border-strong)] sm:hidden" />
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Pasang Lowongan {myWorker?.desa ? `Desa ${myWorker.desa}` : 'Banjarnegara'}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Isi kebutuhan tenaga kerja Anda secara singkat. Foto tempat usaha bersifat
              opsional.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir lowongan"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
            {errorMsg}
          </div>
        )}

        {myWorker && myWorker.accountIntent !== 'pencari_tenaga' && (
          <div className="mt-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs leading-relaxed text-[#92400E] dark:border-[#78350F] dark:bg-[#451A03]/40 dark:text-[#FDE68A]">
            Saat lowongan diterbitkan, peran akun Anda otomatis berubah menjadi{' '}
            <strong>Mitra Usaha</strong> dan informasi usaha tersimpan ke profil Anda.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Nama Usaha / Pemberi Kerja
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                placeholder="Misal: Kebun Salak, Katering"
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Kontak WhatsApp
              </label>
              <input
                type="tel"
                required
                value={employerWhatsapp}
                onChange={(e) => setEmployerWhatsapp(e.target.value)}
                placeholder="0813..."
                className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Pekerjaan yang Dibutuhkan
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Pemetik Salak & Sortir"
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Nama Pemilik / Penanggung Jawab
              </label>
              <input
                type="text"
                required
                value={employerName}
                onChange={(e) => setEmployerName(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Dusun / Lingkungan ({myWorker?.desa || DEFAULT_DESA})
              </label>
              <select
                value={dusun}
                onChange={(e) => setDusun(e.target.value as DusunName)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              >
                {DUSUN_LIST.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Lokasi / Patokan Tempat</span>
              </label>
              <input
                type="text"
                maxLength={200}
                value={workplaceAddress}
                onChange={(e) => setWorkplaceAddress(e.target.value)}
                placeholder="Opsional, misal dekat Lapangan Desa"
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Kategori Bidang
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as SkillCategory)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              >
                {CATEGORY_LIST.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Sistem Kerja
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-subtle)] p-1">
                {(['Harian', 'Tetap', 'Borongan'] as WorkType[]).map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => setWorkType(wt)}
                    className={`min-h-[34px] rounded-md text-xs font-semibold transition ${
                      workType === wt
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-xs'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {wt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Keahlian Dibutuhkan (Pisahkan koma)
            </label>
            <input
              type="text"
              required
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Upah (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={wageEstimate}
                onChange={(e) => setWageEstimate(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-2.5 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Kuota Orang
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={workersNeeded}
                onChange={(e) => setWorkersNeeded(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-2.5 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Lama (Hari)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={estimatedDays}
                onChange={(e) => setEstimatedDays(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-2.5 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="bi-panel space-y-2.5 p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                <CalendarClock className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Batas Waktu &amp; Pelamar</span>
              </label>
              <button
                type="button"
                onClick={() => setUseDeadline((prev) => !prev)}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                {useDeadline ? 'Tanpa Batas Waktu' : 'Pakai Batas Waktu'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[var(--ink-muted)]">
                  Batas Waktu Melamar
                </label>
                {useDeadline ? (
                  <input
                    type="datetime-local"
                    value={deadlineLocal}
                    onChange={(e) => setDeadlineLocal(e.target.value)}
                    className="bi-input mt-1 w-full min-h-[40px] px-2.5 font-mono text-xs tabular-nums"
                  />
                ) : (
                  <div className="mt-1 flex min-h-[40px] items-center rounded-lg border border-dashed border-[var(--border-strong)] px-2.5 text-xs text-[var(--ink-muted)]">
                    Terbuka hingga kuota penuh
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-[var(--ink-muted)]">
                  Batas Maks. Pelamar (Opsional)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={maxApplicants}
                  onChange={(e) => setMaxApplicants(e.target.value)}
                  placeholder="Bebas"
                  className="bi-input mt-1 w-full min-h-[40px] px-2.5 font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            {useDeadline && (
              <div className="grid grid-cols-3 gap-1.5">
                {[3, 7, 14].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setDeadlineLocal(buildDefaultDeadlineLocal(days))}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-card)] py-1 text-xs font-semibold text-[var(--ink-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
                  >
                    +{days} Hari
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ink-secondary)]">
              Keterangan Singkat (Opsional)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Kerja jam 07.30–14.00 WIB, makan siang disediakan."
              className="bi-input mt-1 w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="bi-panel flex items-center justify-between gap-3 px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {workplacePhoto && (
                <img
                  src={workplacePhoto}
                  alt="Foto tempat usaha"
                  className="h-10 w-14 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                />
              )}
              <span className="truncate text-xs text-[var(--ink-secondary)]">
                Foto Tempat Usaha (Opsional)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {workplacePhoto && (
                <button
                  type="button"
                  onClick={() => setWorkplacePhoto('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <label className="bi-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-xs">
                <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {photoBusy ? 'Mengompres...' : workplacePhoto ? 'Ganti' : 'Unggah'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  disabled={photoBusy}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 py-3 text-sm disabled:opacity-60"
          >
            <Briefcase className="h-4 w-4" />
            <span>{saving ? 'Mempublikasikan...' : 'Terbitkan Lowongan'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

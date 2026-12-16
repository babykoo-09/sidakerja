import React, {useState} from 'react';
import {
  Briefcase,
  Camera,
  CheckCircle2,
  ExternalLink,
  Lock,
  LogOut,
  MapPin,
  Save,
  Trash2,
} from 'lucide-react';
import {
  CURRENT_WORK_STATUS_OPTIONS,
  DEFAULT_DESA,
  DEFAULT_KECAMATAN,
  DUSUN_LIST,
  getProfileHeadline,
  inferSkillCategories,
  parseManualSkills,
  type AccountIntent,
  type AvailabilityStatus,
  type DusunName,
  type SaveWorkerInput,
  type SmartDesaOccupationCategory,
  type WagePreference,
  type WorkerProfile,
  type WorkerSecret,
} from '../types/gawe';
import {SIJENGGUNG_DUSUN_STATS} from '../data/sijenggungData';
import {normalizeRegionName} from '../lib/superadminStats';
import {compressImageUnder500KB, normalizeWhatsapp} from '../lib/utils';
import {PWAInstallButton} from './PWAInstallButton';

interface Props {
  worker: WorkerProfile | null;
  secret: WorkerSecret | null;
  userEmail: string;
  onSwitchIntent: (nextIntent: AccountIntent) => void;
  onToggleAvailability: (next: AvailabilityStatus) => Promise<void>;
  onSaveProfile: (input: SaveWorkerInput) => Promise<void>;
  onOpenPublicProfile: () => void;
  onSignOut: () => Promise<void>;
}

export const ProfilView: React.FC<Props> = ({
  worker,
  secret,
  userEmail,
  onSwitchIntent,
  onToggleAvailability,
  onSaveProfile,
  onOpenPublicProfile,
  onSignOut,
}) => {
  const [accountIntent, setAccountIntent] = useState<AccountIntent>(
    worker?.accountIntent === 'pencari_tenaga' ? 'pencari_tenaga' : 'pencari_kerja',
  );
  const [fullName, setFullName] = useState(worker?.fullName || '');
  const [dusun, setDusun] = useState<DusunName>(worker?.dusun || 'Dusun 1 (RW 001)');
  const [rtRw, setRtRw] = useState(worker?.rtRw || 'RT 01 / RW 001');
  const [fullAddress, setFullAddress] = useState(worker?.fullAddress || '');
  const [whatsappNumber, setWhatsappNumber] = useState(secret?.whatsappNumber || '');
  const [profilePhoto, setProfilePhoto] = useState(worker?.profilePhoto || '');
  const [occupationCategory, setOccupationCategory] =
    useState<SmartDesaOccupationCategory>(
      worker?.occupationCategory || 'Belum/Tidak Bekerja',
    );
  const [skillsText, setSkillsText] = useState(
    worker?.skills?.length ? worker.skills.join(', ') : '',
  );
  const [experienceNote, setExperienceNote] = useState(worker?.experienceNote || '');
  const [wagePreference, setWagePreference] = useState<WagePreference>(
    worker?.wagePreference || 'Harian',
  );
  const [expectedWage, setExpectedWage] = useState(
    String(worker?.expectedWage || 100000),
  );
  const [businessType, setBusinessType] = useState(worker?.businessType || '');
  const [businessAddress, setBusinessAddress] = useState(worker?.businessAddress || '');
  const [businessPhoto, setBusinessPhoto] = useState(worker?.businessPhoto || '');
  const [neededJobTitle, setNeededJobTitle] = useState(worker?.neededJobTitle || '');

  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [selfPhotoBusy, setSelfPhotoBusy] = useState(false);
  const [bizPhotoBusy, setBizPhotoBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<'success' | 'error'>('success');

  React.useEffect(() => {
    if (!worker) return;
    setAccountIntent(
      worker.accountIntent === 'pencari_tenaga' ? 'pencari_tenaga' : 'pencari_kerja',
    );
    setFullName(worker.fullName);
    setDusun(worker.dusun);
    setRtRw(worker.rtRw);
    setFullAddress(worker.fullAddress || '');
    setWhatsappNumber(secret?.whatsappNumber || '');
    setProfilePhoto(worker.profilePhoto || '');
    setOccupationCategory(
      worker.occupationCategory ||
        (worker.accountIntent === 'pencari_tenaga'
          ? 'Wiraswasta'
          : 'Belum/Tidak Bekerja'),
    );
    setSkillsText(worker.skills?.length ? worker.skills.join(', ') : '');
    setExperienceNote(worker.experienceNote);
    setWagePreference(worker.wagePreference);
    setExpectedWage(String(worker.expectedWage));
    setBusinessType(worker.businessType || '');
    setBusinessAddress(worker.businessAddress || '');
    setBusinessPhoto(worker.businessPhoto || '');
    setNeededJobTitle(worker.neededJobTitle || '');
  }, [worker, secret]);

  if (!worker) {
    return (
      <div className="bi-card p-8 text-center">
        <p className="text-sm text-[var(--ink-secondary)]">
          Profil pengguna belum tersedia.
        </p>
      </div>
    );
  }

  const isWorking = worker.availabilityStatus === 'SEDANG BEKERJA';
  const headline = getProfileHeadline(worker);
  const workerDesa = worker.desa || DEFAULT_DESA;
  const workerKecamatan = worker.kecamatan || DEFAULT_KECAMATAN;
  const isSijenggungWorker =
    normalizeRegionName(workerKecamatan) === normalizeRegionName(DEFAULT_KECAMATAN) &&
    normalizeRegionName(workerDesa) === normalizeRegionName(DEFAULT_DESA);
  const rtOptionsForDusun =
    SIJENGGUNG_DUSUN_STATS.find((d) => d.dusun === dusun)?.rtList || ['RT 01 / RW 001'];

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggleAvailability(isWorking ? 'SIAP KERJA' : 'SEDANG BEKERJA');
    } finally {
      setToggling(false);
    }
  };

  const handleIntentChange = (next: AccountIntent) => {
    setAccountIntent(next);
    onSwitchIntent(next);
  };

  const handleSelfPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelfPhotoBusy(true);
    setFeedback('');
    try {
      const compressed = await compressImageUnder500KB(file);
      setProfilePhoto(compressed);
    } catch (err) {
      setFeedbackType('error');
      setFeedback(err instanceof Error ? err.message : 'Gagal mengompres foto diri.');
    } finally {
      setSelfPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleBizPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBizPhotoBusy(true);
    setFeedback('');
    try {
      const compressed = await compressImageUnder500KB(file);
      setBusinessPhoto(compressed);
    } catch (err) {
      setFeedbackType('error');
      setFeedback(
        err instanceof Error ? err.message : 'Gagal mengompres foto tempat usaha.',
      );
    } finally {
      setBizPhotoBusy(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const isMitra = accountIntent === 'pencari_tenaga';
    if (fullName.trim().length < 2) {
      setFeedbackType('error');
      setFeedback('Nama lengkap wajib diisi minimal 2 karakter.');
      return;
    }
    const cleanWa = normalizeWhatsapp(whatsappNumber);
    if (!cleanWa || cleanWa.length < 9) {
      setFeedbackType('error');
      setFeedback('Nomor WhatsApp aktif wajib diisi minimal 8 digit.');
      return;
    }
    const parsedSkills = parseManualSkills(skillsText);
    if (!isMitra && parsedSkills.length === 0) {
      setFeedbackType('error');
      setFeedback('Harap ketik minimal 1 keahlian Anda (contoh: Tukang batu, Las listrik).');
      return;
    }
    if (isMitra && businessType.trim().length < 2) {
      setFeedbackType('error');
      setFeedback('Sebagai Mitra, harap isi nama atau jenis usaha Anda.');
      return;
    }
    if (isMitra && neededJobTitle.trim().length < 2) {
      setFeedbackType('error');
      setFeedback('Sebagai Mitra, harap isi pekerjaan yang dibutuhkan.');
      return;
    }

    setSaving(true);
    setFeedback('');
    try {
      const payload: SaveWorkerInput = {
        workerId: worker.workerId,
        accountIntent,
        fullName,
        nik: '',
        whatsappNumber: cleanWa,
        kecamatan: worker.kecamatan || DEFAULT_KECAMATAN,
        desa: worker.desa || DEFAULT_DESA,
        dusun,
        rtRw,
        fullAddress,
        birthYear: worker.birthYear || 1990,
        profilePhoto,
        occupationCategory,
        skillCategories: isMitra ? [] : inferSkillCategories(parsedSkills),
        skills: isMitra ? [] : parsedSkills,
        experienceNote: isMitra ? '' : experienceNote,
        wagePreference,
        expectedWage: Number(expectedWage) || 0,
        businessType: isMitra ? businessType : '',
        businessAddress: isMitra ? businessAddress : '',
        businessPhoto: isMitra ? businessPhoto : '',
        neededJobTitle: isMitra ? neededJobTitle : '',
        portfolioPhotos: [],
        existingProfile: worker,
        existingSecret: secret,
        autoVerifyAsAdmin: false,
      };
      await onSaveProfile(payload);
      setFeedbackType('success');
      setFeedback(
        isMitra
          ? `Profil Mitra Usaha Desa ${workerDesa} berhasil disimpan.`
          : 'Profil Warga Pencari Kerja berhasil disimpan.',
      );
    } catch (err) {
      setFeedbackType('error');
      setFeedback(err instanceof Error ? err.message : 'Gagal menyimpan profil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bi-card bi-enter p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
              Profil &amp; Status Pengguna
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-primary)]">{headline.roleBadge}</strong> ·{' '}
              {headline.statusDetail} · {workerDesa}, Kec. {workerKecamatan} · @
              {userEmail}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenPublicProfile}
              className="bi-btn-secondary inline-flex min-h-[42px] items-center gap-1.5 px-3.5 text-xs text-[var(--accent)] whitespace-nowrap"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Lihat Profil Publik</span>
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Role & Status Controls */}
        <div className="space-y-5 lg:col-span-4">
          <section className="bi-card p-5">
            <p className="text-xs font-bold text-[var(--ink-primary)]">
              Peran Akun di {workerDesa}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Ubah peran kapan saja sesuai kebutuhan Anda.
            </p>
            <div className="mt-3 space-y-2">
              {[
                {
                  value: 'pencari_kerja' as AccountIntent,
                  title: isWorking ? 'Pekerja (Sedang Bekerja)' : 'Pencari Kerja',
                  desc: 'Melamar lowongan kerja & tampil di direktori desa',
                },
                {
                  value: 'pencari_tenaga' as AccountIntent,
                  title: 'Mitra Usaha',
                  desc: 'Memasang lowongan kerja & merekrut warga desa',
                },
              ].map((opt) => {
                const selected = accountIntent === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleIntentChange(opt.value)}
                    className={`w-full rounded-lg border p-3.5 text-left transition ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <p className="text-sm font-bold">{opt.title}</p>
                    <p
                      className={`mt-0.5 text-xs ${
                        selected ? 'text-white/90' : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {accountIntent !== 'pencari_tenaga' && (
            <section className="bi-card p-5">
              <p className="text-xs font-bold text-[var(--ink-primary)]">
                Status Ketersediaan Kerja
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Saat ini:{' '}
                <strong className={isWorking ? 'text-[#D97706]' : 'text-[#16A34A]'}>
                  {isWorking
                    ? 'Sudah Dapat Kerja (Pekerja)'
                    : 'Siap Kerja (Pencari Kerja)'}
                </strong>
              </p>
              <button
                type="button"
                disabled={toggling}
                onClick={handleToggle}
                className="bi-btn-secondary mt-3 w-full min-h-[42px] px-4 text-xs disabled:opacity-60"
              >
                {toggling
                  ? 'Memperbarui...'
                  : isWorking
                    ? 'Ubah ke Siap Kerja'
                    : 'Tandai Sedang Bekerja'}
              </button>
            </section>
          )}

          <section className="bi-card space-y-3 p-5">
            <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <Lock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span>
                Verifikasi Desa:{' '}
                <strong className="text-[var(--ink-primary)]">
                  {worker.verificationStatus}
                </strong>
              </span>
            </div>
            {secret?.nikMasked && (
              <p className="font-mono text-xs text-[var(--ink-muted)]">
                NIK Tersandi: {secret.nikMasked}
              </p>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="bi-btn-secondary inline-flex w-full min-h-[42px] items-center justify-center gap-2 px-4 text-xs"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar Akun</span>
            </button>
          </section>
        </div>

        {/* Right Column: Editable Form */}
        <form
          onSubmit={handleSave}
          className="bi-card space-y-4 p-5 sm:p-6 lg:col-span-8"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
                Ubah Data Profil
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                Perubahan langsung tampil di direktori warga dan bursa kerja desa.
              </p>
            </div>
            {worker.verificationStatus === 'Terverifikasi' && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Terverifikasi</span>
              </span>
            )}
          </div>

          {feedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                feedbackType === 'error'
                  ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]'
                  : 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D] dark:border-[#14532D] dark:bg-[#052E16]/50 dark:text-[#86EFAC]'
              }`}
            >
              {feedback}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                No. WhatsApp Aktif
              </label>
              <input
                type="tel"
                required
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Dusun
              </label>
              <select
                value={dusun}
                onChange={(e) => {
                  const nextDusun = e.target.value as DusunName;
                  setDusun(nextDusun);
                  if (isSijenggungWorker) {
                    const firstRt =
                      SIJENGGUNG_DUSUN_STATS.find((d) => d.dusun === nextDusun)?.rtList[0] ||
                      'RT 01 / RW 001';
                    setRtRw(firstRt);
                  }
                }}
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
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                RT / RW
              </label>
              {isSijenggungWorker ? (
                <select
                  value={rtRw}
                  onChange={(e) => setRtRw(e.target.value)}
                  className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                >
                  {rtOptionsForDusun.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={rtRw}
                  onChange={(e) => setRtRw(e.target.value)}
                  placeholder="RT 01 / RW 001"
                  className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                Status Kerja Saat Ini
              </label>
              <select
                value={occupationCategory}
                onChange={(e) =>
                  setOccupationCategory(e.target.value as SmartDesaOccupationCategory)
                }
                className="bi-input mt-1 w-full min-h-[42px] px-3 text-xs font-medium"
              >
                {CURRENT_WORK_STATUS_OPTIONS.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Alamat Lengkap / Patokan</span>
            </label>
            <input
              type="text"
              maxLength={200}
              value={fullAddress}
              onChange={(e) => setFullAddress(e.target.value)}
              placeholder="Contoh: Dekat Masjid Al-Huda, Dusun 1"
              className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
            />
          </div>

          <div className="bi-panel flex items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              {profilePhoto && (
                <img
                  src={profilePhoto}
                  alt={fullName}
                  className="h-10 w-10 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                />
              )}
              <span className="truncate text-xs text-[var(--ink-secondary)]">
                Foto Profil Warga (Opsional)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {profilePhoto && (
                <button
                  type="button"
                  onClick={() => setProfilePhoto('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <label className="bi-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-xs">
                <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {selfPhotoBusy ? 'Mengompres...' : profilePhoto ? 'Ganti' : 'Unggah'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  disabled={selfPhotoBusy}
                  onChange={handleSelfPhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {accountIntent !== 'pencari_tenaga' ? (
            <div className="space-y-4 border-t border-[var(--border-hairline)] pt-4">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Keahlian (Pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="Contoh: Tukang batu, Tukang kayu, Kuli bangunan"
                  className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Sistem Kerja Pilihan
                  </label>
                  <select
                    value={wagePreference}
                    onChange={(e) => setWagePreference(e.target.value as WagePreference)}
                    className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                  >
                    <option value="Harian">Harian</option>
                    <option value="Tetap">Tetap</option>
                    <option value="Borongan">Borongan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Perkiraan Upah (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={expectedWage}
                    onChange={(e) => setExpectedWage(e.target.value)}
                    className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Catatan Pengalaman Kerja
                </label>
                <textarea
                  rows={3}
                  maxLength={350}
                  value={experienceNote}
                  onChange={(e) => setExperienceNote(e.target.value)}
                  placeholder="Ceritakan pengalaman kerja Anda secara singkat..."
                  className="bi-input mt-1 w-full px-3 py-2 text-sm"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="font-display text-sm font-bold text-[var(--ink-primary)]">
                  Profil Usaha Mitra
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Nama / Jenis Usaha
                  </label>
                  <input
                    type="text"
                    required
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Pekerjaan Dibutuhkan
                  </label>
                  <input
                    type="text"
                    required
                    value={neededJobTitle}
                    onChange={(e) => setNeededJobTitle(e.target.value)}
                    className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Sistem Kerja
                  </label>
                  <select
                    value={wagePreference}
                    onChange={(e) => setWagePreference(e.target.value as WagePreference)}
                    className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                  >
                    <option value="Harian">Harian</option>
                    <option value="Tetap">Tetap</option>
                    <option value="Borongan">Borongan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                    Perkiraan Upah (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={expectedWage}
                    onChange={(e) => setExpectedWage(e.target.value)}
                    className="bi-input mt-1 w-full min-h-[42px] px-3 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  Alamat Tempat Usaha
                </label>
                <input
                  type="text"
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  className="bi-input mt-1 w-full min-h-[42px] px-3 text-sm"
                />
              </div>

              <div className="bi-panel flex items-center justify-between gap-3 px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {businessPhoto && (
                    <img
                      src={businessPhoto}
                      alt="Foto tempat usaha"
                      className="h-10 w-14 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover"
                    />
                  )}
                  <span className="truncate text-xs text-[var(--ink-secondary)]">
                    Foto Tempat Usaha (Opsional)
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {businessPhoto && (
                    <button
                      type="button"
                      onClick={() => setBusinessPhoto('')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <label className="bi-btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 px-3 text-xs">
                    <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>
                      {bizPhotoBusy
                        ? 'Mengompres...'
                        : businessPhoto
                          ? 'Ganti'
                          : 'Unggah'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={bizPhotoBusy}
                      onChange={handleBizPhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bi-btn-primary inline-flex w-full min-h-[46px] items-center justify-center gap-2 px-4 text-sm disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

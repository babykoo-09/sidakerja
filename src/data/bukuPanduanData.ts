export type GuideRoleFilter =
  | 'semua'
  | 'publik'
  | 'warga'
  | 'mitra'
  | 'admin'
  | 'superadmin';

export interface RoleMatrixItem {
  id: GuideRoleFilter;
  role: string;
  target: string;
  accessPath: string;
  mainFunctions: string;
}

export interface GuideStep {
  number: number;
  title: string;
  description: string;
}

export interface GuideAnnotation {
  code: string;
  label: string;
  detail: string;
}

export interface GuideFigureRef {
  figNumber: string;
  title: string;
  caption: string;
  annotations: GuideAnnotation[];
}

export interface GuideCallout {
  title: string;
  body: string;
  tone: 'info' | 'warning';
}

export interface GuideTableRow {
  field: string;
  instruction: string;
  example: string;
}

export interface GuideSection {
  id: string;
  code: string;
  title: string;
  summary: string;
  steps: GuideStep[];
  callout?: GuideCallout;
  table?: {
    title: string;
    headers: [string, string, string];
    rows: GuideTableRow[];
  };
  figures?: GuideFigureRef[];
}

export interface GuideFaqItem {
  code: string;
  question: string;
  answer: string;
  relatedRoles: GuideRoleFilter[];
}

export interface GuideChapter {
  id: string;
  number: string;
  title: string;
  audienceLabel: string;
  readTime: string;
  roleKeys: GuideRoleFilter[];
  intro: string;
  sections: GuideSection[];
}

export const PANDUAN_PDF_URL =
  '/assets/aistudio/Buku-Panduan-Lengkap-SIDAKERJA_830ec980.pdf';

export const GUIDE_ROLE_FILTERS: Array<{
  key: GuideRoleFilter;
  label: string;
}> = [
  {key: 'semua', label: 'Semua Peran'},
  {key: 'publik', label: 'Pengunjung Publik'},
  {key: 'warga', label: 'Pencari Kerja'},
  {key: 'mitra', label: 'Mitra Usaha'},
  {key: 'admin', label: 'Admin Desa'},
  {key: 'superadmin', label: 'Superadmin'},
];

export const ROLE_MATRIX: RoleMatrixItem[] = [
  {
    id: 'publik',
    role: 'Pengunjung Publik',
    target: 'Masyarakat umum, peneliti, atau calon pendaftar',
    accessPath: 'Langsung buka halaman utama tanpa masuk akun',
    mainFunctions:
      'Melihat statistik serapan kerja 20 kecamatan, memfilter lowongan terbuka, membuka peta akurasi desa, dan memasang aplikasi PWA.',
  },
  {
    id: 'warga',
    role: 'Pencari Kerja (Warga)',
    target: 'Warga usia kerja yang mencari pekerjaan harian, tetap, atau borongan',
    accessPath: 'Daftar Warga -> Pilih Pencari Kerja, atau Masuk Akun',
    mainFunctions:
      'Melamar lowongan kerja aktif, menerima/menolak Penawaran Langsung dari Mitra Usaha, memperbarui status SIAP KERJA / SEDANG BEKERJA, dan beralih peran ke Mitra Usaha.',
  },
  {
    id: 'mitra',
    role: 'Mitra Usaha (Pemberi Kerja)',
    target: 'Pemilik usaha, UMKM, petani/pekebun, mandor proyek, atau rumah tangga',
    accessPath: 'Daftar Warga -> Pilih Mitra Usaha, atau beralih dari akun warga',
    mainFunctions:
      'Memasang dan mengelola lowongan kerja, mencari tenaga kerja aktif di menu Cari Tenaga, mengirim Penawaran Langsung, menerima/menolak pelamar, serta memberi ulasan selesai kerja.',
  },
  {
    id: 'admin',
    role: 'Admin Desa (Operator SID)',
    target: 'Perangkat desa, Kaur Kesra, atau Operator Sistem Informasi Desa',
    accessPath: 'Portal Admin -> Daftar Admin (dengan Token Resmi Desa) atau Masuk Admin',
    mainFunctions:
      'Memantau grafik serapan kerja tingkat desa, memverifikasi akun warga/mitra baru, mendaftarkan Warga Senior / Tanpa HP melalui pendamping RT/Kadus, ekspor Excel desa, dan menghubungi Superadmin.',
  },
  {
    id: 'superadmin',
    role: 'Superadmin Kabupaten',
    target: 'Pengelola sistem tingkat kabupaten / Disnaker / Dinas PMD',
    accessPath: 'Portal Admin -> Tab Superadmin',
    mainFunctions:
      'Mengawasi data agregat 20 kecamatan dan 278 desa/kelurahan, menerbitkan & mengelola Token Admin Desa, mengaudit direktori lintas desa, mengekspor laporan wilayah, dan mengatur kontak layanan kabupaten.',
  },
];

export const GUIDE_CHAPTERS: GuideChapter[] = [
  {
    id: 'bab-01',
    number: '01',
    title: 'Mengenal Portal Publik & Peta Sebaran Wilayah',
    audienceLabel: 'Semua Pengunjung & Calon Pengguna',
    readTime: '4 Menit Baca',
    roleKeys: ['publik', 'warga', 'mitra'],
    intro:
      'SIDAKERJA (Sistem Informasi & Data Ketenagakerjaan Desa) dirancang agar informasi lowongan lokal dan statistik ketenagakerjaan dapat diakses secara terbuka sejak halaman pertama. Sebelum masuk atau mendaftar akun, setiap pengunjung dapat meninjau kondisi serapan tenaga kerja kabupaten secara waktu nyata, memfilter lowongan berdasarkan kecamatan dan sektor usaha, hingga memasang aplikasi langsung ke perangkat ponsel atau desktop.',
    sections: [
      {
        id: 'sec-1-1',
        code: '1.1',
        title: 'Antarmuka Halaman Utama & Bursa Lowongan Terbuka',
        summary:
          'Saat membuka portal SIDAKERJA, pengguna disambut oleh panel ringkasan Kabupaten Banjarnegara, empat kartu metrik serapan tenaga kerja, serta daftar lowongan kerja terbuka.',
        steps: [
          {
            number: 1,
            title: 'Buka Portal Utama & Pasang Aplikasi (Opsional)',
            description:
              'Akses portal SIDAKERJA melalui peramban Chrome, Edge, atau Safari. Klik tombol Install App pada bilah atas kanan apabila ingin memasang SIDAKERJA sebagai Progressive Web App (PWA) agar lebih cepat dibuka dari layar utama.',
          },
          {
            number: 2,
            title: 'Baca Kartu Statistik & Peta Mini Banjarnegara',
            description:
              'Di bawah tajuk utama terdapat empat metrik kunci: Lowongan Aktif, Menganggur / Siap Kerja, Sudah Bekerja (Terserap), dan Wilayah Terhubung (278 desa/kelurahan di 20 kecamatan).',
          },
          {
            number: 3,
            title: 'Saring Lowongan Kerja Terbuka',
            description:
              'Gulir ke bagian Lowongan Kerja Terbuka. Gunakan kolom pencarian atau pilih dropdown Kecamatan, Desa/Kelurahan (aktif setelah memilih kecamatan), dan Sektor Usaha (Pertanian & Perkebunan, Konstruksi & Tukang, UMKM & Olahan Pangan, atau Jasa & Rumah Tangga).',
          },
          {
            number: 4,
            title: 'Akses Pintu Masuk Peran',
            description:
              'Klik tombol Daftar Warga atau Masuk Akun di bilah navigasi atas untuk pengguna umum/mitra usaha, atau klik tombol Portal Admin di sudut kanan bawah untuk Admin Desa dan Superadmin Kabupaten.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 1',
            title: 'Halaman Depan Portal Publik SIDAKERJA',
            caption:
              'Tampilan utama yang menampilkan tajuk bursa kerja, peta mini interaktif, empat metrik serapan kerja, serta tombol akses Portal Admin di pojok kanan bawah.',
            annotations: [
              {
                code: '01',
                label: 'Bilah Atas',
                detail: 'Tombol Install App (PWA), Buku Panduan, Daftar Warga, dan Masuk Akun.',
              },
              {
                code: '02',
                label: 'Panel Peta Mini',
                detail: 'Tab Sebaran Pengguna, Akurasi Manfaat, dan Lowongan Aktif.',
              },
              {
                code: '03',
                label: 'Empat Kartu KPI',
                detail: 'Memantau jumlah lowongan, warga siap kerja, warga terserap, dan wilayah terhubung.',
              },
              {
                code: '04',
                label: 'Pojok Kanan Bawah',
                detail: 'Tombol Portal Admin untuk perangkat desa dan tombol WhatsApp bantuan.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-1-2',
        code: '1.2',
        title: 'Membaca Peta Akurasi & Sebaran Desa',
        summary:
          'Halaman Peta menampilkan perbandingan akurasi pencatatan data ketenagakerjaan tingkat desa terhadap data makro serta sebaran pengguna di seluruh kecamatan.',
        steps: [
          {
            number: 1,
            title: 'Buka Halaman Peta Lengkap',
            description:
              'Klik tombol Peta Akurasi & Sebaran Desa pada panel hero atau tombol Halaman Peta di sisi kanan peta mini.',
          },
          {
            number: 2,
            title: 'Telusuri Desa atau Beralih Lapisan Data',
            description:
              'Ketik nama desa pada kolom pencarian desa/kelurahan untuk melihat detail profil serapan, tingkat kecocokan keahlian, dan jumlah mitra usaha aktif di desa tersebut.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 2',
            title: 'Tampilan Peta Akurasi & Sebaran Desa',
            caption:
              'Visualisasi sebaran pengguna dan akurasi pendataan berbasis desa di 20 kecamatan Kabupaten Banjarnegara.',
            annotations: [
              {
                code: '01',
                label: 'Indikator Lapisan Peta',
                detail: 'Membedakan wilayah Dasar, Aktif, dan Akurat.',
              },
              {
                code: '02',
                label: 'Perbandingan Akurasi',
                detail: 'Menampilkan persentase kecocokan keahlian serta selisih akurasi lapangan.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'bab-02',
    number: '02',
    title: 'Panduan Pendaftaran Akun & Prosedur Masuk Sistem',
    audienceLabel: 'Calon Pencari Kerja, Mitra Usaha & Admin Desa',
    readTime: '6 Menit Baca',
    roleKeys: ['publik', 'warga', 'mitra', 'admin'],
    intro:
      'Setiap pengguna diwajibkan memiliki akun sesuai perannya agar sistem dapat memvalidasi domisili desa, mencatat riwayat lamaran secara akurat, serta menjaga keabsahan data warga oleh pemerintah desa setempat. Pastikan nomor WhatsApp yang didaftarkan aktif karena seluruh koordinasi panggilan kerja dan verifikasi terhubung langsung ke WhatsApp.',
    sections: [
      {
        id: 'sec-2-1',
        code: '2.1',
        title: 'Pendaftaran Pencari Kerja (Warga)',
        summary:
          'Diperuntukkan bagi warga usia kerja yang ingin melamar lowongan lokal maupun tampil di direktori tenaga kerja desa.',
        steps: [
          {
            number: 1,
            title: 'Buka Formulir Daftar Warga',
            description:
              'Klik tombol Daftar Warga di pojok kanan atas portal, lalu pastikan pilihan Daftar Sebagai berada pada opsi Pencari Kerja (Lamar kerja di desa).',
          },
          {
            number: 2,
            title: 'Isi Identitas & Domisili Lengkap',
            description:
              'Lengkapi Nama Lengkap, No. WhatsApp Aktif (format 08... atau 628...), Kecamatan, Desa/Kelurahan, Dusun/Wilayah, RT/RW, serta patokan alamat singkat agar Admin Desa mudah memverifikasi.',
          },
          {
            number: 3,
            title: 'Tentukan Keahlian, Sistem Kerja & Upah',
            description:
              'Masukkan keahlian yang dimiliki (misalnya: Panen salak, Tukang kayu, Penjahit, Admin daring), pilih sistem kerja (Harian, Tetap, atau Borongan), perkiraan upah yang diharapkan (Rp), serta status kerja saat ini.',
          },
          {
            number: 4,
            title: 'Buat Kata Sandi & Kirim Pendaftaran',
            description:
              'Masukkan kata sandi dan foto diri (opsional), lalu klik Daftar Sekarang. Akun langsung dapat dipakai masuk sementara menunggu persetujuan verifikasi Admin Desa.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 3',
            title: 'Formulir Pendaftaran Pencari Kerja',
            caption:
              'Tampilan formulir Daftar Warga dengan opsi peran Pencari Kerja aktif beserta kolom identitas dan wilayah.',
            annotations: [
              {
                code: '01',
                label: 'Pemilih Peran',
                detail: 'Kartu Pencari Kerja vs Mitra Usaha di bagian atas formulir.',
              },
              {
                code: '02',
                label: 'Kolom Wilayah Berjenjang',
                detail: 'Desa/Kelurahan menyesuaikan Kecamatan yang dipilih.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-2-2',
        code: '2.2',
        title: 'Pendaftaran Mitra Usaha (Pemberi Kerja)',
        summary:
          'Diperuntukkan bagi pelaku UMKM, pemilik kebun, kontraktor, maupun warga yang membutuhkan tenaga kerja.',
        steps: [
          {
            number: 1,
            title: 'Pilih Peran Mitra Usaha',
            description:
              'Pada halaman Daftar Warga, klik kartu Mitra Usaha (Pasang lowongan kerja). Kolom formulir akan otomatis menyesuaikan kebutuhan profil pemberi kerja.',
          },
          {
            number: 2,
            title: 'Lengkapi Profil Usaha & Kebutuhan Kerja',
            description:
              'Isi Nama Pemilik / Penanggung Jawab, No. WhatsApp Aktif, Nama Usaha / Jenis Usaha (misal: Kebun Salak & Gula Merah), Pekerjaan yang Dibutuhkan, Sistem Kerja, Perkiraan Upah, Alamat Tempat Usaha, serta Foto Tempat Usaha (opsional).',
          },
          {
            number: 3,
            title: 'Selesaikan Pendaftaran',
            description:
              'Buat kata sandi minimal 6 karakter (atau minimal 4 karakter sesuai aturan form) dan klik Daftar sebagai Mitra Usaha. Akun Mitra Usaha langsung mendapatkan akses menu Pasang Lowongan dan Cari Tenaga.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 4',
            title: 'Formulir Pendaftaran Mitra Usaha',
            caption:
              'Formulir khusus Mitra Usaha yang menyertakan nama usaha, kebutuhan tenaga kerja, dan alamat lokasi usaha.',
            annotations: [
              {
                code: '01',
                label: 'Opsi Mitra Usaha Aktif',
                detail: 'Mengubah skema akun ke mode pemberi kerja (pencari tenaga).',
              },
              {
                code: '02',
                label: 'Data Usaha',
                detail: 'Nama usaha dan patokan lokasi tampil pada setiap lowongan yang dipublikasikan.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-2-3',
        code: '2.3',
        title: 'Registrasi Admin Desa Menggunakan Token Resmi',
        summary:
          'Untuk menjaga otoritas data desa, akun Admin Desa hanya dapat didaftarkan menggunakan Kode Token Resmi yang diterbitkan oleh Superadmin Kabupaten.',
        steps: [
          {
            number: 1,
            title: 'Buka Portal Admin',
            description:
              'Klik tombol Portal Admin di pojok kanan bawah halaman utama, atau klik tautan Portal Admin Desa pada bagian footer.',
          },
          {
            number: 2,
            title: 'Pilih Tab Daftar Admin',
            description:
              'Pada halaman Portal Admin Desa, klik tab Daftar Admin di tengah panel navigasi.',
          },
          {
            number: 3,
            title: 'Masukkan Kode Token Desa & Identitas Operator',
            description:
              'Input Kode Token Resmi Desa yang diterima dari Superadmin Kabupaten (contoh format: SK-092015-SJG1), lalu lengkapi Nama Lengkap Perangkat Desa, Jabatan (misal: Operator SID & Kaur Kesra), No. WhatsApp, Username, dan Kata Sandi.',
          },
        ],
        callout: {
          title: 'Catatan Operasional — Cara Mendapatkan Token Desa',
          body: 'Apabila desa Anda belum memiliki kode token atau token berstatus nonaktif, perangkat desa dapat menghubungi Superadmin Kabupaten melalui tombol WhatsApp pada portal untuk penerbitan token baru.',
          tone: 'warning',
        },
        figures: [
          {
            figNumber: 'Fig. 5',
            title: 'Halaman Masuk Portal Admin Desa',
            caption:
              'Pintu khusus perangkat desa dan pengelola wilayah yang memuat tab Masuk Admin, Daftar Admin, dan Superadmin.',
            annotations: [
              {
                code: '01',
                label: 'Tiga Tab Khusus Pengelola',
                detail: 'Masuk Admin, Daftar Admin, dan Superadmin.',
              },
              {
                code: '02',
                label: 'Akses Demo Pengelola',
                detail: 'Tersedia tombol masuk cepat untuk simulasi Admin Desa Sijenggung dan Superadmin.',
              },
            ],
          },
          {
            figNumber: 'Fig. 6',
            title: 'Formulir Registrasi Admin Desa dengan Token',
            caption:
              'Kolom validasi Kode Token Desa yang mengikat akun operator secara otomatis ke wilayah desa/kelurahan terkait.',
            annotations: [
              {
                code: '01',
                label: 'Validasi Token',
                detail: 'Sistem mencocokkan kode token dengan database 278 desa sebelum mengaktifkan akses operator.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-2-4',
        code: '2.4',
        title: 'Masuk Akun & Mode Akses Cepat Demo',
        summary:
          'Pengguna yang sudah terdaftar dapat masuk menggunakan Username atau Nomor WhatsApp beserta Kata Sandi, atau mencoba fitur simulasi secara instan.',
        steps: [
          {
            number: 1,
            title: 'Klik Masuk Akun',
            description:
              'Tekan tombol Masuk Akun di bilah navigasi kanan atas. Masukkan Username (tanpa @) atau Nomor WhatsApp aktif dan Kata Sandi, lalu klik Masuk ke SIDAKERJA.',
          },
          {
            number: 2,
            title: 'Gunakan Akses Cepat Demo (Untuk Pelatihan)',
            description:
              'Pada bagian bawah formulir masuk tersedia panel Akses Cepat Demo Warga & Mitra untuk mencoba langsung simulasi peran Pencari Kerja (Rudi Hartono) maupun Mitra Usaha (Budi Santoso) tanpa mengetik ulang kredensial.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 7',
            title: 'Halaman Masuk Akun SIDAKERJA',
            caption:
              'Antarmuka masuk akun untuk Pencari Kerja dan Mitra Usaha lengkap dengan panel Akses Cepat Demo.',
            annotations: [
              {
                code: '01',
                label: 'Input Fleksibel',
                detail: 'Menerima username akun maupun nomor WhatsApp terdaftar.',
              },
              {
                code: '02',
                label: 'Panel Demo',
                detail: 'Memudahkan sosialisasi sistem kepada perangkat desa dan warga.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'bab-03',
    number: '03',
    title: 'Panduan Pengguna: Pencari Kerja & Pekerja (Warga)',
    audienceLabel: 'Warga / Pencari Kerja / Pekerja',
    readTime: '6 Menit Baca',
    roleKeys: ['warga'],
    intro:
      'Setelah masuk menggunakan akun warga (contoh demo: @rudi), pengguna berada pada ruang kerja tiga menu utama di bilah samping kiri: Lowongan Kerja, Aktivitas, dan Profil & Status. Sistem secara otomatis menyinkronkan status kerja warga dengan jumlah serapan tenaga kerja desa.',
    sections: [
      {
        id: 'sec-3-1',
        code: '3.1',
        title: 'Menelusuri Lowongan & Mengirim Lamaran Kerja',
        summary:
          'Warga dapat mencari lowongan di desa sendiri maupun kecamatan sekitar, memeriksa rincian upah dan kuota, lalu melamar dalam satu klik.',
        steps: [
          {
            number: 1,
            title: 'Filter Lowongan Sesuai Keahlian & Sistem Kerja',
            description:
              'Pada tab Lowongan Kerja, gunakan bilah pencarian atau filter cepat Semua, Harian, Tetap, dan Borongan di kanan atas daftar lowongan. Perhatikan sektor usaha, besaran upah, serta jumlah kuota terisi.',
          },
          {
            number: 2,
            title: 'Buka Detail Lowongan Pekerjaan',
            description:
              'Klik kartu lowongan untuk membuka jendela Detail Lowongan Pekerjaan. Periksa deskripsi pekerjaan, jam kerja, fasilitas (misal makan siang), wilayah penempatan, estimasi durasi, dan profil Mitra Usaha pemberi kerja.',
          },
          {
            number: 3,
            title: 'Kirim Lamaran',
            description:
              'Klik tombol Lamar Pekerjaan di bagian bawah rincian lowongan. Sistem akan mengirimkan notifikasi dan nomor WhatsApp Anda ke Mitra Usaha terkait.',
          },
        ],
        callout: {
          title: 'Ketentuan Sistem — Aturan Status Saat Melamar',
          body: 'Akun yang masih berstatus SEDANG BEKERJA tidak dapat melamar lowongan baru sampai pekerjaan aktif diselesaikan atau status kerja diperbarui kembali menjadi SIAP KERJA.',
          tone: 'warning',
        },
        figures: [
          {
            figNumber: 'Fig. 8',
            title: 'Dasbor Lowongan Kerja untuk Warga',
            caption:
              'Ruang kerja Pencari Kerja pada tab Lowongan Kerja yang menampilkan bilah samping navigasi desa dan daftar lowongan aktif.',
            annotations: [
              {
                code: '01',
                label: 'Menu Samping Kiri',
                detail: 'Lowongan Kerja, Aktivitas, dan Profil & Status.',
              },
              {
                code: '02',
                label: 'Filter Sistem Kerja',
                detail: 'Memilah pekerjaan Harian, Tetap, atau Borongan dengan cepat.',
              },
            ],
          },
          {
            figNumber: 'Fig. 9',
            title: 'Modal Detail Lowongan Pekerjaan',
            caption:
              'Tampilan rincian lowongan lengkap berisi nominal upah, kuota terisi (misal 1/4), estimasi durasi, dan tombol bagikan atau lihat profil mitra.',
            annotations: [
              {
                code: '01',
                label: 'Ringkasan Upah & Kuota',
                detail: 'Menampilkan upah harian/borongan, sisa kuota orang, dan perkiraan tanggal selesai.',
              },
              {
                code: '02',
                label: 'Tautan Profil Mitra & Bagikan',
                detail: 'Memungkinkan warga memverifikasi rekam jejak pemberi kerja.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-3-2',
        code: '3.2',
        title: 'Memantau Aktivitas, Penawaran Langsung & Surat Terbuka',
        summary:
          'Seluruh lamaran yang dikirim maupun tawaran kerja langsung dari Mitra Usaha tercatat pada tab Aktivitas.',
        steps: [
          {
            number: 1,
            title: 'Cek Status Lamaran',
            description:
              'Buka menu Aktivitas di bilah kiri. Status lamaran ditampilkan secara jelas: Menunggu (belum diproses mitra), Diterima (otomatis mengubah status Anda menjadi Sedang Bekerja), Ditolak, atau Selesai.',
          },
          {
            number: 2,
            title: 'Tanggapi Penawaran Langsung dari Mitra Usaha',
            description:
              'Jika seorang Mitra Usaha menemukan profil Anda di menu Cari Tenaga dan mengirimkan Penawaran Langsung, kartu tawaran akan muncul di daftar aktivitas lengkap dengan tombol Terima atau Tolak serta tautan WhatsApp mitra.',
          },
          {
            number: 3,
            title: 'Baca Surat Terbuka / Batalkan Lamaran',
            description:
              'Untuk lamaran yang masih berstatus Menunggu, warga dapat menekan tombol Batalkan Lamaran. Jika lamaran ditolak, warga tetap mendapat keterangan yang sopan melalui fitur Surat Terbuka.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 10',
            title: 'Halaman Aktivitas Pencari Kerja',
            caption:
              'Daftar riwayat lamaran terkirim dan penawaran kerja langsung yang masuk ke akun warga.',
            annotations: [
              {
                code: '01',
                label: 'Lencana Status Jelas',
                detail: 'Membedakan lamaran Menunggu, Diterima, Ditolak, dan Selesai.',
              },
              {
                code: '02',
                label: 'Aksi Cepat',
                detail: 'Tombol kontak WhatsApp mitra, pembatalan, atau pembersihan riwayat selesai.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-3-3',
        code: '3.3',
        title: 'Mengelola Profil, Status Ketersediaan & Alih Peran',
        summary:
          'Warga dapat memperbarui biodata, NIK, daftar keahlian, status kesiapan kerja, serta beralih peran menjadi Mitra Usaha sewaktu-waktu.',
        steps: [
          {
            number: 1,
            title: 'Perbarui Data Diri & Keahlian',
            description:
              'Masuk ke tab Profil & Status. Lengkapi atau perbarui Nama Lengkap, NIK 16 digit (untuk mempercepat verifikasi Admin Desa), alamat Dusun/RT/RW, keahlian praktis, sistem kerja, dan ekspektasi upah.',
          },
          {
            number: 2,
            title: 'Ubah Status Kerja (SIAP KERJA / SEDANG BEKERJA)',
            description:
              'Apabila warga telah memperoleh pekerjaan di luar sistem atau telah menyelesaikan proyek, ubah sakelar status ketersediaan agar data statistik desa selalu akurat.',
          },
          {
            number: 3,
            title: 'Beralih ke Peran Mitra Usaha',
            description:
              'Jika suatu saat warga membutuhkan pekerja untuk usaha pribadi atau panen kebun, gunakan kontrol Alih Peran ke Mitra Usaha di halaman profil tanpa perlu membuat akun baru.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 11',
            title: 'Halaman Profil & Status Warga',
            caption:
              'Pengaturan identitas warga, kontrol status ketersediaan SIAP KERJA / SEDANG BEKERJA, dan opsi perubahan peran akun.',
            annotations: [
              {
                code: '01',
                label: 'Status Ketersediaan',
                detail: 'Menentukan apakah profil warga tampil pada direktori Cari Tenaga milik Mitra Usaha.',
              },
              {
                code: '02',
                label: 'Status Verifikasi Desa',
                detail: 'Menampilkan tanda Terverifikasi atau Menunggu Verifikasi dari Admin Desa.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'bab-04',
    number: '04',
    title: 'Panduan Pengguna: Mitra Usaha & Pencari Tenaga Kerja',
    audienceLabel: 'Mitra Usaha / Pemberi Kerja / Pencari Pekerja',
    readTime: '7 Menit Baca',
    roleKeys: ['mitra'],
    intro:
      'Bagi pemilik usaha, petani, mandor bangunan, maupun pelaku UMKM (contoh akun demo: @budimitra), SIDAKERJA menyediakan dua cara merekrut tenaga kerja: membuka lowongan publik agar warga melamar, atau menelusuri langsung direktori pekerja siap kerja melalui menu khusus Cari Tenaga.',
    sections: [
      {
        id: 'sec-4-1',
        code: '4.1',
        title: 'Memasang & Mengelola Lowongan Kerja Baru',
        summary:
          'Mitra Usaha dapat memublikasikan kebutuhan tenaga kerja secara terstruktur dengan batas kuota, tenggat waktu, dan sistem upah yang transparan.',
        steps: [
          {
            number: 1,
            title: 'Klik Tombol Pasang Lowongan',
            description:
              'Masuk sebagai Mitra Usaha, lalu pada tab Lowongan Kerja klik tombol biru Pasang Lowongan di kanan atas halaman.',
          },
          {
            number: 2,
            title: 'Isi Rincian Pekerjaan & Upah',
            description:
              'Lengkapi Nama Usaha, Kontak WhatsApp, Pekerjaan yang Dibutuhkan, Dusun/Lingkungan, Lokasi/Patokan Tempat, Kategori Bidang, Sistem Kerja (Harian/Tetap/Borongan), Keahlian Dibutuhkan (pisahkan koma), Upah (Rp), Kuota Orang, dan Lama (Hari).',
          },
          {
            number: 3,
            title: 'Atur Batas Waktu & Batas Maksimal Pelamar',
            description:
              'Tentukan batas waktu melamar secara presisi atau pilih pintasan +3 Hari, +7 Hari, +14 Hari, atau Tanpa Batas Waktu. Isi Batas Maks. Pelamar jika ingin menutup penerimaan otomatis saat jumlah pendaftar terpenuhi.',
          },
          {
            number: 4,
            title: 'Publikasikan & Kelola Status Lowongan',
            description:
              'Setelah terbit, Mitra Usaha dapat menutup lowongan lebih awal, memperpanjang batas waktu, atau membuka kembali lowongan dari daftar lowongan terpasang.',
          },
        ],
        table: {
          title: 'Tabel 4.1 — Rincian Kolom Formulir Pasang Lowongan',
          headers: ['Kolom Formulir', 'Keterangan Pengisian', 'Contoh Nilai'],
          rows: [
            {
              field: 'Pekerjaan yang Dibutuhkan',
              instruction: 'Judul posisi pekerjaan yang jelas dan mudah dipahami warga',
              example: 'Pemetik Salak Pondoh & Sortir Hasil Kebun',
            },
            {
              field: 'Sistem Kerja',
              instruction: 'Pilih salah satu metode pengupahan',
              example: 'Harian / Tetap / Borongan',
            },
            {
              field: 'Keahlian Dibutuhkan',
              instruction: 'Daftar keahlian dipisahkan tanda koma untuk pencocokan',
              example: 'Pemetik salak, Buruh tani',
            },
            {
              field: 'Kuota Orang & Lama (Hari)',
              instruction: 'Jumlah tenaga yang direkrut serta estimasi durasi kerja',
              example: '4 orang · 6 hari',
            },
            {
              field: 'Batas Waktu & Maks. Pelamar',
              instruction: 'Penutupan otomatis saat tanggal lewat atau kuota pelamar penuh',
              example: '+7 Hari · Maks 10 pelamar',
            },
          ],
        },
        figures: [
          {
            figNumber: 'Fig. 12',
            title: 'Dasbor Mitra Usaha (Menu Lowongan Kerja)',
            caption:
              'Tampilan utama akun Mitra Usaha yang menampilkan menu tambahan Cari Tenaga di bilah kiri serta tombol Pasang Lowongan.',
            annotations: [
              {
                code: '01',
                label: 'Menu Khusus Mitra',
                detail: 'Tab Cari Tenaga hanya muncul pada akun berjenis Mitra Usaha.',
              },
              {
                code: '02',
                label: 'Kontrol Lowongan Aktif',
                detail: 'Memungkinkan mitra memantau jumlah pelamar dan kuota terisi.',
              },
            ],
          },
          {
            figNumber: 'Fig. 13',
            title: 'Formulir Pasang Lowongan Kerja',
            caption:
              'Modal pengisian lowongan baru lengkap dengan pilihan sistem kerja, kuota tenaga, lama pengerjaan, dan batas waktu pelamar.',
            annotations: [
              {
                code: '01',
                label: 'Pintasan Durasi',
                detail: 'Tombol +3 Hari, +7 Hari, dan +14 Hari mempercepat pengisian tenggat lamaran.',
              },
              {
                code: '02',
                label: 'Pembatasan Pelamar',
                detail: 'Mencegah penumpukan pelamar melebihi kapasitas seleksi usaha.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-4-2',
        code: '4.2',
        title: 'Mencari Pekerja Secara Aktif di Menu Cari Tenaga',
        summary:
          'Mitra Usaha tidak harus menunggu pelamar datang; menu Cari Tenaga menampilkan seluruh warga berstatus SIAP KERJA beserta keahlian dan ulasannya.',
        steps: [
          {
            number: 1,
            title: 'Buka Tab Cari Tenaga',
            description:
              'Klik menu Cari Tenaga pada bilah samping kiri. Daftar warga yang siap bekerja beserta alamat dusun, status verifikasi desa, keahlian, dan ekspektasi upah akan ditampilkan.',
          },
          {
            number: 2,
            title: 'Saring Berdasarkan Dusun & Keahlian',
            description:
              'Gunakan filter dusun atau kolom pencarian keahlian (misal: "tukang", "panen", "jahit", "kurir") untuk menemukan kandidat yang paling dekat dan sesuai kebutuhan.',
          },
          {
            number: 3,
            title: 'Tinjau Profil Lengkap & Kirim Penawaran Langsung',
            description:
              'Klik nama pekerja untuk melihat profil publik, riwayat pekerjaan selesai, dan ulasan pemberi kerja sebelumnya. Klik tombol Penawaran Langsung untuk mengundang pekerja secara resmi di dalam sistem, atau hubungi langsung melalui tombol WhatsApp.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 14',
            title: 'Direktori Pencari Kerja (Menu Cari Tenaga)',
            caption:
              'Daftar tenaga kerja lokal berstatus SIAP KERJA yang dapat disaring berdasarkan dusun dan keahlian oleh Mitra Usaha.',
            annotations: [
              {
                code: '01',
                label: 'Filter Domisili & Keahlian',
                detail: 'Memprioritaskan tenaga kerja dari dusun terdekat.',
              },
              {
                code: '02',
                label: 'Aksi Rekrut Langsung',
                detail: 'Tombol untuk mengirim Penawaran Langsung maupun membuka percakapan WhatsApp.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-4-3',
        code: '4.3',
        title: 'Menyeleksi Pelamar, Menerima & Memberi Ulasan Selesai',
        summary:
          'Seluruh proses penerimaan, penolakan dengan Surat Terbuka, hingga penyelesaian pekerjaan dilakukan pada tab Aktivitas.',
        steps: [
          {
            number: 1,
            title: 'Tinjau Daftar Pelamar Masuk',
            description:
              'Buka tab Aktivitas. Pada setiap pelamar yang berstatus Menunggu, mitra dapat meninjau keahlian, alamat dusun, dan nomor WhatsApp pelamar.',
          },
          {
            number: 2,
            title: 'Klik Terima atau Tolak Pelamar',
            description:
              'Klik Terima untuk menerima pekerja. Sistem otomatis menambah hitungan kuota terisi pada lowongan dan mengubah status warga menjadi SEDANG BEKERJA. Jika kuota sudah penuh atau tidak sesuai, klik Tolak sehingga sistem menerbitkan Surat Terbuka kepada pelamar.',
          },
          {
            number: 3,
            title: 'Tandai Pekerjaan Selesai & Beri Ulasan',
            description:
              'Setelah masa kerja berakhir, klik tombol Tandai Selesai pada kartu pekerja dan berikan ulasan positif (jempol/catatan kinerja). Status warga otomatis kembali siap kerja dan portofolio pekerja bertambah.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 15',
            title: 'Halaman Aktivitas Mitra Usaha',
            caption:
              'Pengelolaan pelamar masuk, status penawaran langsung terkirim, serta konfirmasi penyelesaian pekerjaan.',
            annotations: [
              {
                code: '01',
                label: 'Keputusan Seleksi',
                detail: 'Tombol Terima dan Tolak (dengan penerbitan Surat Terbuka) pada pelamar menunggu.',
              },
              {
                code: '02',
                label: 'Penyelesaian Kontrak',
                detail: 'Mengubah status pekerja kembali tersedia dan mencatat jumlah pekerjaan selesai.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'bab-05',
    number: '05',
    title: 'Panduan Operator: Admin Desa & Perangkat Desa',
    audienceLabel: 'Perangkat Desa / Kaur Kesra / Operator SID',
    readTime: '7 Menit Baca',
    roleKeys: ['admin'],
    intro:
      'Admin Desa (contoh akun demo: @admin.sijenggung untuk Desa Sijenggung, Kec. Banjarmangu, kode wilayah 33.04.09.2015) memegang peran kunci sebagai validator data di tingkat akar rumput. Ruang lingkup data Admin Desa dibatasi secara ketat hanya untuk desa/kelurahan tempat operator bertugas.',
    sections: [
      {
        id: 'sec-5-1',
        code: '5.1',
        title: 'Memantau Statistik, Grafik Serapan & Ekspor Excel Desa',
        summary:
          'Tab Statistik & Grafik menyajikan kondisi ketenagakerjaan tingkat desa secara terperinci per dusun, rata-rata upah, serta data monografi.',
        steps: [
          {
            number: 1,
            title: 'Akses Tab Statistik & Grafik',
            description:
              'Setelah masuk sebagai Admin Desa, layar utama menampilkan empat ringkasan: Warga Usia Kerja, Warga Sedang Bekerja, Menganggur / Siap Kerja, serta Mitra & Lowongan di desa tersebut.',
          },
          {
            number: 2,
            title: 'Analisis Grafik Dusun, Upah & Monografi',
            description:
              'Beralih antar sub-tab Bekerja & Menganggur dan Dusun, Upah & Monografi untuk melihat sebaran angka pengangguran per RW/Dusun serta sektor pekerjaan dominan.',
          },
          {
            number: 3,
            title: 'Unduh Laporan Excel Desa',
            description:
              'Klik tombol Export Excel di bagian bawah bilah samping kiri kapan saja untuk mengunduh rekapitulasi data ketenagakerjaan desa dalam format lembar kerja untuk kebutuhan arsip kantor desa.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 16',
            title: 'Dasbor Statistik & Grafik Admin Desa',
            caption:
              'Panel pemantauan serapan tenaga kerja tingkat Desa Sijenggung lengkap dengan tombol Export Excel di bilah samping kiri.',
            annotations: [
              {
                code: '01',
                label: 'Identitas Wilayah Terkunci',
                detail: 'Kode desa 33.04.09.2015 memastikan operator hanya mengelola desanya sendiri.',
              },
              {
                code: '02',
                label: 'Grafik Analitik',
                detail: 'Membandingkan tingkat serapan antar dusun dan kelompok upah.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-5-2',
        code: '5.2',
        title: 'Mengelola Direktori Data Warga & Mitra Usaha Desa',
        summary:
          'Tab Data Warga & Mitra menampilkan seluruh akun warga dan pemberi kerja di desa lengkap dengan filter status kerja dan dusun.',
        steps: [
          {
            number: 1,
            title: 'Filter Warga & Mitra Usaha',
            description:
              'Buka menu Data Warga & Mitra. Gunakan tab filter Semua, Bekerja, atau Menganggur, serta dropdown Dusun dan pencarian nama/NIK/keahlian.',
          },
          {
            number: 2,
            title: 'Tinjau Kelengkapan Data Lapangan',
            description:
              'Periksa kesesuaian nama, dusun, RT/RW, sektor keahlian, nomor WhatsApp, dan status verifikasi tiap warga maupun mitra usaha.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 17',
            title: 'Direktori Data Warga & Mitra Usaha Desa',
            caption:
              'Daftar terstruktur seluruh warga usia kerja dan mitra usaha dalam lingkup desa yang sedang dikelola operator.',
            annotations: [
              {
                code: '01',
                label: 'Filter Status Kerja',
                detail: 'Memudahkan pendataan warga yang masih menganggur / siap kerja per dusun.',
              },
              {
                code: '02',
                label: 'Filter Dusun',
                detail: 'Mendukung koordinasi langsung dengan Kepala Dusun (Kadus) atau Ketua RT.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-5-3',
        code: '5.3',
        title: 'Memverifikasi Warga Baru & Mendaftarkan Warga Senior / Tanpa HP',
        summary:
          'Fitur inklusif SIDAKERJA memastikan warga lanjut usia atau warga yang tidak memiliki ponsel pintar tetap tercatat dan dapat dihubungi melalui pendamping RT/Kadus.',
        steps: [
          {
            number: 1,
            title: 'Proses Antrean Verifikasi Warga',
            description:
              'Buka tab Verifikasi & Senior. Pada kolom kiri (Antrean Verifikasi), periksa kesesuaian NIK, alamat dusun, RT/RW, dan keahlian pendaftar baru, lalu klik Setujui atau Tolak.',
          },
          {
            number: 2,
            title: 'Isi Formulir Daftarkan Warga Senior / Tanpa HP',
            description:
              'Pada kolom kanan, masukkan Nama Lengkap Warga Senior, NIK 16 Digit, Dusun, RT/RW, Tahun Lahir, Status Kerja Saat Ini, dan Alamat Rumah.',
          },
          {
            number: 3,
            title: 'Tautkan Pendamping (Kadus / Ketua RT)',
            description:
              'Isi Nama Pendamping / Kadus / Ketua RT beserta No. WhatsApp Pendamping agar setiap panggilan kerja dari Mitra Usaha tersampaikan ke warga senior melalui pendamping wilayah.',
          },
          {
            number: 4,
            title: 'Simpan & Verifikasi Otomatis',
            description:
              'Lengkapi Bidang Utama, Keahlian Praktis, Sistem Kerja, Perkiraan Upah, dan Catatan Kemampuan, lalu klik Simpan & Verifikasi Warga Senior. Data langsung berstatus Terverifikasi.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 18',
            title: 'Halaman Verifikasi & Pendaftaran Warga Senior',
            caption:
              'Tampilan dua kolom pada menu Verifikasi & Senior: antrean persetujuan pendaftar mandiri di kiri dan formulir pendampingan warga tanpa HP di kanan.',
            annotations: [
              {
                code: '01',
                label: 'Kolom Kiri (Antrean Verifikasi)',
                detail: 'Menampilkan NIK bertopeng, alamat RT/RW, dan tombol Setujui / Tolak.',
              },
              {
                code: '02',
                label: 'Kolom Kanan (Warga Senior / Tanpa HP)',
                detail: 'Menghubungkan warga senior ke nomor WhatsApp Kadus atau Ketua RT.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-5-4',
        code: '5.4',
        title: 'Koordinasi & Permohonan Bantuan ke Superadmin Kabupaten',
        summary:
          'Admin Desa memiliki jalur komunikasi resmi langsung ke Superadmin Kabupaten melalui formulir WhatsApp terstruktur.',
        steps: [
          {
            number: 1,
            title: 'Buka Menu Hubungi Superadmin',
            description:
              'Klik menu Hubungi Superadmin di bilah samping kiri atau tombol hijau Hubungi Superadmin (WA) di pojok kanan atas.',
          },
          {
            number: 2,
            title: 'Pilih Topik & Kirim Pesan WhatsApp',
            description:
              'Pilih keperluan (misal: Permintaan Token Admin Desa, Pembaruan Data Wilayah, atau Kendala Teknis), tulis rincian pesan, lalu kirim untuk membuka obrolan terformat ke nomor resmi Superadmin Kabupaten.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 19',
            title: 'Formulir Hubungi Superadmin Kabupaten',
            caption:
              'Saluran koordinasi operator desa dengan pengelola tingkat kabupaten untuk kebutuhan token atau bantuan teknis.',
            annotations: [
              {
                code: '01',
                label: 'Template Pesan Otomatis',
                detail: 'Menyertakan identitas desa, nama operator, dan topik kendala secara rapi.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'bab-06',
    number: '06',
    title: 'Panduan Pengelola Wilayah: Superadmin Kabupaten',
    audienceLabel: 'Superadmin Kabupaten Banjarnegara',
    readTime: '6 Menit Baca',
    roleKeys: ['superadmin'],
    intro:
      'Superadmin Kabupaten (contoh akun demo: @superadmin) bertanggung jawab penuh atas tata kelola wilayah Kabupaten Banjarnegara, manajemen kunci registrasi (token) untuk seluruh 278 desa/kelurahan, audit data lintas desa, serta konfigurasi nomor WhatsApp layanan pusat.',
    sections: [
      {
        id: 'sec-6-1',
        code: '6.1',
        title: 'Ringkasan Wilayah & Filter Berjenjang (Kabupaten / Kecamatan / Desa)',
        summary:
          'Tab Ringkasan Wilayah memungkinkan Superadmin melihat kondisi serapan kerja dari skala kabupaten hingga mengerucut ke satu desa tertentu.',
        steps: [
          {
            number: 1,
            title: 'Pilih Tingkat Cakupan Wilayah',
            description:
              'Pada panel Tingkat Wilayah, pilih Kabupaten Banjarnegara, Per Kecamatan, atau Per Desa / Kelurahan. Gunakan tombol Reset ke Semua Kabupaten untuk kembali ke tampilan agregat.',
          },
          {
            number: 2,
            title: 'Pantau KPI & Ekspor Laporan Lintas Wilayah',
            description:
              'Tinjau metrik Warga Pencari & Pekerja, Terserap Bekerja (Real-Time), Mitra & Lowongan, dan Admin Desa Aktif. Gunakan tombol Export Excel Wilayah di bilah samping kiri untuk mengunduh laporan kabupaten.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 20',
            title: 'Dasbor Ringkasan Wilayah Superadmin Kabupaten',
            caption:
              'Tampilan pemantauan tingkat Kabupaten Banjarnegara yang mencakup 20 kecamatan dan 278 desa/kelurahan.',
            annotations: [
              {
                code: '01',
                label: 'Selector Tingkat Wilayah',
                detail: 'Mengubah cakupan grafik dan statistik secara dinamis (Kabupaten, Kecamatan, Desa).',
              },
              {
                code: '02',
                label: 'Ekspor Wilayah',
                detail: 'Menghasilkan file laporan agregat seluruh kecamatan.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-6-2',
        code: '6.2',
        title: 'Manajemen Token Seluruh Desa (278 Desa/Kelurahan)',
        summary:
          'Setiap desa memerlukan Kode Token resmi agar perangkat desanya dapat mendaftarkan akun Admin Desa.',
        steps: [
          {
            number: 1,
            title: 'Telusuri Status Token Desa',
            description:
              'Buka menu Token Seluruh Desa. Gunakan kolom pencarian nama desa/kode token serta filter kecamatan dan status (Semua Status, Aktif, Terpakai, Nonaktif).',
          },
          {
            number: 2,
            title: 'Salin, Edit, atau Nonaktifkan Token',
            description:
              'Klik Salin untuk menyalin kode token (misal SK-092015-SJG1) ke papan klip dan mengirimkannya ke perangkat desa. Klik Edit untuk mengubah kode token/catatan, atau Nonaktif untuk mencabut sementara izin registrasi.',
          },
          {
            number: 3,
            title: 'Terbitkan Token Admin Desa Tambahan',
            description:
              'Klik tombol + Tambah Token Baru di kanan atas. Pilih Kecamatan dan Desa/Kelurahan tujuan, masukkan kode khusus minimal 6 karakter tanpa spasi (atau kosongkan untuk pembuatan acak otomatis), tambahkan catatan, lalu klik Simpan Token Baru.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 21',
            title: 'Manajemen Token Seluruh Admin Desa',
            caption:
              'Tabel pengelolaan 278 token registrasi desa beserta tombol Salin, Edit, Nonaktif, dan Tambah Token Baru.',
            annotations: [
              {
                code: '01',
                label: 'Format Kode Token',
                detail: 'Menampilkan kode unik per desa (misal SK-092015-SJG1) dan nama pemegang aktifnya.',
              },
              {
                code: '02',
                label: 'Kontrol Keamanan',
                detail: 'Admin hanya bisa mendaftar jika status token desa berada pada kondisi AKTIF.',
              },
            ],
          },
        ],
      },
      {
        id: 'sec-6-3',
        code: '6.3',
        title: 'Direktori Lintas Desa & Pengaturan Profil Superadmin',
        summary:
          'Superadmin dapat melakukan verifikasi cadangan untuk warga lintas desa dan memperbarui kredensial serta nomor WhatsApp layanan pusat.',
        steps: [
          {
            number: 1,
            title: 'Audit Warga & Mitra pada Direktori Lintas Desa',
            description:
              'Buka menu Direktori Lintas Desa untuk meninjau profil seluruh warga dan mitra usaha di semua kecamatan, membuka profil publik, maupun memperbarui status verifikasi apabila Admin Desa sedang berhalangan.',
          },
          {
            number: 2,
            title: 'Kelola Kredensial & Nomor WhatsApp Kabupaten',
            description:
              'Buka tab Profil untuk memperbarui nama tampilan Superadmin, username, kata sandi, serta Nomor WhatsApp Superadmin resmi yang menjadi tujuan tombol bantuan pada portal publik dan panel Admin Desa.',
          },
        ],
        figures: [
          {
            figNumber: 'Fig. 22',
            title: 'Direktori Lintas Desa Superadmin',
            caption:
              'Daftar terpusat seluruh pengguna warga dan mitra usaha dari 20 kecamatan beserta kontrol verifikasi.',
            annotations: [
              {
                code: '01',
                label: 'Cakupan Lintas Wilayah',
                detail: 'Memungkinkan filter per kecamatan, peran, dan status verifikasi.',
              },
            ],
          },
          {
            figNumber: 'Fig. 23',
            title: 'Halaman Profil & Pengaturan Superadmin',
            caption:
              'Formulir pembaruan akun Superadmin dan nomor WhatsApp layanan kabupaten.',
            annotations: [
              {
                code: '01',
                label: 'WhatsApp Layanan Pusat',
                detail: 'Nomor yang tersimpan di sini otomatis digunakan oleh seluruh tombol Hubungi Superadmin.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'bab-07',
    number: '07',
    title: 'Lampiran: Tanya Jawab & Pemecahan Masalah',
    audienceLabel: 'Semua Peran Pengguna',
    readTime: '3 Menit Baca',
    roleKeys: ['semua', 'publik', 'warga', 'mitra', 'admin', 'superadmin'],
    intro:
      'Bagian lampiran ini merangkum solusi cepat atas pertanyaan serta kendala teknis yang umum dihadapi saat pendaftaran akun, pelamaran kerja, proses verifikasi warga senior, maupun pengelolaan operasional harian.',
    sections: [
      {
        id: 'sec-7-1',
        code: '7.1',
        title: 'Tanya Jawab Umum (FAQ) Operasional',
        summary:
          'Panduan cepat mengatasi kendala umum saat pendaftaran, pelamaran kerja, perekrutan, maupun manajemen token.',
        steps: [],
      },
    ],
  },
];

export const GUIDE_FAQS: GuideFaqItem[] = [
  {
    code: 'FAQ 01',
    question:
      'Mengapa tombol Lamar Pekerjaan tidak dapat diklik saat akun warga sudah masuk?',
    answer:
      'Periksa status kerja Anda pada tab Profil & Status. Jika status masih SEDANG BEKERJA atau akun Anda saat ini berperan sebagai Mitra Usaha, sistem mengunci fitur melamar. Selesaikan pekerjaan aktif pada tab Aktivitas atau ubah status menjadi SIAP KERJA.',
    relatedRoles: ['warga'],
  },
  {
    code: 'FAQ 02',
    question:
      'Bagaimana jika warga lansia atau buruh harian tidak memiliki HP dan nomor WhatsApp?',
    answer:
      'Gunakan fitur Daftarkan Warga Senior / Tanpa HP di dasbor Admin Desa (tab Verifikasi & Senior). Daftarkan nomor WhatsApp Kepala Dusun atau Ketua RT sebagai pendamping resmi agar informasi lowongan tetap tersampaikan.',
    relatedRoles: ['admin', 'warga'],
  },
  {
    code: 'FAQ 03',
    question:
      'Bagaimana cara warga beralih menjadi Mitra Usaha tanpa membuat akun baru?',
    answer:
      'Masuk ke akun warga Anda, buka tab Profil & Status, lalu gunakan kontrol pengalih peran ke Mitra Usaha. Menu Cari Tenaga dan tombol Pasang Lowongan akan langsung aktif.',
    relatedRoles: ['warga', 'mitra'],
  },
  {
    code: 'FAQ 04',
    question:
      'Mengapa muncul pesan "Mode Offline · Perubahan tersimpan lokal di peramban"?',
    answer:
      'Ketika koneksi internet terputus atau server sinkronisasi belum tersambung, SIDAKERJA tetap menyimpan perubahan data secara lokal pada peramban (browser) perangkat Anda sehingga operasional pencatatan desa tidak terhenti.',
    relatedRoles: ['publik', 'warga', 'mitra', 'admin', 'superadmin'],
  },
];

export const DEMO_ACCOUNT_QUICK_GUIDE = [
  {
    role: 'Pencari Kerja (Warga)',
    name: 'Rudi Hartono',
    username: 'rudi',
    password: '123456',
    desc: 'Simulasi melamar kerja, memantau aktivitas, dan mengubah status SIAP KERJA.',
  },
  {
    role: 'Mitra Usaha (Pemberi Kerja)',
    name: 'Budi Santoso',
    username: 'budimitra',
    password: '123456',
    desc: 'Simulasi memasang lowongan, mencari tenaga kerja, dan menerima pelamar.',
  },
  {
    role: 'Admin Desa Sijenggung',
    name: 'Operator SID Sijenggung',
    username: 'admin.sijenggung',
    password: '123456',
    desc: 'Simulasi statistik desa, verifikasi warga, pendaftaran warga senior, dan ekspor Excel.',
  },
  {
    role: 'Superadmin Kabupaten',
    name: 'Pengelola Kabupaten',
    username: 'superadmin',
    password: 'Akses Portal Admin',
    desc: 'Simulasi manajemen 278 token desa, direktori lintas wilayah, dan pengaturan pusat.',
  },
];

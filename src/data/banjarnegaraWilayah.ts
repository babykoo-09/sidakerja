export interface BanjarnegaraDesaEntry {
  kecamatanId: string;
  kecamatanName: string;
  desaId: string;
  desaName: string;
  desaType: 'Desa' | 'Kelurahan';
}

export interface BanjarnegaraKecamatanGroup {
  kecamatanId: string;
  kecamatanName: string;
  villages: BanjarnegaraDesaEntry[];
}

export const BANJARNEGARA_MACRO_STATS = {
  kabupaten: 'Kabupaten Banjarnegara',
  provinsi: 'Provinsi Jawa Tengah',
  kodeWilayahBps: '3304',
  totalKecamatan: 20,
  totalDesa: 266,
  totalKelurahan: 12,
  totalDesaKelurahan: 278,
  totalPenduduk: 1071977,
  pendudukUsiaKerja: 833185,
  angkatanKerja: 615877,
  pendudukBekerja: 582693,
  pengangguranTerbuka: 33184,
  tptPct: 5.39,
  tptPrevPct: 5.57,
  tpakPct: 73.92,
  umk2024: 2038005,
  umk2025: 2170475,
  umk2026: 2327813,
  disnakerPlacementPct: 34,
  sektorUtama: [
    {
      name: 'Pertanian, Kehutanan & Perikanan',
      sharePct: 27.64,
      category: 'Pertanian & Perkebunan' as const,
    },
    {
      name: 'Industri Pengolahan & UMKM',
      sharePct: 17.0,
      category: 'UMKM & Olahan Pangan' as const,
    },
    {
      name: 'Perdagangan, Jasa & Konstruksi',
      sharePct: 14.54,
      category: 'Jasa & Rumah Tangga' as const,
    },
  ],
  sumberMakro: 'BPS Kab. Banjarnegara (3304) & OpenData Banjarnegara',
};

export interface KecamatanBpsBaseline {
  kecamatanId: string;
  kecamatanName: string;
  population: number;
  estLaborForce: number;
  estWorking: number;
  estUnemployed: number;
}

const BPS_RAW_KECAMATAN_POPULATION: Record<string, number> = {
  '33.04.01': 65701, // Susukan
  '33.04.02': 49433, // Purwareja Klampok
  '33.04.03': 83462, // Mandiraja
  '33.04.04': 86779, // Purwanegara
  '33.04.05': 66749, // Bawang
  '33.04.06': 71458, // Banjarnegara
  '33.04.07': 33103, // Sigaluh
  '33.04.08': 47308, // Madukara
  '33.04.09': 47839, // Banjarmangu
  '33.04.10': 35704, // Wanadadi
  '33.04.11': 56974, // Rakit
  '33.04.12': 92945, // Punggelan
  '33.04.13': 33174, // Karangkobar
  '33.04.14': 40649, // Pagentan
  '33.04.15': 46830, // Pejawaran
  '33.04.16': 43383, // Batur
  '33.04.17': 52542, // Wanayasa
  '33.04.18': 49188, // Kalibening
  '33.04.19': 23822, // Pandanarum
  '33.04.20': 44934, // Pagedongan
};

const RAW_KECAMATAN_DESA: Array<{
  kecamatanId: string;
  kecamatanName: string;
  villages: Array<{desaId: string; desaName: string; desaType?: 'Desa' | 'Kelurahan'}>;
}> = [
  {
    kecamatanId: '33.04.09',
    kecamatanName: 'Banjarmangu',
    villages: [
      {desaId: '33.04.09.2015', desaName: 'Sijenggung'},
      {desaId: '33.04.09.2001', desaName: 'Banjarmangu'},
      {desaId: '33.04.09.2002', desaName: 'Banjarkulon'},
      {desaId: '33.04.09.2003', desaName: 'Beji'},
      {desaId: '33.04.09.2004', desaName: 'Gripit'},
      {desaId: '33.04.09.2005', desaName: 'Jenggawur'},
      {desaId: '33.04.09.2006', desaName: 'Kalilunjar'},
      {desaId: '33.04.09.2007', desaName: 'Kendaga'},
      {desaId: '33.04.09.2008', desaName: 'Kesenet'},
      {desaId: '33.04.09.2009', desaName: 'Majatengah'},
      {desaId: '33.04.09.2010', desaName: 'Paseh'},
      {desaId: '33.04.09.2011', desaName: 'Pekandangan'},
      {desaId: '33.04.09.2012', desaName: 'Prendengan'},
      {desaId: '33.04.09.2013', desaName: 'Rejasari'},
      {desaId: '33.04.09.2014', desaName: 'Sigeblok'},
      {desaId: '33.04.09.2016', desaName: 'Sipedang'},
      {desaId: '33.04.09.2017', desaName: 'Sijeruk'},
    ],
  },
  {
    kecamatanId: '33.04.01',
    kecamatanName: 'Susukan',
    villages: [
      {desaId: '33.04.01.2001', desaName: 'Susukan'},
      {desaId: '33.04.01.2002', desaName: 'Berta'},
      {desaId: '33.04.01.2003', desaName: 'Brengkok'},
      {desaId: '33.04.01.2004', desaName: 'Derik'},
      {desaId: '33.04.01.2005', desaName: 'Dermasari'},
      {desaId: '33.04.01.2006', desaName: 'Gumelem Kulon'},
      {desaId: '33.04.01.2007', desaName: 'Gumelem Wetan'},
      {desaId: '33.04.01.2008', desaName: 'Karangjati'},
      {desaId: '33.04.01.2009', desaName: 'Karangsalam'},
      {desaId: '33.04.01.2010', desaName: 'Kedawung'},
      {desaId: '33.04.01.2011', desaName: 'Kemranggon'},
      {desaId: '33.04.01.2012', desaName: 'Pakikiran'},
      {desaId: '33.04.01.2013', desaName: 'Panerusan Kulon'},
      {desaId: '33.04.01.2014', desaName: 'Panerusan Wetan'},
      {desaId: '33.04.01.2015', desaName: 'Piasa Wetan'},
    ],
  },
  {
    kecamatanId: '33.04.02',
    kecamatanName: 'Purwareja Klampok',
    villages: [
      {desaId: '33.04.02.2001', desaName: 'Klampok'},
      {desaId: '33.04.02.2002', desaName: 'Purwareja'},
      {desaId: '33.04.02.2003', desaName: 'Kalilandak'},
      {desaId: '33.04.02.2004', desaName: 'Kalimandi'},
      {desaId: '33.04.02.2005', desaName: 'Kaliwinasuh'},
      {desaId: '33.04.02.2006', desaName: 'Kecitran'},
      {desaId: '33.04.02.2007', desaName: 'Pagak'},
      {desaId: '33.04.02.2008', desaName: 'Sirkandi'},
    ],
  },
  {
    kecamatanId: '33.04.03',
    kecamatanName: 'Mandiraja',
    villages: [
      {desaId: '33.04.03.2001', desaName: 'Mandiraja Kulon'},
      {desaId: '33.04.03.2002', desaName: 'Mandiraja Wetan'},
      {desaId: '33.04.03.2003', desaName: 'Banjengan'},
      {desaId: '33.04.03.2004', desaName: 'Blimbing'},
      {desaId: '33.04.03.2005', desaName: 'Candiwulan'},
      {desaId: '33.04.03.2006', desaName: 'Glempang'},
      {desaId: '33.04.03.2007', desaName: 'Jalatunda'},
      {desaId: '33.04.03.2008', desaName: 'Kaliwungu'},
      {desaId: '33.04.03.2009', desaName: 'Kebakalan'},
      {desaId: '33.04.03.2010', desaName: 'Kebanaran'},
      {desaId: '33.04.03.2011', desaName: 'Kertayasa'},
      {desaId: '33.04.03.2012', desaName: 'Panggisari'},
      {desaId: '33.04.03.2013', desaName: 'Purwasaba'},
      {desaId: '33.04.03.2014', desaName: 'Salamerta'},
      {desaId: '33.04.03.2015', desaName: 'Simbang'},
      {desaId: '33.04.03.2016', desaName: 'Somawangi'},
    ],
  },
  {
    kecamatanId: '33.04.04',
    kecamatanName: 'Purwanegara',
    villages: [
      {desaId: '33.04.04.2001', desaName: 'Purwanegara'},
      {desaId: '33.04.04.2002', desaName: 'Danaraja'},
      {desaId: '33.04.04.2003', desaName: 'Gumiwang'},
      {desaId: '33.04.04.2004', desaName: 'Kaliajir'},
      {desaId: '33.04.04.2005', desaName: 'Kalipelus'},
      {desaId: '33.04.04.2006', desaName: 'Kalitengah'},
      {desaId: '33.04.04.2007', desaName: 'Karanganyar'},
      {desaId: '33.04.04.2008', desaName: 'Kutawuluh'},
      {desaId: '33.04.04.2009', desaName: 'Merden'},
      {desaId: '33.04.04.2010', desaName: 'Mertasari'},
      {desaId: '33.04.04.2011', desaName: 'Parakan'},
      {desaId: '33.04.04.2012', desaName: 'Petir'},
      {desaId: '33.04.04.2013', desaName: 'Pucungbedug'},
    ],
  },
  {
    kecamatanId: '33.04.05',
    kecamatanName: 'Bawang',
    villages: [
      {desaId: '33.04.05.2001', desaName: 'Bawang'},
      {desaId: '33.04.05.2002', desaName: 'Bandingan'},
      {desaId: '33.04.05.2003', desaName: 'Binorong'},
      {desaId: '33.04.05.2004', desaName: 'Blambangan'},
      {desaId: '33.04.05.2005', desaName: 'Depok'},
      {desaId: '33.04.05.2006', desaName: 'Gemuruh'},
      {desaId: '33.04.05.2007', desaName: 'Joho'},
      {desaId: '33.04.05.2008', desaName: 'Kebondalem'},
      {desaId: '33.04.05.2009', desaName: 'Kutayasa'},
      {desaId: '33.04.05.2010', desaName: 'Majalengka'},
      {desaId: '33.04.05.2011', desaName: 'Mantrianom'},
      {desaId: '33.04.05.2012', desaName: 'Masaran'},
      {desaId: '33.04.05.2013', desaName: 'Pucang'},
      {desaId: '33.04.05.2014', desaName: 'Serang'},
      {desaId: '33.04.05.2015', desaName: 'Wanadri'},
      {desaId: '33.04.05.2016', desaName: 'Watuurip'},
      {desaId: '33.04.05.2017', desaName: 'Winong'},
      {desaId: '33.04.05.2018', desaName: 'Wiramastra'},
    ],
  },
  {
    kecamatanId: '33.04.06',
    kecamatanName: 'Banjarnegara',
    villages: [
      {desaId: '33.04.06.1001', desaName: 'Kutabanjarnegara', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1002', desaName: 'Argasoka', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1003', desaName: 'Karangtengah', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1004', desaName: 'Krandegan', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1005', desaName: 'Parakancanggah', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1006', desaName: 'Semampir', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1007', desaName: 'Semarang', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1008', desaName: 'Sokanandi', desaType: 'Kelurahan'},
      {desaId: '33.04.06.1009', desaName: 'Wangon', desaType: 'Kelurahan'},
      {desaId: '33.04.06.2010', desaName: 'Ampelsari'},
      {desaId: '33.04.06.2011', desaName: 'Cendana'},
      {desaId: '33.04.06.2012', desaName: 'Sokayasa'},
      {desaId: '33.04.06.2013', desaName: 'Tlagawera'},
    ],
  },
  {
    kecamatanId: '33.04.07',
    kecamatanName: 'Sigaluh',
    villages: [
      {desaId: '33.04.07.1015', desaName: 'Kalibenda', desaType: 'Kelurahan'},
      {desaId: '33.04.07.2001', desaName: 'Sigaluh'},
      {desaId: '33.04.07.2002', desaName: 'Bandingan'},
      {desaId: '33.04.07.2003', desaName: 'Bojanegara'},
      {desaId: '33.04.07.2004', desaName: 'Gembongan'},
      {desaId: '33.04.07.2005', desaName: 'Karangmangu'},
      {desaId: '33.04.07.2006', desaName: 'Kemiri'},
      {desaId: '33.04.07.2007', desaName: 'Panawaren'},
      {desaId: '33.04.07.2008', desaName: 'Prigi'},
      {desaId: '33.04.07.2009', desaName: 'Pringamba'},
      {desaId: '33.04.07.2010', desaName: 'Randegan'},
      {desaId: '33.04.07.2011', desaName: 'Sawal'},
      {desaId: '33.04.07.2012', desaName: 'Singomerto'},
      {desaId: '33.04.07.2013', desaName: 'Tunggara'},
      {desaId: '33.04.07.2014', desaName: 'Wanacipta'},
    ],
  },
  {
    kecamatanId: '33.04.08',
    kecamatanName: 'Madukara',
    villages: [
      {desaId: '33.04.08.1001', desaName: 'Kenteng', desaType: 'Kelurahan'},
      {desaId: '33.04.08.1002', desaName: 'Rejasa', desaType: 'Kelurahan'},
      {desaId: '33.04.08.2003', desaName: 'Madukara'},
      {desaId: '33.04.08.2004', desaName: 'Bantarwaru'},
      {desaId: '33.04.08.2005', desaName: 'Blitar'},
      {desaId: '33.04.08.2006', desaName: 'Clapar'},
      {desaId: '33.04.08.2007', desaName: 'Dawuhan'},
      {desaId: '33.04.08.2008', desaName: 'Gununggiana'},
      {desaId: '33.04.08.2009', desaName: 'Kaliurip'},
      {desaId: '33.04.08.2010', desaName: 'Karanganyar'},
      {desaId: '33.04.08.2011', desaName: 'Kutayasa'},
      {desaId: '33.04.08.2012', desaName: 'Limbangan'},
      {desaId: '33.04.08.2013', desaName: 'Pagelak'},
      {desaId: '33.04.08.2014', desaName: 'Pakelen'},
      {desaId: '33.04.08.2015', desaName: 'Pekauman'},
      {desaId: '33.04.08.2016', desaName: 'Penawangan'},
      {desaId: '33.04.08.2017', desaName: 'Petambakan'},
      {desaId: '33.04.08.2018', desaName: 'Rakitan'},
      {desaId: '33.04.08.2019', desaName: 'Sered'},
      {desaId: '33.04.08.2020', desaName: 'Talunamba'},
    ],
  },
  {
    kecamatanId: '33.04.10',
    kecamatanName: 'Wanadadi',
    villages: [
      {desaId: '33.04.10.2001', desaName: 'Wanadadi'},
      {desaId: '33.04.10.2002', desaName: 'Gumingsir'},
      {desaId: '33.04.10.2003', desaName: 'Kandangwangi'},
      {desaId: '33.04.10.2004', desaName: 'Karangjambe'},
      {desaId: '33.04.10.2005', desaName: 'Karangkemiri'},
      {desaId: '33.04.10.2006', desaName: 'Kasalib'},
      {desaId: '33.04.10.2007', desaName: 'Lemahjaya'},
      {desaId: '33.04.10.2008', desaName: 'Linggasari'},
      {desaId: '33.04.10.2009', desaName: 'Medayu'},
      {desaId: '33.04.10.2010', desaName: 'Tapen'},
      {desaId: '33.04.10.2011', desaName: 'Wanakarsa'},
    ],
  },
  {
    kecamatanId: '33.04.11',
    kecamatanName: 'Rakit',
    villages: [
      {desaId: '33.04.11.2001', desaName: 'Rakit'},
      {desaId: '33.04.11.2002', desaName: 'Adipasir'},
      {desaId: '33.04.11.2003', desaName: 'Badamita'},
      {desaId: '33.04.11.2004', desaName: 'Bandingan'},
      {desaId: '33.04.11.2005', desaName: 'Gelang'},
      {desaId: '33.04.11.2006', desaName: 'Kincang'},
      {desaId: '33.04.11.2007', desaName: 'Lengkong'},
      {desaId: '33.04.11.2008', desaName: 'Luwung'},
      {desaId: '33.04.11.2009', desaName: 'Pingit'},
      {desaId: '33.04.11.2010', desaName: 'Situwangi'},
      {desaId: '33.04.11.2011', desaName: 'Tanjunganom'},
    ],
  },
  {
    kecamatanId: '33.04.12',
    kecamatanName: 'Punggelan',
    villages: [
      {desaId: '33.04.12.2001', desaName: 'Punggelan'},
      {desaId: '33.04.12.2002', desaName: 'Badakarya'},
      {desaId: '33.04.12.2003', desaName: 'Bondolharjo'},
      {desaId: '33.04.12.2004', desaName: 'Danakerta'},
      {desaId: '33.04.12.2005', desaName: 'Jembangan'},
      {desaId: '33.04.12.2006', desaName: 'Karangsari'},
      {desaId: '33.04.12.2007', desaName: 'Kecepit'},
      {desaId: '33.04.12.2008', desaName: 'Klapa'},
      {desaId: '33.04.12.2009', desaName: 'Mlaya'},
      {desaId: '33.04.12.2010', desaName: 'Petuguran'},
      {desaId: '33.04.12.2011', desaName: 'Purwasana'},
      {desaId: '33.04.12.2012', desaName: 'Sambong'},
      {desaId: '33.04.12.2013', desaName: 'Sawangan'},
      {desaId: '33.04.12.2014', desaName: 'Sidarata'},
      {desaId: '33.04.12.2015', desaName: 'Tanjungtirta'},
      {desaId: '33.04.12.2016', desaName: 'Tlaga'},
      {desaId: '33.04.12.2017', desaName: 'Tribuana'},
    ],
  },
  {
    kecamatanId: '33.04.13',
    kecamatanName: 'Karangkobar',
    villages: [
      {desaId: '33.04.13.2001', desaName: 'Karangkobar'},
      {desaId: '33.04.13.2002', desaName: 'Ambal'},
      {desaId: '33.04.13.2003', desaName: 'Binangun'},
      {desaId: '33.04.13.2004', desaName: 'Gumelar'},
      {desaId: '33.04.13.2005', desaName: 'Jlegong'},
      {desaId: '33.04.13.2006', desaName: 'Karanggondang'},
      {desaId: '33.04.13.2007', desaName: 'Leksana'},
      {desaId: '33.04.13.2008', desaName: 'Pagerpelah'},
      {desaId: '33.04.13.2009', desaName: 'Pasuruhan'},
      {desaId: '33.04.13.2010', desaName: 'Paweden'},
      {desaId: '33.04.13.2011', desaName: 'Purwodadi'},
      {desaId: '33.04.13.2012', desaName: 'Sampang'},
      {desaId: '33.04.13.2013', desaName: 'Slatri'},
    ],
  },
  {
    kecamatanId: '33.04.14',
    kecamatanName: 'Pagentan',
    villages: [
      {desaId: '33.04.14.2001', desaName: 'Pagentan'},
      {desaId: '33.04.14.2002', desaName: 'Aribaya'},
      {desaId: '33.04.14.2003', desaName: 'Babadan'},
      {desaId: '33.04.14.2004', desaName: 'Gumingsir'},
      {desaId: '33.04.14.2005', desaName: 'Kalitlaga'},
      {desaId: '33.04.14.2006', desaName: 'Karangnangka'},
      {desaId: '33.04.14.2007', desaName: 'Karekan'},
      {desaId: '33.04.14.2008', desaName: 'Kasmaran'},
      {desaId: '33.04.14.2009', desaName: 'Kayuares'},
      {desaId: '33.04.14.2010', desaName: 'Larangan'},
      {desaId: '33.04.14.2011', desaName: 'Majasari'},
      {desaId: '33.04.14.2012', desaName: 'Metawana'},
      {desaId: '33.04.14.2013', desaName: 'Nagasari'},
      {desaId: '33.04.14.2014', desaName: 'Plumbungan'},
      {desaId: '33.04.14.2015', desaName: 'Sokaraja'},
      {desaId: '33.04.14.2016', desaName: 'Tegaljeruk'},
    ],
  },
  {
    kecamatanId: '33.04.15',
    kecamatanName: 'Pejawaran',
    villages: [
      {desaId: '33.04.15.2001', desaName: 'Pejawaran'},
      {desaId: '33.04.15.2002', desaName: 'Beji'},
      {desaId: '33.04.15.2003', desaName: 'Biting'},
      {desaId: '33.04.15.2004', desaName: 'Condong Campur'},
      {desaId: '33.04.15.2005', desaName: 'Darmayasa'},
      {desaId: '33.04.15.2006', desaName: 'Gembol'},
      {desaId: '33.04.15.2007', desaName: 'Giritirta'},
      {desaId: '33.04.15.2008', desaName: 'Grogol'},
      {desaId: '33.04.15.2009', desaName: 'Kalilunjar'},
      {desaId: '33.04.15.2010', desaName: 'Karangsari'},
      {desaId: '33.04.15.2011', desaName: 'Panusupan'},
      {desaId: '33.04.15.2012', desaName: 'Pegundungan'},
      {desaId: '33.04.15.2013', desaName: 'Ratamba'},
      {desaId: '33.04.15.2014', desaName: 'Sarwodadi'},
      {desaId: '33.04.15.2015', desaName: 'Semangkung'},
      {desaId: '33.04.15.2016', desaName: 'Sidengok'},
      {desaId: '33.04.15.2017', desaName: 'Tlahap'},
    ],
  },
  {
    kecamatanId: '33.04.16',
    kecamatanName: 'Batur',
    villages: [
      {desaId: '33.04.16.2001', desaName: 'Batur'},
      {desaId: '33.04.16.2002', desaName: 'Bakal'},
      {desaId: '33.04.16.2003', desaName: 'Dieng Kulon'},
      {desaId: '33.04.16.2004', desaName: 'Karangtengah'},
      {desaId: '33.04.16.2005', desaName: 'Kepakisan'},
      {desaId: '33.04.16.2006', desaName: 'Pasurenan'},
      {desaId: '33.04.16.2007', desaName: 'Pekasiran'},
      {desaId: '33.04.16.2008', desaName: 'Sumberejo'},
    ],
  },
  {
    kecamatanId: '33.04.17',
    kecamatanName: 'Wanayasa',
    villages: [
      {desaId: '33.04.17.2001', desaName: 'Wanayasa'},
      {desaId: '33.04.17.2002', desaName: 'Balun'},
      {desaId: '33.04.17.2003', desaName: 'Bantar'},
      {desaId: '33.04.17.2004', desaName: 'Dawuhan'},
      {desaId: '33.04.17.2005', desaName: 'Jatilawang'},
      {desaId: '33.04.17.2006', desaName: 'Karangtengah'},
      {desaId: '33.04.17.2007', desaName: 'Kasimpar'},
      {desaId: '33.04.17.2008', desaName: 'Kubang'},
      {desaId: '33.04.17.2009', desaName: 'Legoksayem'},
      {desaId: '33.04.17.2010', desaName: 'Pagergunung'},
      {desaId: '33.04.17.2011', desaName: 'Pandansari'},
      {desaId: '33.04.17.2012', desaName: 'Penanggungan'},
      {desaId: '33.04.17.2013', desaName: 'Pesantren'},
      {desaId: '33.04.17.2014', desaName: 'Susukan'},
      {desaId: '33.04.17.2015', desaName: 'Suwidak'},
      {desaId: '33.04.17.2016', desaName: 'Tempuran'},
      {desaId: '33.04.17.2017', desaName: 'Wanaraja'},
    ],
  },
  {
    kecamatanId: '33.04.18',
    kecamatanName: 'Kalibening',
    villages: [
      {desaId: '33.04.18.2001', desaName: 'Kalibening'},
      {desaId: '33.04.18.2002', desaName: 'Asinan'},
      {desaId: '33.04.18.2003', desaName: 'Bedana'},
      {desaId: '33.04.18.2004', desaName: 'Gununglangit'},
      {desaId: '33.04.18.2005', desaName: 'Kalibombong'},
      {desaId: '33.04.18.2006', desaName: 'Kalisat Kidul'},
      {desaId: '33.04.18.2007', desaName: 'Karang Anyar'},
      {desaId: '33.04.18.2008', desaName: 'Kasinoman'},
      {desaId: '33.04.18.2009', desaName: 'Kertasari'},
      {desaId: '33.04.18.2010', desaName: 'Majatengah'},
      {desaId: '33.04.18.2011', desaName: 'Plorengan'},
      {desaId: '33.04.18.2012', desaName: 'Sembawa'},
      {desaId: '33.04.18.2013', desaName: 'Sidakangen'},
      {desaId: '33.04.18.2014', desaName: 'Sikumpul'},
      {desaId: '33.04.18.2015', desaName: 'Sirukem'},
      {desaId: '33.04.18.2016', desaName: 'Sirukun'},
    ],
  },
  {
    kecamatanId: '33.04.19',
    kecamatanName: 'Pandanarum',
    villages: [
      {desaId: '33.04.19.2001', desaName: 'Pandanarum'},
      {desaId: '33.04.19.2002', desaName: 'Beji'},
      {desaId: '33.04.19.2003', desaName: 'Lawen'},
      {desaId: '33.04.19.2004', desaName: 'Pasegeran'},
      {desaId: '33.04.19.2005', desaName: 'Pingit Lor'},
      {desaId: '33.04.19.2006', desaName: 'Pringamba'},
      {desaId: '33.04.19.2007', desaName: 'Sinduaji'},
      {desaId: '33.04.19.2008', desaName: 'Sirongge'},
    ],
  },
  {
    kecamatanId: '33.04.20',
    kecamatanName: 'Pagedongan',
    villages: [
      {desaId: '33.04.20.2001', desaName: 'Pagedongan'},
      {desaId: '33.04.20.2002', desaName: 'Duren'},
      {desaId: '33.04.20.2003', desaName: 'Gentansari'},
      {desaId: '33.04.20.2004', desaName: 'Gunungjati'},
      {desaId: '33.04.20.2005', desaName: 'Kebutuhduwur'},
      {desaId: '33.04.20.2006', desaName: 'Kebutuhjurang'},
      {desaId: '33.04.20.2007', desaName: 'Lebakwangi'},
      {desaId: '33.04.20.2008', desaName: 'Pesangkalan'},
      {desaId: '33.04.20.2009', desaName: 'Twelagiri'},
    ],
  },
];

export const BANJARNEGARA_KECAMATAN_GROUPS: BanjarnegaraKecamatanGroup[] =
  RAW_KECAMATAN_DESA.map((group) => ({
    kecamatanId: group.kecamatanId,
    kecamatanName: group.kecamatanName,
    villages: group.villages.map((v) => ({
      kecamatanId: group.kecamatanId,
      kecamatanName: group.kecamatanName,
      desaId: v.desaId,
      desaName: v.desaName,
      desaType: v.desaType || 'Desa',
    })),
  }));

export const BANJARNEGARA_VILLAGES: BanjarnegaraDesaEntry[] =
  BANJARNEGARA_KECAMATAN_GROUPS.flatMap((g) => g.villages);

export function getKecamatanList(): Array<{kecamatanId: string; kecamatanName: string}> {
  return BANJARNEGARA_KECAMATAN_GROUPS.map((g) => ({
    kecamatanId: g.kecamatanId,
    kecamatanName: g.kecamatanName,
  }));
}

function normalizeKecAlias(name: string): string {
  const clean = name.trim().toLowerCase().replace(/^(kecamatan|kec\.?)\s+/i, '');
  if (clean === 'purworejo klampok') return 'purwareja klampok';
  return clean;
}

export function getVillagesByKecamatan(kecamatanName: string): BanjarnegaraDesaEntry[] {
  const clean = normalizeKecAlias(kecamatanName);
  const found = BANJARNEGARA_KECAMATAN_GROUPS.find(
    (g) => g.kecamatanName.toLowerCase() === clean,
  );
  return found ? found.villages : [];
}

export function findBanjarnegaraVillage(
  kecamatanName: string,
  desaName: string,
): BanjarnegaraDesaEntry | undefined {
  const kec = normalizeKecAlias(kecamatanName);
  const des = desaName
    .trim()
    .toLowerCase()
    .replace(/^(desa|kelurahan|kel\.?)\s+/i, '');
  return BANJARNEGARA_VILLAGES.find(
    (v) => v.kecamatanName.toLowerCase() === kec && v.desaName.toLowerCase() === des,
  );
}

const LABOR_FORCE_TO_POP_RATIO =
  BANJARNEGARA_MACRO_STATS.angkatanKerja / BANJARNEGARA_MACRO_STATS.totalPenduduk;
const TPT_RATIO = BANJARNEGARA_MACRO_STATS.tptPct / 100;

export const BANJARNEGARA_KECAMATAN_BPS: Record<string, KecamatanBpsBaseline> =
  Object.fromEntries(
    BANJARNEGARA_KECAMATAN_GROUPS.map((g) => {
      const pop = BPS_RAW_KECAMATAN_POPULATION[g.kecamatanId] || 45000;
      const estLaborForce = Math.round(pop * LABOR_FORCE_TO_POP_RATIO);
      const estUnemployed = Math.round(estLaborForce * TPT_RATIO);
      const estWorking = Math.max(0, estLaborForce - estUnemployed);
      return [
        g.kecamatanId,
        {
          kecamatanId: g.kecamatanId,
          kecamatanName: g.kecamatanName,
          population: pop,
          estLaborForce,
          estWorking,
          estUnemployed,
        },
      ];
    }),
  );


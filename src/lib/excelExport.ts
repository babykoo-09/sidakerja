import ExcelJS from 'exceljs';
import type {VillageReport, WorkerProfile} from '../types/gawe';
import {formatShortDateId, toLocalIsoDate} from './utils';

interface ExcelExportMeta {
  scopeLabel?: string;
  kecamatan?: string;
  desa?: string;
  filterNote?: string;
}

const FONT_NAME = 'Calibri';

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: {style: 'thin', color: {argb: 'FFD1D5DB'}},
  left: {style: 'thin', color: {argb: 'FFD1D5DB'}},
  bottom: {style: 'thin', color: {argb: 'FFD1D5DB'}},
  right: {style: 'thin', color: {argb: 'FFD1D5DB'}},
};

const BORDER_HEADER: Partial<ExcelJS.Borders> = {
  top: {style: 'thin', color: {argb: 'FF1E40AF'}},
  left: {style: 'thin', color: {argb: 'FF3B82F6'}},
  bottom: {style: 'medium', color: {argb: 'FF1E3A8A'}},
  right: {style: 'thin', color: {argb: 'FF3B82F6'}},
};

function makeSlug(label?: string): string {
  return label
    ? label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : 'kabupaten-banjarnegara';
}

function sanitizeExcelText(val: string | number | boolean | undefined | null): string {
  const raw = String(val ?? '').trim();
  if (!raw) return '-';
  // Guard against spreadsheet formula execution when untrusted user text starts with = + - @
  if (/^[=+\-@\t\r]/.test(raw) && !/^-\s*$/.test(raw)) {
    return `'${raw}`;
  }
  return raw;
}

async function downloadWorkbook(workbook: ExcelJS.Workbook, filename: string): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function applyOfficialBanner(
  sheet: ExcelJS.Worksheet,
  lastColLetter: string,
  title: string,
  subtitle: string,
): void {
  sheet.mergeCells(`A1:${lastColLetter}1`);
  sheet.mergeCells(`A2:${lastColLetter}2`);
  sheet.mergeCells(`A3:${lastColLetter}3`);

  const r1 = sheet.getCell('A1');
  r1.value = 'PEMERINTAH KABUPATEN BANJARNEGARA · PORTAL SIDAKERJA';
  r1.font = {name: FONT_NAME, size: 13, bold: true, color: {argb: 'FFFFFFFF'}};
  r1.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF0F294A'}};
  r1.alignment = {vertical: 'middle', horizontal: 'left', indent: 1};
  sheet.getRow(1).height = 26;

  const r2 = sheet.getCell('A2');
  r2.value = title;
  r2.font = {name: FONT_NAME, size: 11, bold: true, color: {argb: 'FFDBEAFE'}};
  r2.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF163A66'}};
  r2.alignment = {vertical: 'middle', horizontal: 'left', indent: 1};
  sheet.getRow(2).height = 21;

  const r3 = sheet.getCell('A3');
  r3.value = subtitle;
  r3.font = {name: FONT_NAME, size: 9.5, italic: true, color: {argb: 'FFBFDBFE'}};
  r3.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF1E4473'}};
  r3.alignment = {vertical: 'middle', horizontal: 'left', indent: 1};
  sheet.getRow(3).height = 18;
}

function styleInfoCellPair(
  sheet: ExcelJS.Worksheet,
  rowIdx: number,
  labelCol: string,
  valRangeStart: string,
  valRangeEnd: string,
  label: string,
  value: string | number,
): void {
  if (valRangeStart !== valRangeEnd) {
    sheet.mergeCells(`${valRangeStart}${rowIdx}:${valRangeEnd}${rowIdx}`);
  }
  const lCell = sheet.getCell(`${labelCol}${rowIdx}`);
  lCell.value = label;
  lCell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF334155'}};
  lCell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFF1F5F9'}};
  lCell.alignment = {vertical: 'middle', horizontal: 'left', indent: 1};
  lCell.border = BORDER_THIN;

  const startCode = valRangeStart.charCodeAt(0);
  const endCode = valRangeEnd.charCodeAt(0);
  for (let c = startCode; c <= endCode; c += 1) {
    const colLetter = String.fromCharCode(c);
    const vCell = sheet.getCell(`${colLetter}${rowIdx}`);
    if (c === startCode) {
      vCell.value = value;
    }
    vCell.font = {name: FONT_NAME, size: 10, bold: false, color: {argb: 'FF0F172A'}};
    vCell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFFFFFF'}};
    vCell.alignment = {vertical: 'middle', horizontal: 'left', indent: 1};
    vCell.border = BORDER_THIN;
  }
}

export async function exportVillageReportExcel(
  workers: WorkerProfile[],
  villageLabel?: string,
  meta?: ExcelExportMeta,
): Promise<void> {
  const todayIso = toLocalIsoDate(new Date());
  const scopeText =
    meta?.scopeLabel ||
    (meta?.desa && meta?.kecamatan
      ? `Desa ${meta.desa}, Kec. ${meta.kecamatan}`
      : villageLabel || 'Kabupaten Banjarnegara');

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SIDAKERJA Kabupaten Banjarnegara';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet('Data Warga & Mitra', {
    views: [{state: 'frozen', ySplit: 9}],
    pageSetup: {orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1},
  });

  const colWidths = [
    6, // No
    24, // Nama
    21, // Peran
    22, // Status Kerja Saat Ini
    18, // Kecamatan
    18, // Desa
    19, // Dusun
    15, // RT/RW
    32, // Alamat
    32, // Keahlian
    14, // Sistem Kerja
    18, // Estimasi Upah
    22, // Jenis Usaha
    28, // Alamat Usaha
    22, // Status Ketenagakerjaan
    20, // Verifikasi
    14, // Selesai
    11, // Jempol
    24, // Senior
  ];
  colWidths.forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });

  applyOfficialBanner(
    sheet,
    'S',
    'LAPORAN DATA KETENAGAKERJAAN WARGA & MITRA USAHA',
    'Sistem Informasi & Data Ketenagakerjaan Desa (SIDAKERJA) — Template Resmi Siap Cetak & Olah',
  );

  const readyCount = workers.filter(
    (w) => w.accountIntent !== 'pencari_tenaga' && w.availabilityStatus === 'SIAP KERJA',
  ).length;
  const workingCount = workers.filter(
    (w) => w.accountIntent !== 'pencari_tenaga' && w.availabilityStatus === 'SEDANG BEKERJA',
  ).length;
  const mitraCount = workers.filter((w) => w.accountIntent === 'pencari_tenaga').length;
  const pendingCount = workers.filter(
    (w) => w.verificationStatus === 'Menunggu Verifikasi',
  ).length;

  sheet.getRow(4).height = 8;
  sheet.getRow(5).height = 20;
  sheet.getRow(6).height = 20;
  sheet.getRow(7).height = 20;
  sheet.getRow(8).height = 10;

  styleInfoCellPair(sheet, 5, 'B', 'C', 'G', 'Wilayah Cakupan', scopeText);
  styleInfoCellPair(
    sheet,
    6,
    'B',
    'C',
    'G',
    'Tanggal Ekspor',
    `${formatShortDateId(todayIso)} (${todayIso})`,
  );
  styleInfoCellPair(
    sheet,
    7,
    'B',
    'C',
    'G',
    'Keterangan Filter',
    meta?.filterNote || 'Seluruh profil terdata pada cakupan wilayah',
  );

  styleInfoCellPair(
    sheet,
    5,
    'I',
    'J',
    'N',
    'Total Data',
    `${workers.length} profil (${mitraCount} Mitra Usaha)`,
  );
  styleInfoCellPair(
    sheet,
    6,
    'I',
    'J',
    'N',
    'Status Warga',
    `${readyCount} Siap Kerja · ${workingCount} Sedang Bekerja`,
  );
  styleInfoCellPair(
    sheet,
    7,
    'I',
    'J',
    'N',
    'Antrean Verifikasi',
    `${pendingCount} akun menunggu verifikasi`,
  );

  const headers = [
    'No',
    'Nama Warga / Mitra',
    'Peran Akun',
    'Status Kerja Saat Ini',
    'Kecamatan',
    'Desa / Kel.',
    'Dusun',
    'RT / RW',
    'Alamat Lengkap',
    'Keahlian / Pekerjaan Dibutuhkan',
    'Sistem Kerja',
    'Estimasi Upah',
    'Jenis Usaha Mitra',
    'Alamat Tempat Usaha',
    'Status Ketenagakerjaan',
    'Status Verifikasi',
    'Pekerjaan Selesai',
    'Jempol',
    'Bantuan Senior',
  ];

  const headerRow = sheet.getRow(9);
  headerRow.height = 30;
  headers.forEach((title, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = title;
    cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FFFFFFFF'}};
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF1D4ED8'}};
    cell.alignment = {
      vertical: 'middle',
      horizontal: idx === 0 || idx === 11 || idx === 16 || idx === 17 ? 'center' : 'left',
      wrapText: true,
    };
    cell.border = BORDER_HEADER;
  });

  sheet.autoFilter = {
    from: {row: 9, column: 1},
    to: {row: Math.max(9, 9 + workers.length), column: headers.length},
  };

  workers.forEach((w, idx) => {
    const isMitra = w.accountIntent === 'pencari_tenaga';
    const rowNumber = 10 + idx;
    const row = sheet.getRow(rowNumber);
    const zebraFill = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';

    const employmentLabel = isMitra
      ? 'Mitra Aktif'
      : w.availabilityStatus === 'SEDANG BEKERJA'
        ? 'Sedang Bekerja'
        : 'Siap Kerja';

    const rowValues: Array<string | number> = [
      idx + 1,
      sanitizeExcelText(w.fullName),
      isMitra ? 'Mitra Usaha' : 'Pencari Kerja / Pekerja',
      sanitizeExcelText(
        w.occupationCategory ||
          (isMitra
            ? 'Wiraswasta'
            : w.availabilityStatus === 'SIAP KERJA'
              ? 'Belum/Tidak Bekerja'
              : 'Buruh Harian Lepas'),
      ),
      sanitizeExcelText(w.kecamatan || '-'),
      sanitizeExcelText(w.desa || '-'),
      sanitizeExcelText(w.dusun),
      sanitizeExcelText(w.rtRw),
      sanitizeExcelText(w.fullAddress || '-'),
      sanitizeExcelText(
        isMitra ? w.neededJobTitle || '-' : w.skills.join(', ') || '-',
      ),
      sanitizeExcelText(w.wagePreference),
      Number(w.expectedWage) || 0,
      sanitizeExcelText(isMitra ? w.businessType || '-' : '-'),
      sanitizeExcelText(isMitra ? w.businessAddress || '-' : '-'),
      employmentLabel,
      w.verificationStatus,
      Number(w.completedJobsCount) || 0,
      Number(w.thumbsUpCount) || 0,
      w.isAssistedSenior ? sanitizeExcelText(`Ya (${w.companionLabel})`) : 'Tidak',
    ];

    let maxLineChars = 18;
    rowValues.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = {name: FONT_NAME, size: 10, color: {argb: 'FF0F172A'}};
      cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: zebraFill}};
      cell.border = BORDER_THIN;
      cell.alignment = {
        vertical: 'middle',
        horizontal:
          colIdx === 0 || colIdx === 16 || colIdx === 17
            ? 'center'
            : colIdx === 11
              ? 'right'
              : 'left',
        wrapText: true,
      };

      if (colIdx === 11) {
        cell.numFmt = '"Rp "#,##0';
        cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF0F172A'}};
      }

      if (colIdx === 14) {
        if (isMitra) {
          cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF15803D'}};
        } else if (w.availabilityStatus === 'SEDANG BEKERJA') {
          cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FFB45309'}};
        } else {
          cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF1D4ED8'}};
        }
      }

      if (colIdx === 15) {
        if (w.verificationStatus === 'Terverifikasi') {
          cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF15803D'}};
          cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFECFDF3'}};
        } else if (w.verificationStatus === 'Menunggu Verifikasi') {
          cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FFB45309'}};
          cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFFFBEB'}};
        } else {
          cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FFB91C1C'}};
          cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFEF2F2'}};
        }
      }

      if (typeof val === 'string') {
        maxLineChars = Math.max(maxLineChars, val.length);
      }
    });

    row.height = maxLineChars > 55 ? 36 : maxLineChars > 32 ? 28 : 22;
  });

  // Footer Summary Row
  const footerRowIdx = 10 + workers.length;
  const footerRow = sheet.getRow(footerRowIdx);
  footerRow.height = 24;
  sheet.mergeCells(`A${footerRowIdx}:K${footerRowIdx}`);
  const summaryLabel = sheet.getCell(`A${footerRowIdx}`);
  summaryLabel.value = `TOTAL REKAPITULASI (${workers.length} PROFIL TERDATA)`;
  summaryLabel.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF0F294A'}};
  summaryLabel.alignment = {vertical: 'middle', horizontal: 'right'};

  for (let c = 1; c <= headers.length; c += 1) {
    const cell = footerRow.getCell(c);
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFEFF6FF'}};
    cell.border = {
      top: {style: 'medium', color: {argb: 'FF1D4ED8'}},
      bottom: {style: 'thin', color: {argb: 'FF93C5FD'}},
      left: {style: 'thin', color: {argb: 'FFCBD5E1'}},
      right: {style: 'thin', color: {argb: 'FFCBD5E1'}},
    };
  }

  const avgWage =
    workers.length > 0
      ? Math.round(
          workers.reduce((acc, item) => acc + (Number(item.expectedWage) || 0), 0) /
            workers.length,
        )
      : 0;
  const avgWageCell = footerRow.getCell(12);
  avgWageCell.value = avgWage;
  avgWageCell.numFmt = '"Rata2 Rp "#,##0';
  avgWageCell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF0F294A'}};
  avgWageCell.alignment = {vertical: 'middle', horizontal: 'right'};

  const totalCompletedCell = footerRow.getCell(17);
  totalCompletedCell.value = workers.reduce(
    (sum, item) => sum + (Number(item.completedJobsCount) || 0),
    0,
  );
  totalCompletedCell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF0F294A'}};
  totalCompletedCell.alignment = {vertical: 'middle', horizontal: 'center'};

  const totalThumbsCell = footerRow.getCell(18);
  totalThumbsCell.value = workers.reduce(
    (sum, item) => sum + (Number(item.thumbsUpCount) || 0),
    0,
  );
  totalThumbsCell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF0F294A'}};
  totalThumbsCell.alignment = {vertical: 'middle', horizontal: 'center'};

  // Sheet 2: Ringkasan Statistik
  const summarySheet = workbook.addWorksheet('Ringkasan Wilayah', {
    pageSetup: {orientation: 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1},
  });
  [8, 34, 18, 22, 24].forEach((w, idx) => {
    summarySheet.getColumn(idx + 1).width = w;
  });

  applyOfficialBanner(
    summarySheet,
    'E',
    `RINGKASAN REKAPITULASI · ${scopeText.toUpperCase()}`,
    `Diekspor pada ${formatShortDateId(todayIso)} melalui SIDAKERJA`,
  );

  summarySheet.getRow(4).height = 10;
  const summaryHeaders = ['No', 'Indikator Ketenagakerjaan', 'Jumlah', 'Persentase', 'Keterangan'];
  const sHeaderRow = summarySheet.getRow(5);
  sHeaderRow.height = 26;
  summaryHeaders.forEach((h, idx) => {
    const cell = sHeaderRow.getCell(idx + 1);
    cell.value = h;
    cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FFFFFFFF'}};
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF1D4ED8'}};
    cell.alignment = {
      vertical: 'middle',
      horizontal: idx === 0 || idx === 2 || idx === 3 ? 'center' : 'left',
    };
    cell.border = BORDER_HEADER;
  });

  const totalAll = workers.length;
  const citizenTotal = readyCount + workingCount;
  const summaryRows: Array<[number, string, number, number, string]> = [
    [1, 'Total Profil Terdata (Warga + Mitra)', totalAll, 1, scopeText],
    [
      2,
      'Warga Pencari Kerja (Siap Kerja)',
      readyCount,
      totalAll > 0 ? readyCount / totalAll : 0,
      'Tersedia untuk penempatan kerja',
    ],
    [
      3,
      'Warga Aktif Bekerja',
      workingCount,
      totalAll > 0 ? workingCount / totalAll : 0,
      citizenTotal > 0
        ? `Serapan warga: ${Math.round((workingCount / citizenTotal) * 100)}%`
        : 'Belum ada warga terdata',
    ],
    [
      4,
      'Mitra Usaha / Pemberi Kerja',
      mitraCount,
      totalAll > 0 ? mitraCount / totalAll : 0,
      'Pelaku usaha lokal terhubung',
    ],
    [
      5,
      'Terverifikasi Resmi',
      workers.filter((w) => w.verificationStatus === 'Terverifikasi').length,
      totalAll > 0
        ? workers.filter((w) => w.verificationStatus === 'Terverifikasi').length / totalAll
        : 0,
      'Sudah disetujui Admin / Superadmin',
    ],
    [
      6,
      'Menunggu Verifikasi',
      pendingCount,
      totalAll > 0 ? pendingCount / totalAll : 0,
      'Antrean verifikasi pendaftar baru',
    ],
  ];

  summaryRows.forEach((item, idx) => {
    const r = summarySheet.getRow(6 + idx);
    r.height = 22;
    const zebra = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
    item.forEach((val, colIdx) => {
      const cell = r.getCell(colIdx + 1);
      cell.value = val;
      cell.font = {name: FONT_NAME, size: 10, color: {argb: 'FF0F172A'}};
      cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: zebra}};
      cell.border = BORDER_THIN;
      cell.alignment = {
        vertical: 'middle',
        horizontal:
          colIdx === 0 ? 'center' : colIdx === 2 || colIdx === 3 ? 'right' : 'left',
      };
      if (colIdx === 2) cell.numFmt = '#,##0';
      if (colIdx === 3) cell.numFmt = '0.0%';
    });
  });

  const slug = makeSlug(villageLabel || scopeText);
  await downloadWorkbook(workbook, `SIDAKERJA-${slug}-${todayIso}.xlsx`);
}

export async function exportPeriodicReportsExcel(
  reports: VillageReport[],
  villageLabel?: string,
  meta?: ExcelExportMeta,
): Promise<void> {
  const todayIso = toLocalIsoDate(new Date());
  const scopeText =
    meta?.scopeLabel ||
    (meta?.desa && meta?.kecamatan
      ? `Desa ${meta.desa}, Kec. ${meta.kecamatan}`
      : villageLabel || 'Desa');

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SIDAKERJA Kabupaten Banjarnegara';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet('Arsip Laporan Berkala', {
    views: [{state: 'frozen', ySplit: 8}],
    pageSetup: {orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1},
  });

  const colWidths = [
    6, // No
    18, // Tanggal
    14, // Periode
    22, // Label Periode
    18, // Kecamatan
    18, // Desa
    24, // Pelapor
    13, // Total Warga
    13, // Siap Kerja
    15, // Sedang Bekerja
    14, // Serapan %
    15, // Lowongan Aktif
    16, // Pekerjaan Selesai
    42, // Catatan Evaluasi
  ];
  colWidths.forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });

  applyOfficialBanner(
    sheet,
    'N',
    'ARSIP LAPORAN BERKALA KETENAGAKERJAAN DESA',
    'Catatan Evaluasi Berkala Pemerintah Desa — SIDAKERJA Kabupaten Banjarnegara',
  );

  sheet.getRow(4).height = 8;
  sheet.getRow(5).height = 20;
  sheet.getRow(6).height = 20;
  sheet.getRow(7).height = 10;

  styleInfoCellPair(sheet, 5, 'B', 'C', 'F', 'Wilayah Desa', scopeText);
  styleInfoCellPair(
    sheet,
    6,
    'B',
    'C',
    'F',
    'Tanggal Ekspor',
    `${formatShortDateId(todayIso)} (${todayIso})`,
  );
  styleInfoCellPair(
    sheet,
    5,
    'H',
    'I',
    'M',
    'Total Laporan',
    `${reports.length} catatan berkala`,
  );
  styleInfoCellPair(
    sheet,
    6,
    'H',
    'I',
    'M',
    'Filter Aktif',
    meta?.filterNote || 'Semua periode & tanggal',
  );

  const headers = [
    'No',
    'Tanggal Laporan',
    'Periode',
    'Label Periode',
    'Kecamatan',
    'Desa / Kel.',
    'Admin Pelapor',
    'Total Warga',
    'Siap Kerja',
    'Sedang Bekerja',
    'Serapan (%)',
    'Lowongan Aktif',
    'Selesai',
    'Catatan Evaluasi',
  ];

  const headerRow = sheet.getRow(8);
  headerRow.height = 30;
  headers.forEach((title, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = title;
    cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FFFFFFFF'}};
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FF1D4ED8'}};
    cell.alignment = {
      vertical: 'middle',
      horizontal: idx === 0 || (idx >= 7 && idx <= 12) ? 'center' : 'left',
      wrapText: true,
    };
    cell.border = BORDER_HEADER;
  });

  sheet.autoFilter = {
    from: {row: 8, column: 1},
    to: {row: Math.max(8, 8 + reports.length), column: headers.length},
  };

  reports.forEach((rep, idx) => {
    const ratio = rep.totalWorkers > 0 ? rep.workingWorkers / rep.totalWorkers : 0;
    const row = sheet.getRow(9 + idx);
    const zebraFill = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
    const noteText = sanitizeExcelText(rep.notes || '-');

    const rowValues: Array<string | number> = [
      idx + 1,
      rep.createdAtIso ? formatShortDateId(rep.createdAtIso) : '-',
      rep.periodType,
      sanitizeExcelText(rep.periodLabel),
      sanitizeExcelText(rep.kecamatan),
      sanitizeExcelText(rep.desa),
      sanitizeExcelText(rep.adminName),
      Number(rep.totalWorkers) || 0,
      Number(rep.readyWorkers) || 0,
      Number(rep.workingWorkers) || 0,
      ratio,
      Number(rep.openJobs) || 0,
      Number(rep.completedJobs) || 0,
      noteText,
    ];

    rowValues.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = {name: FONT_NAME, size: 10, color: {argb: 'FF0F172A'}};
      cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: zebraFill}};
      cell.border = BORDER_THIN;
      cell.alignment = {
        vertical: 'middle',
        horizontal:
          colIdx === 0 || (colIdx >= 7 && colIdx <= 12) ? 'center' : 'left',
        wrapText: true,
      };
      if (colIdx >= 7 && colIdx <= 12 && colIdx !== 10) {
        cell.numFmt = '#,##0';
      }
      if (colIdx === 10) {
        cell.numFmt = '0.0%';
        cell.font = {name: FONT_NAME, size: 10, bold: true, color: {argb: 'FF15803D'}};
      }
    });

    row.height = noteText.length > 90 ? 44 : noteText.length > 45 ? 32 : 24;
  });

  const slug = makeSlug(villageLabel || scopeText);
  await downloadWorkbook(workbook, `SIDAKERJA-Laporan-Berkala-${slug}-${todayIso}.xlsx`);
}

/**
 * Google Apps Script Backend - Kamera Kasir KPS Sampah SPBU
 * Menerima kiriman batch 1 Struk Pertamina + Banyak Bon Pemda dari Web App Vercel
 * dan menyimpannya ke 4 tab Google Sheets secara otomatis.
 *
 * Cara Deploy:
 * 1. Buka Google Sheets laporan KPS Sampah -> Ekstensi -> Apps Script
 * 2. Tempel kode ini lalu klik Terapkan (Deploy) -> Deployment Baru -> Aplikasi Web
 * 3. Jalankan sebagai: Saya (Me) | Yang memiliki akses: Siapa saja (Anyone)
 * 4. Salin URL Web App dan tempel di menu Pengaturan Web App Vercel.
 */

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    var sheetGrup = getOrCreateSheet(ss, 'Grup_Struk', [
      'ID Struk', 'Waktu', 'Nopol (Struk)', 'Armada', 'Produk BBM',
      'Jumlah Bon', 'Total Liter Bon', 'Liter Struk SPBU', 'Selisih (L)',
      'Harga/Liter', 'Total Rupiah', 'Daftar No. Bon (6-Digit)'
    ]);

    var sheetTruk = getOrCreateSheet(ss, 'Truk_Sampah', [
      'No', 'Tanggal', 'ID Struk', 'No. Bon (6-Digit)', 'Warna Bon',
      'Nopol', 'Produk', 'Volume (L)', 'Harga/Liter', 'Jumlah (Rp)'
    ]);

    var sheetPickup = getOrCreateSheet(ss, 'Pick_Up', [
      'No', 'Tanggal', 'ID Struk', 'No. Bon (6-Digit)', 'Warna Bon',
      'Nopol', 'Produk', 'Volume (L)', 'Harga/Liter', 'Jumlah (Rp)'
    ]);

    var struk = payload.struk;
    if (!struk || !struk.bons) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Payload kosong' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var bonListStr = struk.bons.map(function(b) { return "'" + b.noBon; }).join(', ');

    // 1. Simpan ringkasan per Struk Pertamina
    sheetGrup.appendRow([
      struk.id,
      struk.waktu,
      struk.nopol,
      struk.armada,
      struk.produk,
      struk.bons.length,
      struk.totalLiterBon,
      struk.literStruk,
      struk.selisih,
      struk.hargaPerLiter,
      struk.totalRupiah,
      bonListStr
    ]);

    // 2. Simpan rincian per lembar Bon ke tab Truk_Sampah atau Pick_Up
    struk.bons.forEach(function(b) {
      var targetSheet = (b.armada === 'Truk Sampah') ? sheetTruk : sheetPickup;
      var nextNo = Math.max(1, targetSheet.getLastRow());
      var rowIdx = targetSheet.getLastRow() + 1;

      targetSheet.appendRow([
        nextNo,
        struk.tanggal || struk.waktu,
        struk.id,
        "'" + b.noBon, // Tanda petik menjaga 6 digit nol depan tetap utuh
        b.warna,
        struk.nopol,
        struk.produk,
        b.liter,
        struk.hargaPerLiter,
        '=ROUND(H' + rowIdx + '*I' + rowIdx + ', 0)'
      ]);
    });

    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      message: 'Berhasil menyimpan ' + struk.id + ' (' + struk.bons.length + ' bon)'
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#d9ead3');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

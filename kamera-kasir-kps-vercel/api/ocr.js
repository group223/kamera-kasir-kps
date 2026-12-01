export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const serverApiKey = process.env.GEMINI_API_KEY || '';
  const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  // Health check endpoint so frontend knows if server GEMINI_API_KEY is active
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      configured: Boolean(serverApiKey),
      model: modelName
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { imageBase64, mode, clientApiKey } = req.body || {};
    const apiKey = (clientApiKey && clientApiKey.trim()) || serverApiKey;

    if (!apiKey) {
      return res.status(400).json({
        error: 'MISSING_API_KEY',
        message: 'GEMINI_API_KEY belum diatur di Vercel Environment Variables maupun di Pengaturan aplikasi.'
      });
    }

    if (!imageBase64) {
      return res.status(400).json({ error: 'MISSING_IMAGE', message: 'Data gambar kosong.' });
    }

    // Strip data URI prefix if present
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const promptBon = `Kamu adalah sistem OCR kasir SPBU Pertamina di Banjarmasin untuk memindai "Bon BBM Pemda / Dinas Lingkungan Hidup (KPS Sampah)".
Analisa foto bon kertas ini dan keluarkan HANYA JSON valid dengan format persis berikut:
{
  "no_bon": "string 6 digit angka dengan nol di depan, contoh: 001451",
  "warna": "KUNING atau MERAH atau PUTIH",
  "nopol_bon": "string plat nomor jika tertulis di bon, contoh: DA 8142 PH, atau string kosong jika tidak ada",
  "catatan": "singkat jika ada teks buram"
}

Aturan ketat:
1. Nomor bon wajib tepat 6 digit angka (pad dengan nol di depan jika terbaca kurang dari 6 digit, misal 1451 -> 001451). Koreksi karakter stempel/cetakan yang mirip angka: O->0, I/l->1, S->5, B->8.
2. Deteksi warna kertas bon:
   - KUNING = kertas bernuansa kuning/oranye muda (untuk Truk Sampah / Dexlite 15 Liter)
   - MERAH = kertas bernuansa merah muda/pink (untuk Pick Up / Pertamax 10 Liter)
   - PUTIH = kertas bernuansa putih/abu terang (untuk Pick Up / Pertamax 10 Liter)
3. Jika plat nomor tidak tertulis jelas di bon, isi "nopol_bon" dengan "".`;

    const promptStruk = `Kamu adalah sistem OCR kasir SPBU Pertamina di Banjarmasin untuk memindai "Struk Transaksi Dispenser SPBU Pertamina".
Analisa foto struk thermal ini dan keluarkan HANYA JSON valid dengan format persis berikut:
{
  "nopol": "string plat nomor kendaraan format DA XXXX XX, contoh: DA 8142 PH",
  "produk": "DEXLITE atau PERTAMAX",
  "liter": 45.0,
  "harga_per_liter": 24200,
  "total_rupiah": 1089000,
  "no_transaksi": "nomor transaksi/struk jika terlihat atau string kosong"
}

Aturan ketat:
1. Plat nomor di Kalimantan Selatan diawali huruf "DA" diikuti 1-4 angka dan 1-3 huruf (contoh: DA 8142 PH). Rapikan spasinya menjadi "DA XXXX XX". Jika tidak terbaca di struk, isi "".
2. Produk BBM: jika tertulis Dexlite / Pertamina Dex / Solar Dex -> isi "DEXLITE". Jika tertulis Pertamax -> isi "PERTAMAX".
3. "liter" harus berupa angka desimal (contoh: 45 atau 30.5).
4. "harga_per_liter" dan "total_rupiah" berupa angka bulat tanpa titik/Rp (contoh: 24200).`;

    const prompt = mode === 'struk' ? promptStruk : promptBon;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: base64Data
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({
        error: 'GEMINI_API_ERROR',
        message: `Gemini API gagal (${response.status}): ${errText.slice(0, 200)}`
      });
    }

    const result = await response.json();
    const rawText = result?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    let parsed = {};
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      const cleaned = rawText.replace(/```json|```/g, '').trim();
      parsed = JSON.parse(cleaned);
    }

    return res.status(200).json({
      success: true,
      mode,
      data: parsed
    });
  } catch (err) {
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: err.message || 'Terjadi kesalahan internal saat memproses gambar.'
    });
  }
}

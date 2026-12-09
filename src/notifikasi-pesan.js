// Email pemberitahuan setiap kali ada pesan baru dari formulir kontak.
//
// Penerima: alamat di variabel lingkungan EMAIL_NOTIFIKASI (boleh
// beberapa, dipisah koma). Kalau tidak diatur, dikirim ke email semua
// akun admin -- alamat yang sama dengan yang dipakai untuk masuk ke
// panel admin dan menerima email lupa sandi.
//
// Isi pesan datang dari orang asing, jadi setiap bagiannya di-escape
// sebelum masuk ke HTML email. Tombol "Balas" di aplikasi email
// langsung mengarah ke alamat pengirim pesan (reply_to).

import db from './db.js';
import { kirimEmail } from './email.js';

function escapeHtml(teks) {
  return String(teks == null ? '' : teks)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Satu baris, tanpa baris baru, dan tidak terlalu panjang untuk subjek.
function satuBaris(teks, maks) {
  const t = String(teks || '').replace(/\s+/g, ' ').trim();
  return t.length > maks ? t.slice(0, maks - 1) + '…' : t;
}

async function alamatPenerima() {
  const dariEnv = String(process.env.EMAIL_NOTIFIKASI || '')
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean);
  if (dariEnv.length) return dariEnv;

  const hasil = await db.execute('SELECT email FROM pengguna ORDER BY id');
  return hasil.rows.map((r) => String(r.email).trim()).filter(Boolean);
}

export function susunEmailPesan(isian, idPesan, asalUrl) {
  const nama = satuBaris(isian.nama, 60);
  const subjekPesan = satuBaris(isian.subjek, 80);
  const subjek = subjekPesan
    ? `Pesan baru dari ${nama}: ${subjekPesan}`
    : `Pesan baru dari ${nama} lewat portfolio`;

  const link = `${asalUrl}/admin/pesan/${encodeURIComponent(idPesan)}`;
  const isiHtml = escapeHtml(isian.isi).replace(/\n/g, '<br>');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 28px 22px; color: #1a1a1a;">
      <h2 style="margin: 0 0 18px; font-size: 20px;">Pesan baru dari situs portfolio</h2>
      <table style="border-collapse: collapse; width: 100%; font-size: 14px; margin-bottom: 18px;">
        <tr><td style="padding: 6px 0; color: #666; width: 80px;">Nama</td><td style="padding: 6px 0;"><strong>${escapeHtml(isian.nama)}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #666;">Email</td><td style="padding: 6px 0;"><a href="mailto:${escapeHtml(isian.email)}" style="color: #2563eb;">${escapeHtml(isian.email)}</a></td></tr>
        ${isian.subjek ? `<tr><td style="padding: 6px 0; color: #666;">Subjek</td><td style="padding: 6px 0;">${escapeHtml(isian.subjek)}</td></tr>` : ''}
      </table>
      <div style="background: #f5f5f4; border-radius: 10px; padding: 16px 18px; line-height: 1.6; font-size: 15px; white-space: normal; word-wrap: break-word;">${isiHtml}</div>
      <p style="margin: 22px 0 0; font-size: 14px; color: #444;">
        Tekan <strong>Balas</strong> untuk langsung membalas ke ${escapeHtml(nama)}, atau
        <a href="${escapeHtml(link)}" style="color: #2563eb;">buka di Pesan Masuk</a>.
      </p>
    </div>`;

  return { subjek, html };
}

/**
 * Kirim email pemberitahuan pesan baru. Tidak pernah melempar galat:
 * kegagalan hanya dicatat di log, supaya pengunjung tetap mendapat
 * pesan sukses (pesannya sendiri sudah tersimpan di database).
 */
export async function kabariPesanBaru(isian, idPesan, asalUrl) {
  try {
    const kepada = await alamatPenerima();
    if (!kepada.length) {
      console.error('Tidak ada alamat penerima untuk email pesan baru.');
      return { ok: false };
    }
    const { subjek, html } = susunEmailPesan(isian, idPesan, asalUrl);
    const hasil = await kirimEmail({ kepada, subjek, html, balasKe: isian.email });
    if (!hasil.ok) console.error('Email pesan baru gagal:', hasil.pesan);
    return hasil;
  } catch (err) {
    console.error('Email pesan baru gagal:', err && err.message);
    return { ok: false };
  }
}

const fs = require("fs");
const path = require("path");
const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { bolehPindah, STATUS_AKHIR } = require("../utils/statusFlow");
const { Transaksi, User, Paket, Game } = db;

const isAdmin = (req) => req.user.role === "ADMIN";
const AKUN_RE = /^[A-Za-z0-9]{5,20}$/;
const STATUS_VALID = ["MENUNGGU_PEMBAYARAN", "MENUNGGU_VERIFIKASI", "DIPROSES", "SELESAI", "DITOLAK", "DIBATALKAN"];

const include = [
  { model: User, as: "user", attributes: ["id", "nama"] },
  { model: Paket, as: "paket", include: [{ model: Game, as: "game", attributes: ["id", "nama"] }] }
];

// Bentuk JSON datar yang dipakai aplikasi Android
function format(t) {
  const j = t.toJSON();
  return {
    id: j.id,
    user_id: j.user_id,
    paket_id: j.paket_id,
    id_akun_game: j.id_akun_game,
    total: j.total,
    bukti_path: j.bukti_path,
    status: j.status,
    alasan_tolak: j.alasan_tolak,
    created_at: j.created_at,
    updated_at: j.updated_at,
    nama_pelanggan: j.user ? j.user.nama : null,
    nama_paket: j.paket ? j.paket.nama_paket : null,
    jumlah: j.paket ? j.paket.jumlah : null,
    game_id: j.paket && j.paket.game ? j.paket.game.id : null,
    nama_game: j.paket && j.paket.game ? j.paket.game.nama : null
  };
}

// Hanya pemilik atau Admin yang boleh mengakses (SRS 5.3)
async function ambil(req, res) {
  const t = await Transaksi.findByPk(req.params.id, { include });
  const bukanPemilik = !isAdmin(req) && (!t || t.user_id !== req.user.id || t.hidden_by_user);
  if (!t || bukanPemilik) {
    hapusFile(req);
    fail(res, 404, "Pesanan tidak ditemukan.");
    return null;
  }
  return t;
}

function hapusFile(req) {
  if (req.file) fs.unlink(req.file.path, () => {});
}

async function createTransaksi(req, res) {                    // REQ-TRX-01
  try {
    const { paket_id, id_akun_game } = req.body;
    if (!AKUN_RE.test(id_akun_game || "")) {
      return fail(res, 400, "ID akun game wajib 5-20 karakter alfanumerik.");
    }
    const paket = await Paket.findOne({
      where: { id: paket_id || 0, is_active: true },
      include: [{ model: Game, as: "game", where: { is_active: true }, required: true }]
    });
    if (!paket) return fail(res, 404, "Paket tidak tersedia.");

    const t = await Transaksi.create({
      user_id: req.user.id,
      paket_id: paket.id,
      id_akun_game,
      total: paket.harga,                                     // total dihitung server
      status: "MENUNGGU_PEMBAYARAN"
    });
    const baru = await Transaksi.findByPk(t.id, { include });
    return ok(res, format(baru), "Pesanan dibuat.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function getAllTransaksi(req, res) {                    // REQ-TRX-03, REQ-ADM-01, REQ-ADM-03
  try {
    const { q, status } = req.query;
    const where = {};
    if (!isAdmin(req)) {
      where.user_id = req.user.id;
      where.hidden_by_user = false;
    }
    if (status && STATUS_VALID.includes(status)) where.status = status;
    if (q) {
      const nomor = parseInt(String(q).replace(/\D/g, ""), 10);
      const cari = isAdmin(req)
        ? { "$user.nama$": { [Op.like]: `%${q}%` } }
        : { "$paket.game.nama$": { [Op.like]: `%${q}%` } };
      where[Op.or] = Number.isNaN(nomor) ? [cari] : [{ id: nomor }, cari];
    }
    const list = await Transaksi.findAll({ where, include, order: [["created_at", "DESC"], ["id", "DESC"]] });
    return ok(res, list.map(format));
  } catch (err) {
    return handleError(res, err);
  }
}

async function getTransaksiById(req, res) {
  try {
    const t = await ambil(req, res);
    if (!t) return;
    return ok(res, format(t));
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateAkunGame(req, res) {                     // REQ-TRX-04
  try {
    const t = await ambil(req, res);
    if (!t) return;
    if (t.user_id !== req.user.id) return fail(res, 403, "Hanya pemilik pesanan.");
    if (t.status !== "MENUNGGU_PEMBAYARAN") {
      return fail(res, 400, "ID akun hanya bisa diubah saat Menunggu Pembayaran.");
    }
    if (!AKUN_RE.test(req.body.id_akun_game || "")) {
      return fail(res, 400, "ID akun game wajib 5-20 karakter alfanumerik.");
    }
    t.id_akun_game = req.body.id_akun_game;
    await t.save();
    return ok(res, null, "ID akun game diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function uploadBukti(req, res) {                        // REQ-TRX-02, REQ-FILE-01
  try {
    const t = await ambil(req, res);
    if (!t) return;
    if (t.user_id !== req.user.id) { hapusFile(req); return fail(res, 403, "Hanya pemilik pesanan."); }
    if (!req.file) return fail(res, 400, "File bukti wajib diunggah.");
    if (!bolehPindah(t.status, "MENUNGGU_VERIFIKASI", "PELANGGAN")) {
      hapusFile(req);
      return fail(res, 400, "Bukti tidak bisa diunggah pada status ini.");
    }
    if (t.bukti_path) {                                       // buang bukti lama saat unggah ulang
      fs.unlink(path.join(__dirname, "..", t.bukti_path), () => {});
    }
    t.bukti_path = "uploads/" + req.file.filename;
    t.status = "MENUNGGU_VERIFIKASI";
    t.alasan_tolak = null;
    await t.save();
    return ok(res, { bukti_path: t.bukti_path }, "Bukti terkirim, menunggu verifikasi.");
  } catch (err) {
    hapusFile(req);
    return handleError(res, err);
  }
}

async function ubahStatus(req, res) {                         // REQ-ADM-02, REQ-TRX-04 (batal)
  try {
    const t = await ambil(req, res);
    if (!t) return;
    const { status, alasan_tolak } = req.body;
    if (!STATUS_VALID.includes(status)) return fail(res, 400, "Status tidak valid.");
    if (status === "MENUNGGU_VERIFIKASI") return fail(res, 400, "Gunakan endpoint unggah bukti.");
    if (!isAdmin(req) && t.user_id !== req.user.id) return fail(res, 403, "Akses ditolak.");
    if (!bolehPindah(t.status, status, req.user.role)) {
      return fail(res, 400, `Perubahan status ${t.status} ke ${status} tidak diizinkan.`);
    }
    if (status === "DITOLAK" && !(alasan_tolak && alasan_tolak.trim())) {
      return fail(res, 400, "Alasan penolakan wajib diisi.");
    }
    t.status = status;
    if (status === "DITOLAK") t.alasan_tolak = alasan_tolak.trim();
    await t.save();
    return ok(res, null, "Status diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteTransaksi(req, res) {                    // REQ-TRX-05, REQ-ADM-04
  try {
    const t = await ambil(req, res);
    if (!t) return;
    if (!STATUS_AKHIR.includes(t.status)) {
      return fail(res, 400, "Hanya pesanan Selesai, Ditolak, atau Dibatalkan yang bisa dihapus.");
    }
    if (isAdmin(req)) {
      if (t.bukti_path) fs.unlink(path.join(__dirname, "..", t.bukti_path), () => {});
      await t.destroy();
    } else {
      t.hidden_by_user = true;                                // hanya hilang dari riwayat Pelanggan
      await t.save();
    }
    return ok(res, null, "Pesanan dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = {
  createTransaksi, getAllTransaksi, getTransaksiById,
  updateAkunGame, uploadBukti, ubahStatus, deleteTransaksi
};

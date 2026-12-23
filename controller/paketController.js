const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { Game, Paket, Transaksi } = db;

const isAdmin = (req) => req.user.role === "ADMIN";
const angkaValid = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

function validasi(b) {                                        // REQ-PKT-01
  if (!b.game_id || !b.nama_paket) return "Game dan nama paket wajib diisi.";
  if (!angkaValid(b.jumlah) || !angkaValid(b.harga)) {
    return "Jumlah dan harga harus angka bulat lebih dari 0.";
  }
  return null;
}

async function getAllPaket(req, res) {                        // REQ-PKT-02, REQ-PKT-04
  try {
    const { game_id, q } = req.query;
    const where = {};
    if (game_id) where.game_id = game_id;
    if (q) where.nama_paket = { [Op.like]: `%${q}%` };
    const gameInclude = { model: Game, as: "game", attributes: ["id", "nama", "is_active"] };
    if (!isAdmin(req)) {
      where.is_active = true;
      gameInclude.where = { is_active: true };
      gameInclude.required = true;
    }
    const pakets = await Paket.findAll({ where, include: [gameInclude], order: [["harga", "ASC"]] });
    return ok(res, pakets.map((p) => {
      const j = p.toJSON();
      delete j.game;
      return j;
    }));
  } catch (err) {
    return handleError(res, err);
  }
}

async function getPaketById(req, res) {
  try {
    const paket = await Paket.findByPk(req.params.id);
    if (!paket || (!isAdmin(req) && !paket.is_active)) {
      return fail(res, 404, "Paket tidak ditemukan.");
    }
    return ok(res, paket);
  } catch (err) {
    return handleError(res, err);
  }
}

async function createPaket(req, res) {
  try {
    const err = validasi(req.body);
    if (err) return fail(res, 400, err);
    const game = await Game.findByPk(req.body.game_id);
    if (!game) return fail(res, 404, "Game tidak ditemukan.");
    const { game_id, nama_paket, jumlah, harga, is_active = true } = req.body;
    const paket = await Paket.create({ game_id, nama_paket: nama_paket.trim(), jumlah, harga, is_active });
    return ok(res, { id: paket.id }, "Paket ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updatePaket(req, res) {                        // REQ-PKT-03
  try {
    const err = validasi(req.body);
    if (err) return fail(res, 400, err);
    const paket = await Paket.findByPk(req.params.id);
    if (!paket) return fail(res, 404, "Paket tidak ditemukan.");
    const { game_id, nama_paket, jumlah, harga, is_active = true } = req.body;
    paket.game_id = game_id;
    paket.nama_paket = nama_paket.trim();
    paket.jumlah = jumlah;
    paket.harga = harga;
    paket.is_active = is_active;
    await paket.save();
    return ok(res, null, "Paket diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deletePaket(req, res) {                        // REQ-PKT-03
  try {
    const paket = await Paket.findByPk(req.params.id);
    if (!paket) return fail(res, 404, "Paket tidak ditemukan.");
    const dipakai = await Transaksi.count({ where: { paket_id: paket.id } });
    if (dipakai > 0) {
      return fail(res, 409, "Paket tidak bisa dihapus karena sudah dipakai transaksi.");
    }
    await paket.destroy();
    return ok(res, null, "Paket dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllPaket, getPaketById, createPaket, updatePaket, deletePaket };

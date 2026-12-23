const db = require("../models");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { Game, Paket, Transaksi } = db;

const isAdmin = (req) => req.user.role === "ADMIN";

function validasi(b) {                                        // REQ-GAME-01
  if (!b.nama || !b.developer || !b.kategori) {
    return "Nama, developer, dan kategori wajib diisi.";
  }
  return null;
}

async function getAllGames(req, res) {                        // REQ-GAME-02, REQ-GAME-04
  try {
    const { q } = req.query;
    const where = {};
    if (!isAdmin(req)) where.is_active = true;
    if (q) {
      where[Op.or] = [
        { nama: { [Op.like]: `%${q}%` } },
        { kategori: { [Op.like]: `%${q}%` } }
      ];
    }
    const games = await Game.findAll({ where, order: [["nama", "ASC"]] });
    return ok(res, games);
  } catch (err) {
    return handleError(res, err);
  }
}

async function getGameById(req, res) {
  try {
    const game = await Game.findByPk(req.params.id);
    if (!game || (!isAdmin(req) && !game.is_active)) {
      return fail(res, 404, "Game tidak ditemukan.");
    }
    return ok(res, game);
  } catch (err) {
    return handleError(res, err);
  }
}

async function createGame(req, res) {
  try {
    const err = validasi(req.body);
    if (err) return fail(res, 400, err);
    const { nama, developer, kategori, deskripsi = "", is_active = true } = req.body;
    const game = await Game.create({ nama: nama.trim(), developer, kategori, deskripsi, is_active });
    return ok(res, { id: game.id }, "Game ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateGame(req, res) {                         // REQ-GAME-03
  try {
    const err = validasi(req.body);
    if (err) return fail(res, 400, err);
    const game = await Game.findByPk(req.params.id);
    if (!game) return fail(res, 404, "Game tidak ditemukan.");
    const { nama, developer, kategori, deskripsi = "", is_active = true } = req.body;
    game.nama = nama.trim();
    game.developer = developer;
    game.kategori = kategori;
    game.deskripsi = deskripsi;
    game.is_active = is_active;
    await game.save();
    return ok(res, null, "Game diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteGame(req, res) {                         // REQ-GAME-03
  try {
    const game = await Game.findByPk(req.params.id);
    if (!game) return fail(res, 404, "Game tidak ditemukan.");
    const dipakai = await Transaksi.count({
      include: [{ model: Paket, as: "paket", where: { game_id: game.id }, required: true }]
    });
    if (dipakai > 0) {
      return fail(res, 409, "Game tidak bisa dihapus karena sudah memiliki transaksi.");
    }
    await game.destroy();                                     // paket ikut terhapus (CASCADE)
    return ok(res, null, "Game dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllGames, getGameById, createGame, updateGame, deleteGame };

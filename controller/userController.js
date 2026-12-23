const db = require("../models");
const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const { User, Transaksi } = db;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const ROLES = ["ADMIN", "PELANGGAN"];
const ATTR = ["id", "nama", "email", "no_hp", "role", "is_active"];

async function getAllUsers(req, res) {                        // REQ-USR-01, REQ-USR-04
  try {
    const { q } = req.query;
    const where = {};
    if (q) {
      where[Op.or] = [
        { nama: { [Op.like]: `%${q}%` } },
        { email: { [Op.like]: `%${q}%` } }
      ];
    }
    const users = await User.findAll({ where, attributes: ATTR, order: [["nama", "ASC"]] });
    return ok(res, users);
  } catch (err) {
    return handleError(res, err);
  }
}

async function createUser(req, res) {                         // REQ-USR-02
  try {
    const { nama, email, no_hp, password, role = "PELANGGAN", is_active = true } = req.body;
    if (!nama || !email || !no_hp || !password) return fail(res, 400, "Semua field wajib diisi.");
    if (!EMAIL_RE.test(email)) return fail(res, 400, "Format email tidak valid.");
    if (password.length < 8) return fail(res, 400, "Password minimal 8 karakter.");
    if (!ROLES.includes(role)) return fail(res, 400, "Role tidak valid.");
    const ada = await User.findOne({ where: { email } });
    if (ada) return fail(res, 409, "Email sudah terdaftar.");
    const user = await User.create({
      nama: nama.trim(), email: email.trim(), no_hp: no_hp.trim(),
      password_hash: await bcrypt.hash(password, 10), role, is_active
    });
    return ok(res, { id: user.id }, "Pengguna ditambahkan.", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateUser(req, res) {                         // REQ-USR-02
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    const { nama, no_hp, password, role, is_active } = req.body;
    if (!nama || !no_hp) return fail(res, 400, "Nama dan nomor HP wajib diisi.");
    if (role && !ROLES.includes(role)) return fail(res, 400, "Role tidak valid.");
    if (password) {
      if (password.length < 8) return fail(res, 400, "Password minimal 8 karakter.");
      user.password_hash = await bcrypt.hash(password, 10);
    }
    user.nama = nama.trim();
    user.no_hp = no_hp.trim();
    if (role) user.role = role;
    if (typeof is_active === "boolean") user.is_active = is_active;
    await user.save();
    return ok(res, null, "Pengguna diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function deleteUser(req, res) {                         // REQ-USR-03
  try {
    if (Number(req.params.id) === req.user.id) {
      return fail(res, 400, "Tidak bisa menghapus akun sendiri.");
    }
    const user = await User.findByPk(req.params.id);
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    const punyaTransaksi = await Transaksi.count({ where: { user_id: user.id } });
    if (punyaTransaksi > 0) {
      return fail(res, 409, "Pengguna sudah memiliki transaksi.");
    }
    await user.destroy();
    return ok(res, null, "Pengguna dihapus.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getAllUsers, createUser, updateUser, deleteUser };

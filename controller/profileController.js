const db = require("../models");
const bcrypt = require("bcrypt");
const { ok, fail, handleError } = require("../utils/response");
const User = db.User;

async function getProfile(req, res) {                         // REQ-USR-04
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ["id", "nama", "email", "no_hp", "role", "is_active"]
    });
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    return ok(res, user);
  } catch (err) {
    return handleError(res, err);
  }
}

async function updateProfile(req, res) {                      // REQ-USR-04
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return fail(res, 404, "Pengguna tidak ditemukan.");
    const { nama, no_hp, password_lama, password_baru } = req.body;
    if (!nama || !no_hp) return fail(res, 400, "Nama dan nomor HP wajib diisi.");
    if (password_baru) {
      if (!password_lama || !(await bcrypt.compare(password_lama, user.password_hash))) {
        return fail(res, 400, "Password lama salah.");
      }
      if (password_baru.length < 8) return fail(res, 400, "Password baru minimal 8 karakter.");
      user.password_hash = await bcrypt.hash(password_baru, 10);
    }
    user.nama = nama.trim();
    user.no_hp = no_hp.trim();
    await user.save();
    return ok(res, null, "Profil diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { getProfile, updateProfile };

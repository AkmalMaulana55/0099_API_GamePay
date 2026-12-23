const db = require("../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { Op } = require("sequelize");
const { ok, fail, handleError } = require("../utils/response");
const User = db.User;
const RefreshToken = db.RefreshToken;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const sha = (t) => crypto.createHash("sha256").update(t).digest("hex");

function signAccess(user) {                                   // REQ-AUTH-02: 15 menit
  return jwt.sign(
    { id: user.id, role: user.role, nama: user.nama },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "15m" }
  );
}

async function register(req, res) {                           // REQ-AUTH-01
  try {
    const { nama, email, no_hp, password } = req.body;
    if (!nama || !email || !no_hp || !password) {
      return fail(res, 400, "Semua field wajib diisi.");
    }
    if (!EMAIL_RE.test(email)) {
      return fail(res, 400, "Format email tidak valid.");
    }
    if (password.length < 8) {
      return fail(res, 400, "Password minimal 8 karakter.");
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return fail(res, 409, "Email sudah terdaftar");
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      nama: nama.trim(),
      email: email.trim(),
      no_hp: no_hp.trim(),
      password_hash: hashedPassword,
      role: "PELANGGAN"
    });
    return ok(res, { id: user.id, email: user.email }, "Registrasi berhasil, silakan login", 201);
  } catch (err) {
    return handleError(res, err);
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return fail(res, 400, "Email dan password wajib diisi.");
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return fail(res, 401, "Email atau password salah");
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return fail(res, 401, "Email atau password salah");
    }
    if (!user.is_active) {
      return fail(res, 403, "Akun dinonaktifkan");
    }

    const refreshToken = jwt.sign(
      { id: user.id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || "7d" }       // REQ-AUTH-02: 7 hari
    );
    await RefreshToken.create({
      user_id: user.id,
      token_hash: sha(refreshToken),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    return ok(res, {
      accessToken: signAccess(user),
      refreshToken,
      user: { id: user.id, nama: user.nama, email: user.email, no_hp: user.no_hp, role: user.role, is_active: user.is_active }
    }, "Login berhasil.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function refresh(req, res) {                            // REQ-AUTH-03
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return fail(res, 400, "Refresh token wajib diisi.");
    }
    try {
      jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (e) {
      return fail(res, 401, "Refresh token tidak valid.");
    }

    const row = await RefreshToken.findOne({
      where: { token_hash: sha(refreshToken), revoked: false, expires_at: { [Op.gt]: new Date() } },
      include: [{ model: User, as: "user" }]
    });
    if (!row || !row.user || !row.user.is_active) {
      return fail(res, 401, "Sesi berakhir, silakan login ulang.");
    }
    return ok(res, { accessToken: signAccess(row.user) }, "Token diperbarui.");
  } catch (err) {
    return handleError(res, err);
  }
}

async function logout(req, res) {                             // REQ-AUTH-05
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await RefreshToken.update({ revoked: true }, { where: { token_hash: sha(refreshToken) } });
    }
    return ok(res, null, "Logout berhasil.");
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { register, login, refresh, logout };

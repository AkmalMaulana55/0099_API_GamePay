const express = require("express");
const router = express.Router();

const authController = require("../controller/authController");
const gameController = require("../controller/gameController");
const paketController = require("../controller/paketController");
const transaksiController = require("../controller/transaksiController");
const userController = require("../controller/userController");
const profileController = require("../controller/profileController");

const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const admin = roleMiddleware("ADMIN");
const pelanggan = roleMiddleware("PELANGGAN");

// Auth (publik / login)
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/refresh", authController.refresh);
router.post("/auth/logout", authController.logout);

// Game: baca = login, ubah = Admin
router.get("/games", authMiddleware, gameController.getAllGames);
router.get("/games/:id", authMiddleware, gameController.getGameById);
router.post("/games", authMiddleware, admin, gameController.createGame);
router.put("/games/:id", authMiddleware, admin, gameController.updateGame);
router.delete("/games/:id", authMiddleware, admin, gameController.deleteGame);

// Paket: baca = login, ubah = Admin
router.get("/packages", authMiddleware, paketController.getAllPaket);
router.get("/packages/:id", authMiddleware, paketController.getPaketById);
router.post("/packages", authMiddleware, admin, paketController.createPaket);
router.put("/packages/:id", authMiddleware, admin, paketController.updatePaket);
router.delete("/packages/:id", authMiddleware, admin, paketController.deletePaket);

// Transaksi: pemilik / Admin
router.post("/transactions", authMiddleware, pelanggan, transaksiController.createTransaksi);
router.get("/transactions", authMiddleware, transaksiController.getAllTransaksi);
router.get("/transactions/:id", authMiddleware, transaksiController.getTransaksiById);
router.put("/transactions/:id", authMiddleware, pelanggan, transaksiController.updateAkunGame);
router.post("/transactions/:id/proof", authMiddleware, pelanggan, upload.single("bukti"), transaksiController.uploadBukti);
router.patch("/transactions/:id/status", authMiddleware, transaksiController.ubahStatus);
router.delete("/transactions/:id", authMiddleware, transaksiController.deleteTransaksi);

// Pengguna (Admin) dan profil (login)
router.get("/users", authMiddleware, admin, userController.getAllUsers);
router.post("/users", authMiddleware, admin, userController.createUser);
router.put("/users/:id", authMiddleware, admin, userController.updateUser);
router.delete("/users/:id", authMiddleware, admin, userController.deleteUser);
router.get("/profile", authMiddleware, profileController.getProfile);
router.put("/profile", authMiddleware, profileController.updateProfile);

module.exports = router;

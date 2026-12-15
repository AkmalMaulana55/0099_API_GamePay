// Jalankan sekali: npm run seed
require("dotenv").config();
const bcrypt = require("bcrypt");
const db = require("./models");

(async () => {
  try {
    await db.sequelize.authenticate();
    await db.sequelize.sync();

    const [admin, dibuat] = await db.User.findOrCreate({
      where: { email: "admin@gamepay.local" },
      defaults: {
        nama: "Admin GamePay",
        no_hp: "081200000000",
        password_hash: await bcrypt.hash("admin12345", 10),
        role: "ADMIN"
      }
    });
    console.log(dibuat ? "Admin dibuat: admin@gamepay.local / admin12345" : "Admin sudah ada");

    if ((await db.Game.count()) === 0) {
      const games = [
        { nama: "Battle Arena X", developer: "Studio Nusantara", kategori: "MOBA", deskripsi: "Game arena 5v5" },
        { nama: "Mystic Quest Online", developer: "Lentera Games", kategori: "RPG", deskripsi: "Petualangan fantasi" },
        { nama: "Speed Racer Legends", developer: "Garuda Interactive", kategori: "Racing", deskripsi: "Balap mobil arcade" },
        { nama: "Kingdom Tactics", developer: "Borobudur Soft", kategori: "Strategi", deskripsi: "Bangun kerajaan" }
      ];
      for (const g of games) {
        const game = await db.Game.create(g);
        await db.Paket.bulkCreate([
          { game_id: game.id, nama_paket: "Starter 50", jumlah: 50, harga: 15000 },
          { game_id: game.id, nama_paket: "Reguler 150", jumlah: 150, harga: 40000 },
          { game_id: game.id, nama_paket: "Sultan 500", jumlah: 500, harga: 120000 }
        ]);
      }
      console.log("Game dan paket contoh dibuat");
    } else {
      console.log("Data game sudah ada, dilewati");
    }
    process.exit(0);
  } catch (err) {
    console.error("Seeding gagal:", err.message);
    process.exit(1);
  }
})();

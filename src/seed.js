require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./config/db');
(async () => {
  const hash = await bcrypt.hash('admin12345', 10);
  await db.query(`INSERT IGNORE INTO users (nama, email, no_hp, password_hash, role)
    VALUES ('Admin GamePay', 'admin@gamepay.local', '081200000000', ?, 'ADMIN')`, [hash]);
  const games = [
    ['Battle Arena X', 'Studio Nusantara', 'MOBA', 'Game arena 5v5'],
    ['Mystic Quest Online', 'Lentera Games', 'RPG', 'Petualangan fantasi'],
    ['Speed Racer Legends', 'Garuda Interactive', 'Racing', 'Balap mobil arcade'],
    ['Kingdom Tactics', 'Borobudur Soft', 'Strategi', 'Bangun kerajaan'],
  ];
  for (const g of games) await db.query(
    'INSERT IGNORE INTO games (nama, developer, kategori, deskripsi) VALUES (?,?,?,?)', g);
  const [rows] = await db.query('SELECT id FROM games');
  for (const { id } of rows) for (const [n, j, h] of [['Starter', 50, 15000], ['Reguler', 150, 40000], ['Sultan', 500, 120000]])
    await db.query('INSERT INTO paket (game_id, nama_paket, jumlah, harga) VALUES (?,?,?,?)', [id, `${n} ${j}`, j, h]);
  console.log('Seeding selesai'); process.exit(0);
})();
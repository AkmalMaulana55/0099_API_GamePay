// Lampiran B.5 Alur status pesanan: { dari: { ke: "siapa yang boleh" } }
const FLOW = {
  MENUNGGU_PEMBAYARAN: { MENUNGGU_VERIFIKASI: "PELANGGAN", DIBATALKAN: "PELANGGAN" },
  MENUNGGU_VERIFIKASI: { DIPROSES: "ADMIN", DITOLAK: "ADMIN", DIBATALKAN: "PELANGGAN" },
  DITOLAK: { MENUNGGU_VERIFIKASI: "PELANGGAN", DIBATALKAN: "PELANGGAN" },
  DIPROSES: { SELESAI: "ADMIN" }
};

function bolehPindah(dari, ke, role) {
  return FLOW[dari]?.[ke] === role;
}

const STATUS_AKHIR = ["SELESAI", "DITOLAK", "DIBATALKAN"];

module.exports = { bolehPindah, STATUS_AKHIR };

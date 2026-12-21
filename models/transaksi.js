// Lampiran B.4 Entitas Transaksi (+ hidden_by_user untuk REQ-TRX-05)
module.exports = (sequelize, DataTypes) => {
  const Transaksi = sequelize.define("Transaksi", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    paket_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    id_akun_game: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    total: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    bukti_path: {
      type: DataTypes.STRING(255)
    },
    status: {
      type: DataTypes.ENUM(
        "MENUNGGU_PEMBAYARAN",
        "MENUNGGU_VERIFIKASI",
        "DIPROSES",
        "SELESAI",
        "DITOLAK",
        "DIBATALKAN"
      ),
      allowNull: false,
      defaultValue: "MENUNGGU_PEMBAYARAN"
    },
    alasan_tolak: {
      type: DataTypes.TEXT
    },
    hidden_by_user: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }
  }, {
    tableName: "transaksi",
    createdAt: "created_at",
    updatedAt: "updated_at"
  });

  Transaksi.associate = (db) => {
    Transaksi.belongsTo(db.User, { foreignKey: "user_id", as: "user", onDelete: "RESTRICT" });
    Transaksi.belongsTo(db.Paket, { foreignKey: "paket_id", as: "paket", onDelete: "RESTRICT" });
  };

  return Transaksi;
};

// Lampiran B.3 Entitas Paket
module.exports = (sequelize, DataTypes) => {
  const Paket = sequelize.define("Paket", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    game_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    nama_paket: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    jumlah: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    harga: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    tableName: "paket",
    createdAt: "created_at",
    updatedAt: "updated_at"
  });

  Paket.associate = (db) => {
    Paket.belongsTo(db.Game, { foreignKey: "game_id", as: "game", onDelete: "CASCADE" });
    Paket.hasMany(db.Transaksi, { foreignKey: "paket_id", as: "transaksi", onDelete: "RESTRICT" });
  };

  return Paket;
};

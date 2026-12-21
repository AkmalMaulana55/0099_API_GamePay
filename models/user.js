// Lampiran B.1 Entitas User (+ is_active untuk REQ-USR-02)
module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define("User", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nama: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    no_hp: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    role: {
      type: DataTypes.ENUM("ADMIN", "PELANGGAN"),
      allowNull: false,
      defaultValue: "PELANGGAN"
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    tableName: "users",
    createdAt: "created_at",
    updatedAt: "updated_at"
  });

  User.associate = (db) => {
    User.hasMany(db.Transaksi, { foreignKey: "user_id", as: "transaksi", onDelete: "RESTRICT" });
    User.hasMany(db.RefreshToken, { foreignKey: "user_id", as: "refresh_tokens", onDelete: "CASCADE" });
  };

  return User;
};

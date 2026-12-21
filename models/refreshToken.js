// Tabel pendukung: agar server bisa mencabut refresh token saat logout (REQ-AUTH-05)
module.exports = (sequelize, DataTypes) => {
  const RefreshToken = sequelize.define("RefreshToken", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    token_hash: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    revoked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    }
  }, {
    tableName: "refresh_tokens",
    createdAt: "created_at",
    updatedAt: false
  });

  RefreshToken.associate = (db) => {
    RefreshToken.belongsTo(db.User, { foreignKey: "user_id", as: "user", onDelete: "CASCADE" });
  };

  return RefreshToken;
};

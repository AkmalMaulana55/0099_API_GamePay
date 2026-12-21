// Lampiran B.2 Entitas Game
module.exports = (sequelize, DataTypes) => {
  const Game = sequelize.define("Game", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nama: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true
    },
    developer: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    kategori: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    deskripsi: {
      type: DataTypes.TEXT
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  }, {
    tableName: "games",
    createdAt: "created_at",
    updatedAt: "updated_at"
  });

  Game.associate = (db) => {
    Game.hasMany(db.Paket, { foreignKey: "game_id", as: "paket", onDelete: "CASCADE" });
  };

  return Game;
};

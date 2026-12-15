require("dotenv").config();
const express = require("express");
const path = require("path");
const connectDatabase = require("./config/db");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

let databaseReady = false;
let databasePromise = null;

app.use(async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }

      await databasePromise;
      databaseReady = true;
    }

    next();
  } catch (error) {
    console.error("Database initialization failed:", error.message);

    databasePromise = null;

    return res.status(500).json({
      success: false,
      message: "Database initialization failed."
    });
  }
});

app.use("/api", require("./routes/api"));

// Penanganan galat (termasuk galat unggah file)
app.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ success: false, message: "Ukuran file maksimal 2 MB" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Format JSON tidak valid" });
  }
  console.error(err);
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || "Terjadi kesalahan server"
  });
});

// Jalan langsung dengan `npm start` -> listen. Tetap bisa di-require sebagai app.
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  connectDatabase().then(() => {
    databaseReady = true;
    app.listen(PORT, "0.0.0.0", () => console.log(`GamePay API jalan di port ${PORT}`));
  });
}

module.exports = app;

// Unggah bukti pembayaran: JPG/PNG, maksimal 2 MB (REQ-TRX-02)
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
    destination: path.join(__dirname, "..", "uploads"),
    filename: (req, file, cb) => {
        const ext = file.mimetype === "image/png" ? ".png" : ".jpg";
        cb(null, `bukti_${req.params.id}_${Date.now()}${ext}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (["image/jpeg", "image/png"].includes(file.mimetype)) {
            return cb(null, true);
        }
        const err = new Error("File harus JPG atau PNG");
        err.status = 400;
        cb(err);
    },
});

module.exports = upload;

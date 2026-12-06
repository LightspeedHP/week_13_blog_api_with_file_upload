// ---------- IMPORTS ----------
const multer = require("multer");   // Reads uploaded files out of incoming requests
const path = require("path");       // Helps build file paths and read file extensions
const os = require("os");           // Gives us the server's temporary folder location
const fs = require("fs");           // Lets us create folders on the server
const crypto = require("crypto");   // Generates random unique IDs for file names

// ---------- TEMPORARY FOLDER ----------
// Uploaded files wait here until they are sent to Cloudinary.
// The OS temp folder is always writable on hosts like Render.
const TEMP_DIR = path.join(os.tmpdir(), "article_api_uploads");

// Create the folder when the app starts (no error if it already exists).
// Without this, the first upload would fail because the folder is missing.
fs.mkdirSync(TEMP_DIR, { recursive: true });

// ---------- STORAGE RULES ----------
// Tells Multer to save files on disk instead of keeping them in memory.
const storage = multer.diskStorage({
    // Decides WHERE each file is saved
    destination: (req, file, cb) => {
        cb(null, TEMP_DIR); // null = no error, second value = the folder
    },

    // Decides WHAT each file is called
    filename: (req, file, cb) => {
        // Keep only the original extension, e.g. ".png"
        const ext = path.extname(file.originalname).toLowerCase();

        // Random name prevents two users' files from overwriting each other
        // and avoids unsafe names supplied by the client
        cb(null, `${crypto.randomUUID()}${ext}`);
    }
});

// ---------- FILE TYPE FILTER ----------
// Only these file types are allowed
const ALLOWED_TYPES = ["image/jpeg", "image/png"];

// Runs for every file BEFORE it is saved
const fileFilter = (req, file, cb) => {
    // Allowed type: accept the file
    if (ALLOWED_TYPES.includes(file.mimetype)) {
        return cb(null, true);
    }

    // Any other type: reject it with a 400 error.
    // Your errorHandler reads err.status, so the client gets a clean 400.
    const error = new Error("Only JPG and PNG images are allowed");
    error.status = 400;
    cb(error);
};

// ---------- FINAL MULTER INSTANCE ----------
// Combines storage, filter and size limit into one reusable object
const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 3 * 1024 * 1024 } // 3 MB per file
});

// Same export name as before, so existing imports keep working
module.exports = upload;
const fs = require("fs/promises");

// Deletes one temp file. Never throws, so cleanup can't break a request.
const removeLocalFile = async (filePath) => {
    try {
        await fs.unlink(filePath);
    } catch (error) {
        // ENOENT = already gone, which is fine. Log anything else.
        if (error.code !== "ENOENT") {
            console.error(`Could not delete temp file ${filePath}:`, error.message);
        }
    }
};

// Deletes every temp file attached to a request (used when we stop early)
const removeTempFiles = async (req) => {
    const files = req.files || (req.file ? [req.file] : []);
    await Promise.all(files.map((file) => removeLocalFile(file.path)));
};

module.exports = { removeLocalFile, removeTempFiles };
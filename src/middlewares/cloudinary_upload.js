// ---------- IMPORTS ----------
const fs = require("fs/promises");                 // File tools that work with async/await
const cloudinary = require("../config/cloudinary"); // Your already-configured Cloudinary
const { removeLocalFile } = require("../utils/temp_files"); // Shared helper

// ---------- MIDDLEWARE: SEND FILES TO CLOUDINARY ----------
// Runs after Multer has saved the files to the temp folder
const uploadToCloudinary = async (req, res, next) => {
    // Always work with an array, whether the route used
    // upload.array() (req.files) or upload.single() (req.file).
    // No files at all gives an empty array.
    const files = req.files || (req.file ? [req.file] : []);

    try {
        // CHANGED: no files is allowed. Continue with an empty list.
        if (files.length === 0) {
            req.uploadedFiles = [];
            return next();
        }

        // Start one Cloudinary upload per file and wait for all to finish.
        // They run in parallel, which is faster than one at a time.
        const results = await Promise.all(
            files.map((file) =>
                cloudinary.uploader.upload(file.path, { // file.path = temp location
                    folder: "uploads",      // Cloudinary folder (same as before)
                    resource_type: "image"  // Treat the files as images
                })
            )
        );

        // Keep only what the client needs from Cloudinary's large response:
        // public_id (needed later to delete the image) and the https link.
        // Stored on req so the next function can read it.
        req.uploadedFiles = results.map((result) => ({
            filename: result.public_id,
            url: result.secure_url
        }));

        next(); // Hand over to the final route handler
    } catch (error) {
        next(error); // Let your errorHandler format the error response
    } finally {
        // Runs on success, failure and early return alike,
        // so temp files never pile up on the server.
        await Promise.all(files.map((file) => removeLocalFile(file.path)));
    }
};

module.exports = uploadToCloudinary;
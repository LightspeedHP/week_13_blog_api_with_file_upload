const cloudinary = require("../config/cloudinary");

// Deletes images from Cloudinary by their publicIds.
// allSettled keeps going even if one deletion fails, and we only log failures.
const deleteFromCloudinary = async (publicIds = []) => {
    const results = await Promise.allSettled(
        publicIds.map((id) => cloudinary.uploader.destroy(id))
    );

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(`Could not delete ${publicIds[index]} from Cloudinary`);
        }
    });
};

module.exports = deleteFromCloudinary;
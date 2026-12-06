const mongoose = require("mongoose");

// Maximum images per article (keep in sync with the controller)
const MAX_IMAGES = 5;

// Describes ONE image. _id: false stops Mongoose adding a useless id to each image.
const imageSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true
    },  // The link used to display the image

    publicId: {
        type: String,
        required: true
    } // Cloudinary's ID, needed to delete the image later
}, { _id: false });

const articleSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        minlength: 5
    },
    content: {
        type: String,
        required: true,
        minlength: 20
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    // NEW: a list of images. Old articles simply get an empty list.
    images: {
        type: [imageSchema],
        default: [],
        validate: {
            validator: (list) => list.length <= MAX_IMAGES,
            message: `An article can have at most ${MAX_IMAGES} images`
        }
    }
}, {timestamps: true});

module.exports = mongoose.model("ArticleModel", articleSchema);
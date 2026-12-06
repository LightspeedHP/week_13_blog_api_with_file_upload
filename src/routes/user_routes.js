const express = require("express");
const requireAuth = require("../middlewares/require_auth");
const uploadToCloudinary = require("../middlewares/cloudinary_upload");
const {validateNewUser, validateUser} = require("../validators/user_validators");
const {registerUser, loginUser} = require("../controllers/user_controllers");
const upload = require("../middlewares/uploads")
const router = express.Router();

router.post('/signup', validateNewUser, registerUser);

router.post('/login', validateUser, loginUser);

router.post('/uploads', requireAuth, upload.array('image', 5), uploadToCloudinary, (req, res) => {
    if (req.uploadedFiles.length === 0) {
        return res.status(400).json({ error: "No files uploaded" });
    }

    const fileName = req.files.filename;
    const fileURL = req.files.path;

    console.log(`${fileName} saved to ${fileURL} successfully`);
    res.status(201).json({
        message: "files uploaded successfully",
        files: req.uploadedFiles
    });
})
module.exports = router;
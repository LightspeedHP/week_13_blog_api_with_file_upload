const express = require("express");
const router = express.Router();
const {
    postArticle,
    getAllArticles,
    getArticleById,
    updateArticle,
    deleteArticle
} = require("../controllers/article_controllers");

const {
    validateArticleUpdate,
    validateArticleCreate
} = require("../validators/article_validators");

const requireAuth = require("../middlewares/require_auth");
const requireOwnership = require("../middlewares/require_ownership");
const upload = require("../middlewares/uploads");
const uploadToCloudinary = require("../middlewares/cloudinary_upload"); 

router.use(requireAuth);

router.post('/articles', upload.array('images', 5), validateArticleCreate, uploadToCloudinary, postArticle);

router.get('/articles', getAllArticles);

router.get('/articles/:id', getArticleById);

// requireOwnership comes FIRST, so a user who doesn't own the article
// is rejected before any file is saved to the server
router.put('/articles/:id', requireOwnership, upload.array('images', 5), validateArticleUpdate, uploadToCloudinary, updateArticle);

router.delete('/articles/:id', requireOwnership, deleteArticle);

module.exports = router;
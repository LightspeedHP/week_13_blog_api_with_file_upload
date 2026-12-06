const ArticleModel = require("../models/article_model")
const deleteFromCloudinary = require("../utils/cloudinary_delete");

const MAX_IMAGES = 5; // Keep in sync with the model

// Converts the middleware's { filename, url } into the shape the model stores
const toImageDocs = (files = []) =>
    files.map((file) => ({ url: file.url, publicId: file.filename }));

const postArticle = async(req, res, next) => {
    try {
        const newArticle = new ArticleModel({
            title: req.body.title,
            content: req.body.content,
            author: req.user._id
        });
        await newArticle.save();
        res.status(201).json({
            message: "Article created",
            data: newArticle
        })
    } catch (error) {
        // Saving failed, so remove the already-uploaded images (no orphans)
        await deleteFromCloudinary(images.map((img) => img.publicId));
        next(error)
    }
}

const getAllArticles = async(req, res, next) => {
    const {limit = 10, page = 1, search} = req.query;
    const skip = parseInt(page - 1) * limit;

    let query = {};
    if (search){
        query = {
            $or: [
                {title: {$regex: search, $options: 'i'}},
                {content: {$regex: search, $options: 'i'}}
            ]
        }
    }

    try {
        const articles = await ArticleModel.find(query)
        .sort({createdAt: -1})
        .skip(skip)
        .limit(limit)
        .populate("author", "name, _id, email")
        const totalArticles = await ArticleModel.countDocuments(query)
        res.status(200).json({
            data: articles,
            meta: {
                page: parseInt(page),
                limit: limit,
                total: totalArticles
            }
        })
    } catch (error) {
        next(error)
    }
}

const getArticleById = async(req, res, next) => {
    try {
        const article = await ArticleModel.findById(req.params.id);
        if(!article){
            return res.status(404).json({message: "Article not found"})
        }
        res.status(200).json({
            message: "Article found",
            data: article
        })
    } catch (error) {
        next(error)
    }
}

const updateArticle = async(req, res, next) => {
    const newImages = toImageDocs(req.uploadedFiles);
    const newIds = newImages.map((img) => img.publicId);

    try {
        const article = req.article; // Loaded by requireOwnership
        const removeIds = req.body.removeImages || [];

        // Only images that really belong to THIS article can be removed
        const removed = article.images.filter((img) => removeIds.includes(img.publicId));
        const kept = article.images.filter((img) => !removeIds.includes(img.publicId));

        // Enforce the total limit
        if (kept.length + newImages.length > MAX_IMAGES) {
            await deleteFromCloudinary(newIds); // Discard the images just uploaded
            return res.status(400).json({
                error: `An article can have at most ${MAX_IMAGES} images`
            });
        }

        // Only change text fields that were actually sent
        if (req.body.title !== undefined) article.title = req.body.title;
        if (req.body.content !== undefined) article.content = req.body.content;
        article.images = [...kept, ...newImages];

        await article.save(); // Runs the model's validation

        // Delete removed images from Cloudinary only AFTER the database is updated
        await deleteFromCloudinary(removed.map((img) => img.publicId));


        res.status(200).json({
            message: "Article updated",
            data: update
        })
    } catch (error) {
        await deleteFromCloudinary(newIds);
        next(error)
    }
}

const deleteArticle = async(req, res, next) => {
    try {
        const article = req.article; // Loaded by requireOwnership
        await article.deleteOne();

        // Remove all of its images from Cloudinary too
        await deleteFromCloudinary(article.images.map((img) => img.publicId));

        res.status(200).json({message: "Article deleted"});
    } catch (error) {
        next(error)
    }
}

module.exports = {
    postArticle,
    getAllArticles,
    getArticleById,
    updateArticle,
    deleteArticle
}
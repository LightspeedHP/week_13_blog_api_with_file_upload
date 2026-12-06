const {
    postArticleSchema,
    updateArticleSchema
} = require("../schemas/article_schemas");

const validateArticleCreate = async(req, res, next) => {
    const {error, value} = postArticleSchema.validate(req.body ?? {})
    if (error){
        await removeTempFiles(req); // Don't leave saved files behind
        return res.status(400).json({error: error.details[0].message})
    }
    req.body = value
    next()
};

const validateArticleUpdate = async(req, res, next) => {
    const {error, value} = updateArticleSchema.validate(req.body ?? {})
    if (error){
        await removeTempFiles(req);
        return res.status(400).json({error: error.details[0].message})
    }
    req.body = value
    next()
};

module.exports = {validateArticleUpdate, validateArticleCreate}
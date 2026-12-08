// Avis d'un client sur un article : une note de 1 à 5 et un commentaire
const mongoose = require('mongoose')

const reviewSchema = new mongoose.Schema({
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'article', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: Number, required: true, min: 1, max: 5 },
    commentaire: { type: String, trim: true, maxlength: 1000 },
}, { timestamps: true })

// un seul avis par client et par article
reviewSchema.index({ article: 1, user: 1 }, { unique: true })

module.exports = mongoose.model('Review', reviewSchema)

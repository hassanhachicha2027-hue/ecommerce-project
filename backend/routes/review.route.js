// ============================================================
// Avis des clients sur un article
// Monté dans article.route.js : /api/articles/:articleId/reviews
// mergeParams : donne accès à req.params.articleId de la route parente
// ============================================================
const express = require('express')
const router = express.Router({ mergeParams: true })
const mongoose = require('mongoose')
const Review = require('../models/review')
const Article = require('../models/article')
const { verifyToken } = require('../middleware/verifytoken')

// liste des avis + note moyenne
router.get('/', async (req, res) => {
try {
const reviews = await Review.find({ article: req.params.articleId })
.populate('user', 'firstname lastname avatar').sort({ createdAt: -1 })
const moyenne = reviews.length ? reviews.reduce((s, r) => s + r.note, 0) / reviews.length : 0
res.status(200).json({ reviews, moyenne: Math.round(moyenne * 10) / 10, total: reviews.length })
} catch (error) {
res.status(400).json({ message: error.message })
}
})

// ajouter un avis (utilisateur connecté, un seul avis par article)
router.post('/', verifyToken, async (req, res) => {
try {
const { note, commentaire } = req.body
if (!mongoose.isValidObjectId(req.params.articleId) || !(await Article.exists({ _id: req.params.articleId })))
return res.status(404).json({ message: 'Article not found' })
const review = await Review.create({ article: req.params.articleId, user: req.user.id, note, commentaire })
await review.populate('user', 'firstname lastname avatar')
res.status(201).json(review)
} catch (error) {
// code 11000 : l'index unique (article, user) refuse un 2e avis
if (error.code === 11000) return res.status(400).json({ message: 'You have already reviewed this article' })
res.status(400).json({ message: error.message })
}
})

// supprimer un avis : son auteur ou un administrateur
router.delete('/:reviewId', verifyToken, async (req, res) => {
try {
const review = await Review.findById(req.params.reviewId)
if (!review) return res.status(404).json({ message: 'Review not found' })
if (String(review.user) !== req.user.id && req.user.role !== 'admin')
return res.status(403).json({ message: 'Access denied' })
await review.deleteOne()
res.status(200).json({ message: 'Review deleted' })
} catch (error) {
res.status(400).json({ message: error.message })
}
})

module.exports = router

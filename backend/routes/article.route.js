const express = require('express');
const router = express.Router();
const Article=require("../models/article");
const { verifyToken } = require('../middleware/verifytoken');
const { authorizeRoles } = require('../middleware/userRole');
const reviewRouter = require('./review.route');
// routes d'écriture réservées aux administrateurs
const admin = [verifyToken, authorizeRoles('admin')];

// avis des clients : /api/articles/:articleId/reviews
router.use('/:articleId/reviews', reviewRouter);

// afficher la liste des articles.
router.get('/',verifyToken, async (req, res, )=> {
try {
const articles = await Article.find({}, null, {sort: {'_id': -
1}}).populate("scategorieID").exec();
res.status(200).json(articles);
} catch (error) {
res.status(404).json({ message: error.message });
}
});

// liste paginée avec recherche et filtres
// GET /api/articles/paginate?page=1&limit=8&search=hp&scategorie=<id>&minPrix=100&maxPrix=2000&tri=prix
router.get('/paginate', verifyToken, async (req, res) => {
try {
const page = Math.max(1, parseInt(req.query.page) || 1)
const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 8))
const filtre = {}
if (req.query.search) {
// recherche sans tenir compte des majuscules, caractères spéciaux neutralisés
const motif = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
filtre.$or = [{ designation: motif }, { reference: motif }, { marque: motif }]
}
if (req.query.scategorie) filtre.scategorieID = req.query.scategorie
if (req.query.minPrix || req.query.maxPrix) {
filtre.prix = {}
if (req.query.minPrix) filtre.prix.$gte = Number(req.query.minPrix)
if (req.query.maxPrix) filtre.prix.$lte = Number(req.query.maxPrix)
}
// tri : prix croissant, -prix décroissant, designation, ou les plus récents par défaut
const TRIS = { prix: { prix: 1 }, '-prix': { prix: -1 }, designation: { designation: 1 } }
const tri = TRIS[req.query.tri] || { _id: -1 }

const [articles, total] = await Promise.all([
Article.find(filtre).sort(tri).skip((page - 1) * limit).limit(limit).populate("scategorieID"),
Article.countDocuments(filtre),
])
res.status(200).json({ articles, total, page, pages: Math.ceil(total / limit) })
} catch (error) {
res.status(400).json({ message: error.message });
}
});

// créer un nouvel article (réservé aux administrateurs)
router.post('/', admin, async (req, res) => {
const nouvarticle = new Article(req.body)
try {
const response =await nouvarticle.save();
const articles = await
Article.findById(response._id).populate("scategorieID").exec();
res.status(200).json(articles);
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// liste des marques sans doublons
// (doit être placée AVANT la route '/:articleId', sinon "marques" serait pris pour un id)
router.get('/marques', async (req, res) => {
try {
const marques = await Article.distinct("marque");
res.status(200).json(marques.sort());
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// chercher un article par sa référence
router.get('/ref/:reference', async (req, res) => {
try {
const art = await Article.findOne({ reference: req.params.reference }).populate("scategorieID").exec();
if (!art) return res.status(404).json({ message: "Aucun article avec cette référence" });
res.status(200).json(art);
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// chercher un article (avec sa sous-catégorie, pour la page détail)
router.get('/:articleId',async(req, res)=>{
try {
const art = await Article.findById(req.params.articleId).populate("scategorieID");
if (!art) return res.status(404).json({ message: "Article introuvable" });
res.status(200).json(art);
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// modifier un article (réservé aux administrateurs)
router.put('/:articleId', admin, async (req, res)=> {
try {
const art = await Article.findByIdAndUpdate(
req.params.articleId,
{ $set: req.body },
{ returnDocument: 'after', runValidators: true }
);
if (!art) return res.status(404).json({ message: "Article introuvable" });
const articles = await
Article.findById(art._id).populate("scategorieID").exec();
res.status(200).json(articles);
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// Supprimer un article (réservé aux administrateurs)
router.delete('/:articleId', admin, async (req, res)=> {
const id = req.params.articleId;
try {
await Article.findByIdAndDelete(id);
res.status(200).json({ message: "article deleted successfully." });
} catch (error) {
res.status(404).json({ message: error.message });
}
});
module.exports = router;

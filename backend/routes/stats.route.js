// ============================================================
// Statistiques du tableau de bord : GET /api/stats (admin)
// Utilise les agrégations MongoDB ($match, $group, $unwind, $sort)
// ============================================================
const express = require('express')
const router = express.Router()
const Order = require('../models/order')
const Article = require('../models/article')
const User = require('../models/user')
const { verifyToken } = require('../middleware/verifytoken')
const { authorizeRoles } = require('../middleware/userRole')

const SEUIL_STOCK = 5 // en dessous : article signalé "stock bas"
// fuseau horaire du serveur (dates regroupées par jour local et non UTC)
const FUSEAU = Intl.DateTimeFormat().resolvedOptions().timeZone

router.get('/', verifyToken, authorizeRoles('admin'), async (req, res) => {
try {
const nonAnnulees = { statut: { $ne: 'annulee' } }
const depuis = new Date(); depuis.setHours(0, 0, 0, 0); depuis.setDate(depuis.getDate() - 6)

const [nbUsers, nbArticles, nbCommandes, ca, parStatut, stockBas, topArticles, ventes7j] = await Promise.all([
User.countDocuments(),
Article.countDocuments(),
Order.countDocuments(),
// chiffre d'affaires : somme des totaux des commandes non annulées
Order.aggregate([{ $match: nonAnnulees }, { $group: { _id: null, total: { $sum: '$total' } } }]),
// nombre de commandes par statut
Order.aggregate([{ $group: { _id: '$statut', count: { $sum: 1 } } }]),
Article.find({ qtestock: { $lt: SEUIL_STOCK } }).select('reference designation qtestock').sort({ qtestock: 1 }).limit(10),
// articles les plus vendus : une ligne de commande = un document avec $unwind
Order.aggregate([
{ $match: nonAnnulees }, { $unwind: '$lignes' },
{ $group: { _id: '$lignes.article', designation: { $first: '$lignes.designation' }, quantite: { $sum: '$lignes.quantite' }, montant: { $sum: { $multiply: ['$lignes.prix', '$lignes.quantite'] } } } },
{ $sort: { quantite: -1 } }, { $limit: 5 },
]),
// ventes des 7 derniers jours, regroupées par date
Order.aggregate([
{ $match: { ...nonAnnulees, createdAt: { $gte: depuis } } },
{ $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: FUSEAU } }, total: { $sum: '$total' }, commandes: { $sum: 1 } } },
]),
])

// 7 jours complets (les jours sans vente valent 0)
const jours = []
for (let i = 0; i < 7; i++) {
const d = new Date(depuis); d.setDate(depuis.getDate() + i)
const cle = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const v = ventes7j.find((x) => x._id === cle)
jours.push({ jour: cle, total: v?.total || 0, commandes: v?.commandes || 0 })
}

res.status(200).json({
nbUsers, nbArticles, nbCommandes,
chiffreAffaires: ca[0]?.total || 0,
parStatut: Object.fromEntries(parStatut.map((s) => [s._id, s.count])),
stockBas, topArticles, ventes7j: jours, seuilStock: SEUIL_STOCK,
})
} catch (error) {
res.status(400).json({ message: error.message })
}
})

module.exports = router

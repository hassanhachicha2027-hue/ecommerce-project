// ============================================================
// Commandes : /api/orders
// Client : passer une commande, voir ses commandes, annuler, payer par carte (Stripe)
// Admin  : voir toutes les commandes, changer leur statut
// ============================================================
const express = require('express')
const router = express.Router()
const mongoose = require('mongoose')
const Order = require('../models/order')
const Article = require('../models/article')
const User = require('../models/user')
const { verifyToken } = require('../middleware/verifytoken')
const { authorizeRoles } = require('../middleware/userRole')
const { envoyerEmailCommande } = require('../utils/brevo')

// Stripe n'est utilisé que si la clé secrète est dans .env
const stripe = process.env.STRIPE_SECRET_KEY ? require('stripe')(process.env.STRIPE_SECRET_KEY) : null
// Stripe ne gère pas le dinar tunisien : conversion vers la devise choisie (EUR par défaut)
const DEVISE = process.env.STRIPE_CURRENCY || 'eur'
const TAUX = Number(process.env.STRIPE_TND_RATE || 0.3) // 1 TND = 0,3 EUR

// Remet en stock les quantités d'une liste de lignes (annulation ou échec)
const remettreEnStock = (lignes) =>
Promise.all(lignes.map((l) => Article.updateOne({ _id: l.article }, { $inc: { qtestock: l.quantite } })))

// Envoie l'email de confirmation sans bloquer la réponse si Brevo échoue
const confirmerParEmail = async (order) => {
try {
const user = await User.findById(order.user)
await envoyerEmailCommande(user, order)
} catch (err) {
console.log('Erreur email de commande :', err.message)
}
}

// Le paiement par carte est-il disponible ? (le frontend active ou non l'option)
router.get('/config', (req, res) => res.status(200).json({ stripe: Boolean(stripe) }))

// passer une commande
// body : { lignes: [{ article, quantite }], livraison: { nom, telephone, adresse, ville }, paiement }
router.post('/', verifyToken, async (req, res) => {
const { lignes = [], livraison = {}, paiement = 'livraison' } = req.body
if (!Array.isArray(lignes) || lignes.length === 0) return res.status(400).json({ message: 'Cart is empty' })
if (!['livraison', 'carte'].includes(paiement)) return res.status(400).json({ message: 'Invalid payment method' })
if (paiement === 'carte' && !stripe) return res.status(400).json({ message: 'Card payment is not available' })
for (const champ of ['nom', 'telephone', 'adresse', 'ville'])
if (!livraison[champ]?.trim()) return res.status(400).json({ message: `Delivery field "${champ}" is required` })

const reservees = [] // lignes déjà retirées du stock (pour annuler en cas d'erreur)
try {
const lignesCommande = []
for (const { article: id, quantite } of lignes) {
const q = parseInt(quantite)
if (!mongoose.isValidObjectId(id) || !(q > 0)) throw new Error('Invalid cart line')
// Le prix vient de la base, jamais du navigateur
const art = await Article.findById(id)
if (!art) throw new Error('Article not found')
// Retrait du stock en une seule opération, seulement si le stock suffit
const r = await Article.updateOne({ _id: id, qtestock: { $gte: q } }, { $inc: { qtestock: -q } })
if (r.modifiedCount === 0) throw new Error(`Insufficient stock for ${art.designation}`)
reservees.push({ article: id, quantite: q })
lignesCommande.push({ article: id, designation: art.designation, prix: art.prix || 0, quantite: q })
}
const total = Math.round(lignesCommande.reduce((s, l) => s + l.prix * l.quantite, 0) * 1000) / 1000
const order = await Order.create({ user: req.user.id, lignes: lignesCommande, total, livraison, paiement })

if (paiement === 'carte') {
// Page de paiement Stripe : le client y est redirigé, puis revient sur FRONT_URL
const session = await stripe.checkout.sessions.create({
mode: 'payment',
line_items: lignesCommande.map((l) => ({
quantity: l.quantite,
price_data: { currency: DEVISE, unit_amount: Math.round(l.prix * TAUX * 100), product_data: { name: l.designation } },
})),
metadata: { orderId: String(order._id) },
success_url: `${process.env.FRONT_URL}/commande/succes?order=${order._id}&session_id={CHECKOUT_SESSION_ID}`,
cancel_url: `${process.env.FRONT_URL}/commande/succes?order=${order._id}&annule=1`,
})
order.stripeSessionId = session.id
await order.save()
return res.status(201).json({ order, url: session.url })
}

confirmerParEmail(order) // paiement à la livraison : commande confirmée tout de suite
return res.status(201).json({ order })
} catch (error) {
await remettreEnStock(reservees)
return res.status(400).json({ message: error.message })
}
})

// mes commandes (client connecté)
router.get('/mine', verifyToken, async (req, res) => {
const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 })
res.status(200).json(orders)
})

// toutes les commandes (admin), filtre facultatif ?statut=en_attente
router.get('/', verifyToken, authorizeRoles('admin'), async (req, res) => {
const filtre = req.query.statut ? { statut: req.query.statut } : {}
const orders = await Order.find(filtre).populate('user', 'firstname lastname email').sort({ createdAt: -1 })
res.status(200).json(orders)
})

// Charge la commande :id et vérifie que l'utilisateur y a droit (propriétaire ou admin)
const chargerCommande = async (req, res) => {
if (!mongoose.isValidObjectId(req.params.id)) { res.status(404).json({ message: 'Order not found' }); return null }
const order = await Order.findById(req.params.id)
if (!order) { res.status(404).json({ message: 'Order not found' }); return null }
if (String(order.user) !== req.user.id && req.user.role !== 'admin') { res.status(403).json({ message: 'Access denied' }); return null }
return order
}

// détail d'une commande
router.get('/:id', verifyToken, async (req, res) => {
const order = await chargerCommande(req, res)
if (order) res.status(200).json(order)
})

// vérifier le paiement Stripe au retour du client (pas besoin de webhook en local)
router.post('/:id/verify-payment', verifyToken, async (req, res) => {
const order = await chargerCommande(req, res)
if (!order) return
if (order.paiement !== 'carte' || !stripe) return res.status(400).json({ message: 'No card payment for this order' })
if (order.paiementStatut === 'paye') return res.status(200).json(order)
const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId)
if (session.payment_status === 'paid') {
order.paiementStatut = 'paye'
order.statut = 'confirmee'
await order.save()
confirmerParEmail(order)
}
res.status(200).json(order)
})

// annuler sa commande (seulement tant qu'elle est en attente) : le stock est rendu
router.put('/:id/cancel', verifyToken, async (req, res) => {
const order = await chargerCommande(req, res)
if (!order) return
if (order.statut !== 'en_attente') return res.status(400).json({ message: 'Only pending orders can be cancelled' })
order.statut = 'annulee'
if (order.paiementStatut === 'en_attente' && order.paiement === 'carte') order.paiementStatut = 'echoue'
await order.save()
await remettreEnStock(order.lignes)
res.status(200).json(order)
})

// changer le statut (admin) : en_attente, confirmee, expediee, livree, annulee
router.put('/:id/status', verifyToken, authorizeRoles('admin'), async (req, res) => {
const order = await chargerCommande(req, res)
if (!order) return
const { statut } = req.body
if (!Order.schema.path('statut').enumValues.includes(statut)) return res.status(400).json({ message: 'Invalid status' })
if (order.statut === 'annulee') return res.status(400).json({ message: 'This order is cancelled' })
if (statut === 'annulee') await remettreEnStock(order.lignes)
order.statut = statut
// paiement à la livraison : la commande livrée est payée
if (statut === 'livree' && order.paiement === 'livraison') order.paiementStatut = 'paye'
await order.save()
res.status(200).json(order)
})

module.exports = router

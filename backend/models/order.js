// Commande d'un client
const mongoose = require('mongoose')

// Une ligne de la commande : on recopie la désignation et le prix au moment de l'achat
// (si l'article change de prix plus tard, la commande garde le prix payé)
const ligneSchema = new mongoose.Schema({
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'article', required: true },
    designation: { type: String, required: true },
    prix: { type: Number, required: true },
    quantite: { type: Number, required: true, min: 1 },
}, { _id: false })

const orderSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lignes: { type: [ligneSchema], validate: (v) => v.length > 0 },
    total: { type: Number, required: true },
    livraison: {
        nom: { type: String, required: true },
        telephone: { type: String, required: true },
        adresse: { type: String, required: true },
        ville: { type: String, required: true },
    },
    paiement: { type: String, enum: ['livraison', 'carte'], default: 'livraison' },
    paiementStatut: { type: String, enum: ['en_attente', 'paye', 'echoue'], default: 'en_attente' },
    statut: { type: String, enum: ['en_attente', 'confirmee', 'expediee', 'livree', 'annulee'], default: 'en_attente' },
    stripeSessionId: { type: String },
}, { timestamps: true })

module.exports = mongoose.model('Order', orderSchema)

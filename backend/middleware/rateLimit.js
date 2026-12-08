// ============================================================
// Limitation du nombre de requêtes (express-rate-limit)
// Protège la connexion contre les essais de mots de passe en boucle
// et les routes qui envoient des emails contre l'envoi massif
// ============================================================
const { rateLimit } = require('express-rate-limit')

// Options communes : réponse au format { success, message } comme les autres routes
const options = (max, minutes, message) => ({
    windowMs: minutes * 60 * 1000,   // durée de la fenêtre
    limit: max,                      // nombre de requêtes autorisées par adresse IP
    standardHeaders: 'draft-8',      // en-tête RateLimit renvoyé au client
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === 'test', // pas de limite pendant les tests automatisés
    handler: (req, res) => res.status(429).send({ success: false, message }),
})

// Connexion : 10 essais toutes les 15 minutes
const loginLimiter = rateLimit(options(10, 15, 'Too many login attempts, please try again in 15 minutes'))

// Routes qui envoient un email : 5 demandes par heure
const emailLimiter = rateLimit(options(5, 60, 'Too many requests, please try again later'))

module.exports = { loginLimiter, emailLimiter }

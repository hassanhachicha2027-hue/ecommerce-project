const express = require('express');
const router = express.Router();
const User=require("../models/user")
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { envoyerEmailActivation, envoyerEmailReset } = require('../utils/brevo');
const crypto = require('crypto');
const mongoose = require('mongoose');
const { OAuth2Client } = require('google-auth-library');
const { verifyToken } = require('../middleware/verifytoken');
const { authorizeRoles } = require('../middleware/userRole');
const { loginLimiter, emailLimiter } = require('../middleware/rateLimit');
const { uploadImage, urlFichier } = require('../middleware/upload');

// Secret du refresh token : REFRESH_SECRET + mot de passe haché
// => changer de mot de passe déconnecte toutes les sessions ouvertes
const secretRefresh = (user) => (process.env.REFRESH_SECRET || process.env.SECRET + '-refresh') + user.password

// Crée les deux tokens de session :
// - token (1h) : envoyé à chaque requête (Authorization: Bearer ...)
// - refreshToken (7 jours) : sert uniquement à obtenir un nouveau token
const creerTokens = (user) => ({
token: jwt.sign({ iduser: user._id, name: user.firstname, role: user.role }, process.env.SECRET, { expiresIn: '1h' }),
refreshToken: jwt.sign({ iduser: user._id, purpose: 'refresh' }, secretRefresh(user), { expiresIn: '7d' }),
})

// Utilisateur sans mot de passe (pour les réponses)
const sansMotDePasse = (user) => { const u = user.toObject(); delete u.password; return u }

// Génère le lien d'activation (token JWT valable 24h)
const creerLienActivation = (user) => {
const token = jwt.sign({ iduser: user._id, purpose: 'activation' }, process.env.SECRET, { expiresIn: '24h' })
return `${process.env.API_URL}/users/activate/${token}`
}

// Page HTML simple affichée après le clic sur le lien
const pageActivation = (titre, message) => `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title></head>
<body style="font-family:Arial,sans-serif;text-align:center;padding-top:80px"><h2>${titre}</h2><p>${message}</p></body></html>`

// créer un nouvel utilisateur + envoi de l'email d'activation
router.post('/register', emailLimiter, async (req, res) => {
try {
let { email, password, firstname, lastname } = req.body
const user = await User.findOne({ email })
if (user) return res.status(404).send({ success: false, message:
"User already exists" })
const newUser = new User({ email, password, firstname, lastname })
const createdUser = await newUser.save()
delete createdUser._doc.password

// Envoi de l'email d'activation (le compte reste créé même si l'envoi échoue)
let emailSent = true
try {
await envoyerEmailActivation(createdUser, creerLienActivation(createdUser))
} catch (mailErr) {
console.log("Erreur envoi email d'activation :", mailErr.message)
emailSent = false
}

return res.status(201).send({ success: true, emailSent,
message: emailSent ? "Account created successfully, check your email to activate your account"
: "Account created, but the activation email could not be sent",
user: createdUser })
} catch (err) {
console.log(err)
res.status(404).send({ success: false, message: err.message })
}
});

// activer le compte depuis le lien reçu par email
router.get('/activate/:token', async (req, res) => {
try {
const payload = jwt.verify(req.params.token, process.env.SECRET)
if (payload.purpose !== 'activation') throw new Error('Invalid token')
const user = await User.findById(payload.iduser)
if (!user) return res.status(404).send(pageActivation("Compte introuvable", "Ce compte n'existe plus."))
if (!user.isActive) {
user.isActive = true
await user.save()
}
return res.status(200).send(pageActivation("Compte activé ✔", `Bonjour ${user.firstname}, votre compte est activé. Vous pouvez maintenant vous connecter.`))
} catch (err) {
const message = err.name === 'TokenExpiredError'
? "Le lien a expiré. Demandez un nouvel email d'activation."
: "Lien d'activation invalide."
return res.status(400).send(pageActivation("Activation impossible", message))
}
});

// renvoyer l'email d'activation (si le lien a expiré)
router.post('/resend-activation', emailLimiter, async (req, res) => {
try {
const { email } = req.body
const user = await User.findOne({ email })
if (!user) return res.status(404).send({ success: false, message: "Account doesn't exists" })
if (user.isActive) return res.status(400).send({ success: false, message: "Account already active" })
await envoyerEmailActivation(user, creerLienActivation(user))
return res.status(200).send({ success: true, message: "Activation email sent" })
} catch (err) {
return res.status(500).send({ success: false, message: err.message })
}
});

// Secret du lien de réinitialisation : SECRET + mot de passe haché actuel
// => dès que le mot de passe change, l'ancien lien devient invalide (usage unique)
const secretReset = (user) => process.env.SECRET + user.password

// mot de passe oublié : envoie un lien de réinitialisation par email (Brevo)
router.post('/forgot-password', emailLimiter, async (req, res) => {
try {
const { email } = req.body
if (!email) return res.status(400).send({ success: false, message: "Email is required" })
const user = await User.findOne({ email }).select('+password')
// Même réponse que le compte existe ou non : on ne révèle pas les emails inscrits
const reponse = { success: true, message: "If an account exists for this email, a reset link has been sent" }
if (!user) return res.status(200).send(reponse)
const token = jwt.sign({ iduser: user._id, purpose: 'reset' }, secretReset(user), { expiresIn: '15m' })
const lien = `${process.env.FRONT_URL}/reset_password/${user._id}/${token}`
await envoyerEmailReset(user, lien)
return res.status(200).send(reponse)
} catch (err) {
console.log("Erreur mot de passe oublié :", err.message)
return res.status(500).send({ success: false, message: "Reset email could not be sent" })
}
});

// réinitialiser le mot de passe avec le lien reçu par email
router.post('/reset_password/:id/:token', async (req, res) => {
try {
const { id, token } = req.params
const { password } = req.body
if (!password || password.length < 6) {
return res.status(400).send({ success: false, message: "Password must contain at least 6 characters" })}
const user = await User.findById(id).select('+password')
if (!user) return res.status(400).send({ success: false, message: "Invalid or expired link" })
const payload = jwt.verify(token, secretReset(user))
if (payload.purpose !== 'reset' || payload.iduser !== id) throw new Error('Invalid link')
user.password = password // haché par le hook pre('save') du modèle
await user.save()
return res.status(200).send({ success: true, message: "Password updated successfully" })
} catch (err) {
return res.status(400).send({ success: false, message: "Invalid or expired link" })
}
});

// ---------- Profil de l'utilisateur connecté ----------

// mon profil
router.get('/me', verifyToken, async (req, res) => {
const user = await User.findById(req.user.id).select('-password')
if (!user) return res.status(404).send({ success: false, message: "Account doesn't exists" })
res.status(200).send({ success: true, user })
});

// modifier mon prénom et mon nom (l'email et le rôle ne sont pas modifiables ici)
router.put('/me', verifyToken, async (req, res) => {
try {
const { firstname, lastname } = req.body
if (!firstname?.trim() || !lastname?.trim()) return res.status(400).send({ success: false, message: "Firstname and lastname are required" })
const user = await User.findByIdAndUpdate(req.user.id, { firstname: firstname.trim(), lastname: lastname.trim() }, { returnDocument: 'after' }).select('-password')
res.status(200).send({ success: true, user })
} catch (err) {
res.status(400).send({ success: false, message: err.message })
}
});

// changer mon mot de passe (l'ancien est demandé)
router.put('/me/password', verifyToken, async (req, res) => {
try {
const { oldPassword, newPassword } = req.body
if (!newPassword || newPassword.length < 6) return res.status(400).send({ success: false, message: "Password must contain at least 6 characters" })
const user = await User.findById(req.user.id).select('+password')
if (!(await bcrypt.compare(oldPassword || '', user.password)))
return res.status(400).send({ success: false, message: "Current password is incorrect" })
user.password = newPassword // haché par le hook pre('save')
await user.save()
// nouveaux tokens : l'ancien refresh token devient invalide (secret lié au mot de passe)
res.status(200).send({ success: true, message: "Password updated successfully", ...creerTokens(user) })
} catch (err) {
res.status(400).send({ success: false, message: err.message })
}
});

// changer ma photo de profil (champ "image" du formulaire)
router.post('/me/avatar', verifyToken, uploadImage, async (req, res) => {
const user = await User.findByIdAndUpdate(req.user.id, { avatar: urlFichier(req) }, { returnDocument: 'after' }).select('-password')
res.status(200).send({ success: true, user })
});

// ---------- Gestion des utilisateurs (admin) ----------

// afficher la liste des utilisateurs (admin)
router.get('/', verifyToken, authorizeRoles('admin'), async (req, res, )=> {
try {
const users = await User.find().select("-password").sort({ createdAt: -1 });
res.status(200).json(users);
} catch (error) {
res.status(404).json({ message: error.message });
}
});

// Vérifie l'id et interdit à l'admin de se bloquer ou de se rétrograder lui-même
const cibleValide = (req, res) => {
if (!mongoose.isValidObjectId(req.params.id)) { res.status(404).send({ success: false, message: "Account doesn't exists" }); return false }
if (req.params.id === req.user.id) { res.status(400).send({ success: false, message: "You cannot change your own account" }); return false }
return true
}

// activer / désactiver un compte (admin) : body { isActive: true | false }
router.put('/:id/status', verifyToken, authorizeRoles('admin'), async (req, res) => {
if (!cibleValide(req, res)) return
const user = await User.findByIdAndUpdate(req.params.id, { isActive: Boolean(req.body.isActive) }, { returnDocument: 'after' }).select('-password')
if (!user) return res.status(404).send({ success: false, message: "Account doesn't exists" })
res.status(200).send({ success: true, user })
});

// changer le rôle (admin) : body { role: "user" | "admin" }
router.put('/:id/role', verifyToken, authorizeRoles('admin'), async (req, res) => {
if (!cibleValide(req, res)) return
if (!['user', 'admin'].includes(req.body.role)) return res.status(400).send({ success: false, message: "Invalid role" })
const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { returnDocument: 'after' }).select('-password')
if (!user) return res.status(404).send({ success: false, message: "Account doesn't exists" })
res.status(200).send({ success: true, user })
});

// se connecter
router.post('/login', loginLimiter, async (req, res) => {
try {
let { email, password } = req.body
if (!email || !password) {
return res.status(404).send({ success: false, message: "All fields are required" })}
let user = await User.findOne({ email
}).select('+password').select('+isActive')
if (!user) {
return res.status(404).send({ success: false, message: "Account doesn't exists" })
} else {
let isCorrectPassword = await bcrypt.compare(password, user.password)
if (isCorrectPassword) {
if (!user.isActive) return res.status(200).send({ success:
false, message: 'Your account is inactive, please check your email to activate it' })
// tokens créés AVANT de retirer le mot de passe : le refresh token en a besoin
const { token, refreshToken } = creerTokens(user)
delete user._doc.password
return res.status(200).send({ success: true, user, token, refreshToken })
} else {
return res.status(404).send({ success: false, message:
"Please verify your credentials" })
}
}
} catch (err) {
return res.status(404).send({ success: false, message: err.message
})
}
});

// nouveau token à partir du refresh token (appelé par l'intercepteur axios du frontend)
router.post('/refresh-token', async (req, res) => {
try {
const { refreshToken } = req.body
const decoded = jwt.decode(refreshToken) // lecture sans vérification, juste pour trouver l'utilisateur
const user = decoded && mongoose.isValidObjectId(decoded.iduser) && await User.findById(decoded.iduser).select('+password')
if (!user) throw new Error()
const payload = jwt.verify(refreshToken, secretRefresh(user)) // vérification de la signature
if (payload.purpose !== 'refresh' || !user.isActive) throw new Error()
return res.status(200).send({ success: true, ...creerTokens(user) })
} catch {
return res.status(401).send({ success: false, message: "Session expired, please log in again" })
}
});

// connexion avec Google : le frontend envoie le "credential" (jeton signé par Google)
router.post('/google', loginLimiter, async (req, res) => {
if (!process.env.GOOGLE_CLIENT_ID) return res.status(501).send({ success: false, message: "Google login is not configured" })
try {
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
const ticket = await client.verifyIdToken({ idToken: req.body.credential, audience: process.env.GOOGLE_CLIENT_ID })
const { email, email_verified, given_name, family_name, picture } = ticket.getPayload()
if (!email_verified) return res.status(400).send({ success: false, message: "Google email is not verified" })
let user = await User.findOne({ email }).select('+password')
if (!user) {
// premier passage : compte créé et activé (Google a déjà vérifié l'email)
user = await User.create({ email, firstname: given_name || email.split('@')[0], lastname: family_name || '-',
avatar: picture, isActive: true, password: crypto.randomBytes(24).toString('hex') })
} else if (!user.isActive) {
user.isActive = true // l'email est prouvé par Google : on active le compte
await user.save()
}
return res.status(200).send({ success: true, user: sansMotDePasse(user), ...creerTokens(user) })
} catch (err) {
return res.status(401).send({ success: false, message: "Google authentication failed" })
}
});

module.exports = router;
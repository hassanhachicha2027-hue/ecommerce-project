// ============================================================
// Proxy Gemini : POST /api/ia/generate (utilisateur connecté)
// La clé GEMINI_API_KEY reste dans le .env du backend : elle n'est plus
// envoyée au navigateur. Le frontend envoie { contents, config },
// le backend appelle Gemini et renvoie { text, functionCalls, content }.
// ============================================================
const express = require('express')
const router = express.Router()
const { GoogleGenAI } = require('@google/genai')
const { verifyToken } = require('../middleware/verifytoken')

// Modèles essayés dans l'ordre : si l'un est surchargé, on passe au suivant
const MODELES = ['gemini-3.5-flash-lite', 'gemini-3.7-flash', 'gemini-3.5-flash', 'gemini-2.5-flash']

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
// Erreurs temporaires : surcharge (503), quota (429), erreur serveur (500)
const estTemporaire = (err) =>
[429, 500, 503].includes(err?.status) || /UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand/i.test(err?.message ?? '')

const genererAvecRetry = async (ai, params, essaisParModele = 2) => {
for (const model of MODELES) {
for (let i = 0; i < essaisParModele; i++) {
try {
return await ai.models.generateContent({ ...params, model })
} catch (err) {
if (!estTemporaire(err)) throw err
console.warn(`Gemini ${model} indisponible (essai ${i + 1}), nouvel essai...`)
if (i < essaisParModele - 1) await attendre(1000 * 2 ** i)
}
}
}
const err = new Error('The AI service is temporarily overloaded. Please try again in a few moments.')
err.status = 503
throw err
}

router.post('/generate', verifyToken, async (req, res) => {
if (!process.env.GEMINI_API_KEY) return res.status(500).json({ message: 'GEMINI_API_KEY is missing in backend .env' })
const { contents, config } = req.body
if (!Array.isArray(contents)) return res.status(400).json({ message: 'contents is required' })
try {
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: 'v1beta' } })
const response = await genererAvecRetry(ai, { contents, config })
// text et functionCalls sont des "getters" : on les copie pour les envoyer en JSON
res.status(200).json({
text: response.text ?? '',
functionCalls: response.functionCalls ?? null,
content: response.candidates?.[0]?.content ?? null,
})
} catch (err) {
res.status(err.status === 503 ? 503 : 502).json({ message: err.message })
}
})

module.exports = router

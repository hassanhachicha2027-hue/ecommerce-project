// ============================================================
// Upload d'une image (admin) : POST /api/upload, champ "image"
// Réponse : { url } à enregistrer ensuite dans imageart, imagecategorie...
// ============================================================
const express = require('express')
const router = express.Router()
const { verifyToken } = require('../middleware/verifytoken')
const { authorizeRoles } = require('../middleware/userRole')
const { uploadImage, urlFichier } = require('../middleware/upload')

router.post('/', verifyToken, authorizeRoles('admin'), uploadImage, (req, res) => {
res.status(201).json({ url: urlFichier(req) })
})

module.exports = router

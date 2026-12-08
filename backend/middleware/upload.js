// ============================================================
// Upload d'images avec multer
// Les fichiers sont enregistrés dans backend/uploads/
// et servis par Express à l'adresse http://localhost:3001/uploads/<fichier>
// ============================================================
const multer = require('multer')
const path = require('path')
const fs = require('fs')

const DOSSIER = path.join(__dirname, '..', 'uploads')
fs.mkdirSync(DOSSIER, { recursive: true })

// Nom du fichier : date + nombre aléatoire + extension d'origine (évite les doublons)
const storage = multer.diskStorage({
    destination: DOSSIER,
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase()
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`)
    },
})

// On n'accepte que des images
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const fileFilter = (req, file, cb) => {
    if (TYPES.includes(file.mimetype)) cb(null, true)
    else cb(new Error('Only images are allowed (jpg, png, webp, gif)'))
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024 } }) // 2 Mo maximum

// Middleware : un seul fichier dans le champ "image", erreurs renvoyées en 400
const uploadImage = (req, res, next) => {
    upload.single('image')(req, res, (err) => {
        if (err) return res.status(400).send({ success: false, message: err.code === 'LIMIT_FILE_SIZE' ? 'Image too large (2 MB max)' : err.message })
        if (!req.file) return res.status(400).send({ success: false, message: 'No image sent' })
        next()
    })
}

// Adresse publique du fichier enregistré
const urlFichier = (req) => `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`

module.exports = { uploadImage, urlFichier }

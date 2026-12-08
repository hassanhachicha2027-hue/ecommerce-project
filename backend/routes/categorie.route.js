var express = require('express');
var router = express.Router();
// Créer une instance de categorie.
const Categorie = require('../models/categorie');
const { verifyToken } = require('../middleware/verifytoken');
const { authorizeRoles } = require('../middleware/userRole');
// routes d'écriture réservées aux administrateurs
const admin = [verifyToken, authorizeRoles('admin')];

// afficher la liste des categories.
router.get('/', async (req, res )=> {
    try {
const cat = await Categorie.find({}, null, {sort: {'_id': -1}})

res.status(200).json(cat);
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// créer un nouvelle catégorie
router.post('/', admin, async (req, res) => {

const newCategorie = new Categorie(req.body)
try {
await newCategorie.save();
res.status(200).json(newCategorie );
} catch (error) {
res.status(404).json({ message: error.message });
}

});
// chercher une catégorie
router.get('/:categorieId',async(req, res)=>{
    try {
const cat = await Categorie.findById(req.params.categorieId);

res.status(200).json(cat);
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// modifier une catégorie
router.put('/:categorieId', admin, async (req, res)=> {
    try {
const cat1 = await Categorie.findByIdAndUpdate(
req.params.categorieId,
{ $set: req.body },
{ new: true }
);
res.status(200).json(cat1);
} catch (error) {
res.status(404).json({ message: error.message });
}
});
// Supprimer une catégorie
router.delete('/:categorieId', admin, async (req, res)=> {
//const id = req.params.categorieId;
await Categorie.findByIdAndDelete(req.params.categorieId);
res.json({ message: "categorie deleted successfully." });
});
module.exports = router;
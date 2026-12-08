// Envoi d'une image au backend (admin) : renvoie son adresse publique
import api from "./api"

export const uploadImage = async (fichier) => {
    const form = new FormData()
    form.append("image", fichier) // même nom de champ que upload.single('image') côté backend
    const res = await api.post("/upload", form)
    return res.data.url
}

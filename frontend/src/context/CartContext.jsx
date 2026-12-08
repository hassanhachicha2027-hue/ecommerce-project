// ============================================================
// Contexte du panier : partagé par les cartes articles, le menu (badge),
// la page Panier et la page Commande. Enregistré dans le localStorage
// pour survivre au rechargement de la page.
// ============================================================
import { createContext, useCallback, useContext, useEffect, useState } from "react"

const CartContext = createContext(null)

// Lecture du panier enregistré (tableau vide s'il n'existe pas ou est illisible)
const lirePanier = () => {
    try {
        return JSON.parse(localStorage.getItem("cart")) || []
    } catch {
        return []
    }
}

export const CartProvider = ({ children }) => {
    // une ligne : { _id, designation, prix, imageart, qtestock, quantite }
    const [items, setItems] = useState(lirePanier)

    // à chaque modification : sauvegarde dans le localStorage
    useEffect(() => {
        localStorage.setItem("cart", JSON.stringify(items))
    }, [items])

    // ajoute un article (ou augmente sa quantité), sans dépasser le stock
    const ajouter = (article, quantite = 1) =>
        setItems((prev) => {
            const max = article.qtestock ?? Infinity
            const ligne = prev.find((i) => i._id === article._id)
            if (ligne) return prev.map((i) => (i._id === article._id ? { ...i, quantite: Math.min(i.quantite + quantite, max) } : i))
            const { _id, designation, prix, imageart, qtestock } = article
            return [...prev, { _id, designation, prix, imageart, qtestock, quantite: Math.min(quantite, max) }]
        })

    const modifierQuantite = (id, quantite) =>
        setItems((prev) => prev.map((i) => (i._id === id ? { ...i, quantite: Math.max(1, Math.min(quantite, i.qtestock ?? quantite)) } : i)))

    const retirer = (id) => setItems((prev) => prev.filter((i) => i._id !== id))
    // useCallback : fonction stable (utilisée dans un useEffect de CommandeSucces)
    const vider = useCallback(() => setItems([]), [])

    const nombre = items.reduce((s, i) => s + i.quantite, 0)          // nombre d'articles (badge du menu)
    const total = items.reduce((s, i) => s + (i.prix || 0) * i.quantite, 0)

    return (
        <CartContext.Provider value={{ items, ajouter, modifierQuantite, retirer, vider, nombre, total }}>
            {children}
        </CartContext.Provider>
    )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext)

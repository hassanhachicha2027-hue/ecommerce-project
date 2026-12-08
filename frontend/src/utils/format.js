// Fonctions d'affichage partagées par plusieurs pages

// 1234.5 -> "1 234,500 TND"
export const prixTND = (n) =>
    `${Number(n || 0).toLocaleString("fr-TN", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} TND`

// date ISO -> "08/12/2026 09:45"
export const dateFr = (d) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })

// numéro court d'une commande : 6 derniers caractères de l'id
export const numeroCommande = (id) => String(id).slice(-6).toUpperCase()

// statuts d'une commande : libellé et couleur Bootstrap
export const STATUTS = {
    en_attente: { label: "En attente", bg: "secondary" },
    confirmee: { label: "Confirmée", bg: "primary" },
    expediee: { label: "Expédiée", bg: "info" },
    livree: { label: "Livrée", bg: "success" },
    annulee: { label: "Annulée", bg: "danger" },
}

export const PAIEMENTS = {
    en_attente: { label: "Non payée", bg: "warning" },
    paye: { label: "Payée", bg: "success" },
    echoue: { label: "Paiement échoué", bg: "danger" },
}

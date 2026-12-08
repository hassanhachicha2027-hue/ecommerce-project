// ============================================================
// Instance axios commune à toute l'application
// - ajoute automatiquement le token (localStorage) dans l'en-tête Authorization
// - token refusé (expiré) : demande un nouveau token avec le refresh token,
//   puis rejoue la requête ; si c'est impossible, déconnecte l'utilisateur
// ============================================================
import axios from "axios"

// Adresse du backend : VITE_BACKEND_URL (fichier .env, production) ou serveur local
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3001"
export const API_URL = `${BACKEND_URL}/api`

const api = axios.create({ baseURL: API_URL })

// Lit la date d'expiration d'un token JWT (en millisecondes), 0 si illisible
export const expiration = (token) => {
    try {
        const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
        return JSON.parse(atob(payload)).exp * 1000
    } catch {
        return 0
    }
}

// Demande un nouveau token au backend avec le refresh token
// (une seule demande à la fois, même si plusieurs requêtes échouent ensemble)
let refreshEnCours = null
const rafraichir = () => {
    refreshEnCours ??= (async () => {
        const refreshToken = localStorage.getItem("refreshToken")
        if (!refreshToken) throw new Error("Pas de refresh token")
        // axios et non api : cette requête ne doit pas passer par les intercepteurs
        const res = await axios.post(`${API_URL}/users/refresh-token`, { refreshToken })
        localStorage.setItem("token", res.data.token)
        localStorage.setItem("refreshToken", res.data.refreshToken)
        return res.data.token
    })().finally(() => (refreshEnCours = null))
    return refreshEnCours
}

// Token utilisable tout de suite : renouvelé s'il expire dans moins de 30 secondes
// (utilisé par le client MCP, qui n'utilise pas axios)
export const getValidToken = async () => {
    const token = localStorage.getItem("token")
    if (token && expiration(token) > Date.now() + 30000) return token
    try {
        return await rafraichir()
    } catch {
        return token
    }
}

// Session terminée : on vide le localStorage et on retourne à la connexion
const deconnecter = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("refreshToken")
    localStorage.removeItem("user")
    window.location.href = "/login?expired=1"
}

// Avant chaque requête : ajout du token s'il existe
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token")
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// Après chaque réponse : token refusé => refresh puis nouvel essai (une seule fois)
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const { config, response } = error
        const tokenRefuse = response?.status === 403 && /token/i.test(response?.data?.message ?? "")
        if (tokenRefuse && !config._dejaRejouee) {
            config._dejaRejouee = true
            try {
                const token = await rafraichir()
                config.headers.Authorization = `Bearer ${token}`
                return api(config) // on rejoue la requête avec le nouveau token
            } catch {
                deconnecter()
            }
        } else if (tokenRefuse) {
            deconnecter()
        }
        return Promise.reject(error)
    }
)

export default api

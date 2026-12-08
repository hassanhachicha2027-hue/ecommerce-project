// ============================================================
// Services d'authentification : appels à /api/users et gestion du localStorage
// ============================================================
import api, { expiration } from "./api"

// Enregistre la session : token (1h), refreshToken (7 jours) et utilisateur
export const saveSession = ({ token, refreshToken, user }) => {
    if (token) localStorage.setItem("token", token)
    if (refreshToken) localStorage.setItem("refreshToken", refreshToken)
    if (user) localStorage.setItem("user", JSON.stringify(user))
}

// Inscription : le backend crée le compte (inactif) et envoie l'email d'activation
export const register = async (user) => {
    const res = await api.post("/users/register", user)
    return res.data // { success, emailSent, message, user }
}

// Connexion : en cas de succès, on garde la session dans le localStorage
export const login = async (email, password) => {
    const res = await api.post("/users/login", { email, password })
    if (res.data.success) saveSession(res.data)
    return res.data // { success, user, token, refreshToken } ou { success: false, message }
}

// Connexion avec Google : credential = jeton signé par Google, vérifié par le backend
export const loginGoogle = async (credential) => {
    const res = await api.post("/users/google", { credential })
    if (res.data.success) saveSession(res.data)
    return res.data
}

// Renvoyer l'email d'activation
export const resendActivation = async (email) => {
    const res = await api.post("/users/resend-activation", { email })
    return res.data
}

// Mot de passe oublié : le backend envoie un lien de réinitialisation par email
export const forgotPassword = async (email) => {
    const res = await api.post("/users/forgot-password", { email })
    return res.data // { success, message }
}

// Nouveau mot de passe : id et token viennent du lien reçu par email
export const resetPassword = async (id, token, password) => {
    const res = await api.post(`/users/reset_password/${id}/${token}`, { password })
    return res.data // { success, message }
}

// ---------- Profil ----------
export const updateProfile = async (firstname, lastname) => {
    const res = await api.put("/users/me", { firstname, lastname })
    saveSession(res.data)
    return res.data.user
}

export const changePassword = async (oldPassword, newPassword) => {
    const res = await api.put("/users/me/password", { oldPassword, newPassword })
    saveSession(res.data) // nouveaux tokens : l'ancien refresh token n'est plus valable
    return res.data
}

// Envoi d'un fichier : FormData avec le champ "image" (multipart/form-data)
export const uploadAvatar = async (fichier) => {
    const form = new FormData()
    form.append("image", fichier)
    const res = await api.post("/users/me/avatar", form)
    saveSession(res.data)
    return res.data.user
}

// Déconnexion : on supprime simplement la session
export const logout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("refreshToken")
    localStorage.removeItem("user")
}

// Session encore valable ? token non expiré, ou refresh token non expiré
// (dans ce cas l'intercepteur obtiendra un nouveau token à la prochaine requête)
export const isAuthenticated = () => {
    const maintenant = Date.now()
    return expiration(localStorage.getItem("token") ?? "") > maintenant
        || expiration(localStorage.getItem("refreshToken") ?? "") > maintenant
}

// Utilisateur connecté (ou null)
export const getUser = () => {
    if (!isAuthenticated()) return null
    try {
        return JSON.parse(localStorage.getItem("user"))
    } catch {
        return null
    }
}

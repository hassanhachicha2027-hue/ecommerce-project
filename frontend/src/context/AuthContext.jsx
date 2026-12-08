// ============================================================
// Contexte d'authentification : partage l'utilisateur connecté
// entre tous les composants (Menu, routes protégées, pages...)
// ============================================================
import { createContext, useContext, useState } from "react"
import * as authService from "../services/authService"

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
    // au démarrage : utilisateur lu depuis le localStorage (si la session est encore valide)
    const [user, setUser] = useState(() => authService.getUser())

    const login = async (email, password) => {
        const data = await authService.login(email, password)
        if (data.success) setUser(data.user)
        return data
    }

    // connexion avec Google (credential renvoyé par le bouton Google)
    const loginGoogle = async (credential) => {
        const data = await authService.loginGoogle(credential)
        if (data.success) setUser(data.user)
        return data
    }

    // après une modification du profil (nom, avatar) : le menu se met à jour
    const updateUser = (nouveau) => setUser(nouveau)

    const logout = () => {
        authService.logout()
        setUser(null)
    }

    return <AuthContext.Provider value={{ user, login, loginGoogle, updateUser, logout }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

// Bouton "Se connecter avec Google" (affiché seulement si VITE_GOOGLE_CLIENT_ID est défini)
// Google renvoie un "credential" (jeton JWT signé par Google) que le backend vérifie
import { GoogleLogin } from "@react-oauth/google"
import { useAuth } from "../../context/AuthContext"

const GoogleButton = ({ onSuccess, onError }) => {
    const { loginGoogle } = useAuth()
    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) return null

    const reussite = async ({ credential }) => {
        try {
            const data = await loginGoogle(credential)
            if (data.success) onSuccess()
        } catch {
            onError("Connexion avec Google impossible")
        }
    }

    return (
        <div className="d-flex justify-content-center">
            <GoogleLogin onSuccess={reussite} onError={() => onError("Connexion avec Google annulée")} text="signin_with" locale="fr" />
        </div>
    )
}

export default GoogleButton

// Fournisseur Google : chargé seulement si VITE_GOOGLE_CLIENT_ID est défini dans le .env
// (sinon le script de Google n'est pas téléchargé et le bouton n'est pas affiché)
import { GoogleOAuthProvider } from "@react-oauth/google"

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

const GoogleProvider = ({ children }) =>
    GOOGLE_CLIENT_ID ? <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>{children}</GoogleOAuthProvider> : children

export default GoogleProvider

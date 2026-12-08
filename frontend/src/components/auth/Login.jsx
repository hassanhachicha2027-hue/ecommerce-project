import { useState } from "react"
import { Link, useLocation, useNavigate, useSearchParams } from "react-router"
import { Alert, Button, Card, Container, Form, Spinner } from "react-bootstrap"
import { useAuth } from "../../context/AuthContext"
import { resendActivation } from "../../services/authService"
import GoogleButton from "./GoogleButton"

// Traduction des messages renvoyés par le backend
const MESSAGES = {
    "Your account is inactive, please check your email to activate it": "Votre compte n'est pas encore activé. Cliquez sur le lien reçu par email.",
    "Please verify your credentials": "Email ou mot de passe incorrect",
    "Account doesn't exists": "Aucun compte n'existe avec cet email",
    "All fields are required": "Tous les champs sont obligatoires",
    "Too many login attempts, please try again in 15 minutes": "Trop de tentatives de connexion : réessayez dans 15 minutes",
}
const traduire = (message) => MESSAGES[message] || message

const Login = () => {
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [erreur, setErreur] = useState("")
    const [info, setInfo] = useState("")
    const [compteInactif, setCompteInactif] = useState(false)
    const [chargement, setChargement] = useState(false)

    const { login } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const [params] = useSearchParams()
    const pageDemandee = location.state?.from || "/articlecl"

    const handleSubmit = async (e) => {
        e.preventDefault()
        setErreur(""); setInfo(""); setCompteInactif(false)
        setChargement(true)
        try {
            const data = await login(email, password)
            if (data.success) {
                navigate(pageDemandee, { replace: true })
            } else {
                // compte pas encore activé : le backend répond 200 avec success: false
                setErreur(traduire(data.message))
                setCompteInactif(/inactive/i.test(data.message))
            }
        } catch (err) {
            setErreur(traduire(err.response?.data?.message) || "Serveur injoignable")
        } finally {
            setChargement(false)
        }
    }

    const handleResend = async () => {
        setErreur(""); setInfo("")
        try {
            const data = await resendActivation(email)
            setInfo("Un nouvel email d'activation a été envoyé à " + email)
            setCompteInactif(!data.success)
        } catch (err) {
            setErreur(err.response?.data?.message || "Envoi impossible")
        }
    }

    return (
        <Container className="my-5" style={{ maxWidth: 440 }}>
            <Card className="shadow-sm">
                <Card.Body className="p-4">
                    <h2 className="mb-4 text-center">Connexion</h2>

                    {params.get("expired") && !erreur && (
                        <Alert variant="warning">Votre session a expiré, reconnectez-vous.</Alert>
                    )}
                    {params.get("reset") && !erreur && (
                        <Alert variant="success">Mot de passe modifié. Connectez-vous avec le nouveau mot de passe.</Alert>
                    )}
                    {erreur && (
                        <Alert variant="danger">
                            {erreur}
                            {compteInactif && (
                                <div className="mt-2">
                                    <Button size="sm" variant="outline-danger" onClick={handleResend}>
                                        Renvoyer l'email d'activation
                                    </Button>
                                </div>
                            )}
                        </Alert>
                    )}
                    {info && <Alert variant="success">{info}</Alert>}

                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3" controlId="loginEmail">
                            <Form.Label>Email</Form.Label>
                            <Form.Control type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                        </Form.Group>
                        <Form.Group className="mb-2" controlId="loginPassword">
                            <Form.Label>Mot de passe</Form.Label>
                            <Form.Control type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        </Form.Group>
                        <div className="text-end mb-3">
                            <Link to="/forgot-password" className="small">Mot de passe oublié ?</Link>
                        </div>
                        <Button type="submit" className="w-100" disabled={chargement}>
                            {chargement ? <Spinner size="sm" /> : "Se connecter"}
                        </Button>
                    </Form>

                    {/* Connexion avec Google (seulement si VITE_GOOGLE_CLIENT_ID est configuré) */}
                    {import.meta.env.VITE_GOOGLE_CLIENT_ID && <div className="text-center text-muted small my-3">ou</div>}
                    <GoogleButton onSuccess={() => navigate(pageDemandee, { replace: true })} onError={setErreur} />

                    <p className="text-center mt-3 mb-0">
                        Pas encore de compte ? <Link to="/register">S'inscrire</Link>
                    </p>
                </Card.Body>
            </Card>
        </Container>
    )
}

export default Login

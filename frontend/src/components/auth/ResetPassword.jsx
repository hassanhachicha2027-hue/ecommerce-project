import { useState } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { Alert, Button, Card, Container, Form, Spinner } from "react-bootstrap"
import { resetPassword } from "../../services/authService"

// Page ouverte depuis le lien reçu par email : /reset_password/:id/:token
const ResetPassword = () => {
    const { id, token } = useParams()
    const navigate = useNavigate()
    const [password, setPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [erreur, setErreur] = useState("")
    const [lienInvalide, setLienInvalide] = useState(false)
    const [chargement, setChargement] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setErreur("")
        if (password.length < 6) return setErreur("Le mot de passe doit contenir au moins 6 caractères")
        if (password !== confirm) return setErreur("Les deux mots de passe ne sont pas identiques")
        setChargement(true)
        try {
            await resetPassword(id, token, password)
            navigate("/login?reset=1", { replace: true })
        } catch (err) {
            // 400 "Invalid or expired link" : lien expiré, déjà utilisé ou modifié
            setLienInvalide(err.response?.data?.message === "Invalid or expired link")
            setErreur(err.response ? "Ce lien est invalide ou a expiré." : "Serveur injoignable")
        } finally {
            setChargement(false)
        }
    }

    return (
        <Container className="my-5" style={{ maxWidth: 440 }}>
            <Card className="shadow-sm">
                <Card.Body className="p-4">
                    <h2 className="mb-4 text-center">Nouveau mot de passe</h2>

                    {erreur && (
                        <Alert variant="danger">
                            {erreur}
                            {lienInvalide && <div className="mt-2"><Link to="/forgot-password">Demander un nouveau lien</Link></div>}
                        </Alert>
                    )}

                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3" controlId="resetPassword">
                            <Form.Label>Nouveau mot de passe</Form.Label>
                            <Form.Control type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        </Form.Group>
                        <Form.Group className="mb-4" controlId="resetConfirm">
                            <Form.Label>Confirmer le mot de passe</Form.Label>
                            <Form.Control type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                        </Form.Group>
                        <Button type="submit" variant="success" className="w-100" disabled={chargement}>
                            {chargement ? <Spinner size="sm" /> : "Enregistrer"}
                        </Button>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    )
}

export default ResetPassword

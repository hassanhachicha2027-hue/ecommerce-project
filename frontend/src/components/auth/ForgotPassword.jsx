import { useState } from "react"
import { Link } from "react-router"
import { Alert, Button, Card, Container, Form, Spinner } from "react-bootstrap"
import { forgotPassword } from "../../services/authService"

// Page "Mot de passe oublié" : l'utilisateur saisit son email
const ForgotPassword = () => {
    const [email, setEmail] = useState("")
    const [envoye, setEnvoye] = useState(false)
    const [erreur, setErreur] = useState("")
    const [chargement, setChargement] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setErreur("")
        setChargement(true)
        try {
            await forgotPassword(email)
            setEnvoye(true)
        } catch (err) {
            setErreur(err.response ? "L'email n'a pas pu être envoyé, réessayez plus tard." : "Serveur injoignable")
        } finally {
            setChargement(false)
        }
    }

    return (
        <Container className="my-5" style={{ maxWidth: 440 }}>
            <Card className="shadow-sm">
                <Card.Body className="p-4">
                    <h2 className="mb-3 text-center">Mot de passe oublié</h2>

                    {envoye ? (
                        // Même message que le compte existe ou non (le backend ne le révèle pas)
                        <Alert variant="success">
                            Si un compte existe pour <strong>{email}</strong>, un email contenant un lien de
                            réinitialisation vient d'être envoyé. Le lien est valable 15 minutes.
                        </Alert>
                    ) : (
                        <>
                            <p className="text-muted">Saisissez votre email : vous recevrez un lien pour choisir un nouveau mot de passe.</p>
                            {erreur && <Alert variant="danger">{erreur}</Alert>}
                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-4" controlId="forgotEmail">
                                    <Form.Label>Email</Form.Label>
                                    <Form.Control type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                                </Form.Group>
                                <Button type="submit" variant="success" className="w-100" disabled={chargement}>
                                    {chargement ? <Spinner size="sm" /> : "Envoyer le lien"}
                                </Button>
                            </Form>
                        </>
                    )}

                    <p className="text-center mt-3 mb-0">
                        <Link to="/login">Retour à la connexion</Link>
                    </p>
                </Card.Body>
            </Card>
        </Container>
    )
}

export default ForgotPassword

import { useState } from "react"
import { Link } from "react-router"
import { Alert, Button, Card, Col, Container, Form, Row, Spinner } from "react-bootstrap"
import { register } from "../../services/authService"

const Register = () => {
    const [form, setForm] = useState({ firstname: "", lastname: "", email: "", password: "", confirm: "" })
    const [erreur, setErreur] = useState("")
    const [resultat, setResultat] = useState(null) // réponse du backend après inscription
    const [chargement, setChargement] = useState(false)

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const handleSubmit = async (e) => {
        e.preventDefault()
        setErreur("")
        if (form.password.length < 6) return setErreur("Le mot de passe doit contenir au moins 6 caractères")
        if (form.password !== form.confirm) return setErreur("Les mots de passe ne correspondent pas")

        setChargement(true)
        try {
            // on n'envoie pas la confirmation au backend
            const { firstname, lastname, email, password } = form
            const data = await register({ firstname, lastname, email, password })
            setResultat(data)
        } catch (err) {
            const message = err.response?.data?.message
            setErreur(message === "User already exists" ? "Un compte existe déjà avec cet email" : message || "Serveur injoignable")
        } finally {
            setChargement(false)
        }
    }

    // Après l'inscription : on demande de consulter la boîte mail
    if (resultat) {
        return (
            <Container className="my-5" style={{ maxWidth: 520 }}>
                <Card className="shadow-sm">
                    <Card.Body className="p-4 text-center">
                        <h2 className="mb-3">Inscription réussie</h2>
                        {resultat.emailSent ? (
                            <Alert variant="success">
                                Un email d'activation a été envoyé à <strong>{resultat.user.email}</strong>.<br />
                                Cliquez sur le lien qu'il contient pour activer votre compte (pensez à regarder dans les spams).
                            </Alert>
                        ) : (
                            <Alert variant="warning">
                                Votre compte est créé, mais l'email d'activation n'a pas pu être envoyé.
                                Vous pourrez le renvoyer depuis la page de connexion.
                            </Alert>
                        )}
                        <Button as={Link} to="/login">Aller à la connexion</Button>
                    </Card.Body>
                </Card>
            </Container>
        )
    }

    return (
        <Container className="my-5" style={{ maxWidth: 520 }}>
            <Card className="shadow-sm">
                <Card.Body className="p-4">
                    <h2 className="mb-4 text-center">Créer un compte</h2>
                    {erreur && <Alert variant="danger">{erreur}</Alert>}

                    <Form onSubmit={handleSubmit}>
                        <Row>
                            <Col sm={6}>
                                <Form.Group className="mb-3" controlId="regFirstname">
                                    <Form.Label>Prénom</Form.Label>
                                    <Form.Control name="firstname" required value={form.firstname} onChange={handleChange} />
                                </Form.Group>
                            </Col>
                            <Col sm={6}>
                                <Form.Group className="mb-3" controlId="regLastname">
                                    <Form.Label>Nom</Form.Label>
                                    <Form.Control name="lastname" required value={form.lastname} onChange={handleChange} />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Form.Group className="mb-3" controlId="regEmail">
                            <Form.Label>Email</Form.Label>
                            <Form.Control type="email" name="email" required value={form.email} onChange={handleChange} />
                        </Form.Group>
                        <Form.Group className="mb-3" controlId="regPassword">
                            <Form.Label>Mot de passe</Form.Label>
                            <Form.Control type="password" name="password" required value={form.password} onChange={handleChange} />
                        </Form.Group>
                        <Form.Group className="mb-4" controlId="regConfirm">
                            <Form.Label>Confirmer le mot de passe</Form.Label>
                            <Form.Control type="password" name="confirm" required value={form.confirm} onChange={handleChange} />
                        </Form.Group>
                        <Button type="submit" className="w-100" disabled={chargement}>
                            {chargement ? <Spinner size="sm" /> : "S'inscrire"}
                        </Button>
                    </Form>

                    <p className="text-center mt-3 mb-0">
                        Déjà inscrit ? <Link to="/login">Se connecter</Link>
                    </p>
                </Card.Body>
            </Card>
        </Container>
    )
}

export default Register

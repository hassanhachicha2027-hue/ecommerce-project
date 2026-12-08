// Page Commande : adresse de livraison, mode de paiement, validation
// Paiement par carte : redirection vers la page de paiement Stripe
import { useEffect, useState } from "react"
import { Link, useNavigate } from "react-router"
import { Alert, Button, Card, Col, Form, Row, Spinner } from "react-bootstrap"
import api from "../../services/api"
import { useCart } from "../../context/CartContext"
import { useAuth } from "../../context/AuthContext"
import { prixTND } from "../../utils/format"

// Messages du backend traduits
const MESSAGES = { "Card payment is not available": "Le paiement par carte n'est pas disponible." }
const traduire = (m = "") => MESSAGES[m] || m.replace("Insufficient stock for", "Stock insuffisant pour") || "Commande impossible"

const Commande = () => {
    const { items, total, vider } = useCart()
    const { user } = useAuth()
    const navigate = useNavigate()
    const [livraison, setLivraison] = useState({ nom: `${user.firstname} ${user.lastname}`, telephone: "", adresse: "", ville: "" })
    const [paiement, setPaiement] = useState("livraison")
    const [stripeActif, setStripeActif] = useState(false)
    const [erreur, setErreur] = useState("")
    const [chargement, setChargement] = useState(false)

    // le paiement par carte n'est proposé que si le backend a une clé Stripe
    useEffect(() => {
        api.get("/orders/config").then((res) => setStripeActif(res.data.stripe)).catch(() => {})
    }, [])

    if (items.length === 0) return <div className="container my-4"><Alert variant="info">Votre panier est vide. <Link to="/articlecl">Voir les articles</Link></Alert></div>

    const changer = (e) => setLivraison({ ...livraison, [e.target.name]: e.target.value })

    const commander = async (e) => {
        e.preventDefault()
        setErreur("")
        setChargement(true)
        try {
            // seuls l'id et la quantité sont envoyés : le prix est lu dans la base par le backend
            const lignes = items.map((i) => ({ article: i._id, quantite: i.quantite }))
            const { data } = await api.post("/orders", { lignes, livraison, paiement })
            if (data.url) {
                window.location.href = data.url // page de paiement Stripe (le panier est vidé après le paiement)
                return
            }
            vider()
            navigate(`/commande/succes?order=${data.order._id}`)
        } catch (err) {
            setErreur(traduire(err.response?.data?.message))
            setChargement(false)
        }
    }

    return (
        <div className="container my-4">
            <h1>Finaliser la commande</h1>
            <Row className="g-4 mt-1">
                <Col md={7}>
                    <Form onSubmit={commander}>
                        <h5>Adresse de livraison</h5>
                        <Row className="g-2 mb-3">
                            <Col sm={6}><Form.Group controlId="cmdNom"><Form.Label>Nom complet</Form.Label><Form.Control name="nom" required value={livraison.nom} onChange={changer} /></Form.Group></Col>
                            <Col sm={6}><Form.Group controlId="cmdTel"><Form.Label>Téléphone</Form.Label><Form.Control name="telephone" required pattern="[0-9 +]{8,15}" value={livraison.telephone} onChange={changer} /></Form.Group></Col>
                            <Col sm={8}><Form.Group controlId="cmdAdresse"><Form.Label>Adresse</Form.Label><Form.Control name="adresse" required value={livraison.adresse} onChange={changer} /></Form.Group></Col>
                            <Col sm={4}><Form.Group controlId="cmdVille"><Form.Label>Ville</Form.Label><Form.Control name="ville" required value={livraison.ville} onChange={changer} /></Form.Group></Col>
                        </Row>
                        <h5>Paiement</h5>
                        <Form.Check type="radio" id="payLivraison" name="paiement" label="Paiement à la livraison"
                            checked={paiement === "livraison"} onChange={() => setPaiement("livraison")} />
                        <Form.Check type="radio" id="payCarte" name="paiement" disabled={!stripeActif}
                            label={stripeActif ? "Carte bancaire (Stripe)" : "Carte bancaire (non configurée sur ce serveur)"}
                            checked={paiement === "carte"} onChange={() => setPaiement("carte")} />
                        {erreur && <Alert variant="danger" className="mt-3">{erreur}</Alert>}
                        <Button type="submit" size="lg" className="mt-3" disabled={chargement}>
                            {chargement ? <Spinner size="sm" /> : paiement === "carte" ? "Payer par carte" : "Confirmer la commande"}
                        </Button>
                    </Form>
                </Col>
                <Col md={5}>
                    <Card>
                        <Card.Header>Récapitulatif</Card.Header>
                        <Card.Body>
                            {items.map((i) => (
                                <div key={i._id} className="d-flex justify-content-between small mb-1">
                                    <span>{i.quantite} × {i.designation}</span><span>{prixTND(i.prix * i.quantite)}</span>
                                </div>
                            ))}
                            <hr />
                            <div className="d-flex justify-content-between fs-5"><span>Total</span><strong>{prixTND(total)}</strong></div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </div>
    )
}

export default Commande

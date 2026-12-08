// Page affichée après une commande
// ?order=<id>                    : commande payable à la livraison
// ?order=<id>&session_id=<...>   : retour de Stripe après paiement => vérification
// ?order=<id>&annule=1           : paiement abandonné sur Stripe => commande annulée
import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router"
import { Alert, Badge, Card, Spinner } from "react-bootstrap"
import api from "../../services/api"
import { useCart } from "../../context/CartContext"
import { PAIEMENTS, STATUTS, numeroCommande, prixTND } from "../../utils/format"

const CommandeSucces = () => {
    const [params] = useSearchParams()
    const { vider } = useCart()
    const [order, setOrder] = useState(null)
    const [erreur, setErreur] = useState("")
    const id = params.get("order"), sessionId = params.get("session_id"), annule = params.get("annule")

    useEffect(() => {
        const charger = () => api.get(`/orders/${id}`).then((res) => setOrder(res.data))
        let action
        if (sessionId) {
            // retour de Stripe : le backend demande à Stripe si la session est payée
            action = api.post(`/orders/${id}/verify-payment`).then((res) => {
                setOrder(res.data)
                if (res.data.paiementStatut === "paye") vider()
            })
        } else if (annule) {
            // paiement abandonné : la commande est annulée et le stock rendu (le panier est conservé)
            action = api.put(`/orders/${id}/cancel`).catch(() => {}).then(charger)
        } else {
            action = charger()
        }
        action.catch(() => setErreur("Commande introuvable"))
    }, [id, sessionId, annule, vider])

    if (erreur) return <div className="container my-4"><Alert variant="danger">{erreur}</Alert></div>
    if (!order) return <div className="text-center my-5"><Spinner /></div>

    const paye = order.paiementStatut === "paye"
    return (
        <div className="container my-4" style={{ maxWidth: 700 }}>
            {order.statut === "annulee"
                ? <Alert variant="warning">Le paiement a été abandonné : la commande n° {numeroCommande(order._id)} est annulée. Votre panier est conservé. <Link to="/panier">Retour au panier</Link></Alert>
                : <Alert variant="success">
                    <h4 className="alert-heading">Merci pour votre commande !</h4>
                    Commande n° <strong>{numeroCommande(order._id)}</strong> enregistrée.
                    {order.paiement === "carte" ? (paye ? " Paiement reçu." : " Paiement en cours de vérification.") : " Vous paierez à la livraison."}
                    {" "}Un email de confirmation vous a été envoyé.
                </Alert>}
            <Card>
                <Card.Body>
                    <p className="mb-2">
                        <Badge bg={STATUTS[order.statut].bg} className="me-2">{STATUTS[order.statut].label}</Badge>
                        <Badge bg={PAIEMENTS[order.paiementStatut].bg}>{PAIEMENTS[order.paiementStatut].label}</Badge>
                    </p>
                    {order.lignes.map((l) => (
                        <div key={l.article} className="d-flex justify-content-between">
                            <span>{l.quantite} × {l.designation}</span><span>{prixTND(l.prix * l.quantite)}</span>
                        </div>
                    ))}
                    <hr />
                    <div className="d-flex justify-content-between fs-5"><span>Total</span><strong>{prixTND(order.total)}</strong></div>
                    <p className="small text-muted mt-2 mb-0">Livraison : {order.livraison.nom}, {order.livraison.adresse}, {order.livraison.ville} — {order.livraison.telephone}</p>
                </Card.Body>
            </Card>
            <p className="mt-3"><Link to="/mes-commandes">Voir mes commandes</Link> · <Link to="/articlecl">Continuer mes achats</Link></p>
        </div>
    )
}

export default CommandeSucces

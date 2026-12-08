// Historique des commandes du client connecté, avec annulation possible
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { Alert, Badge, Button, Card, Spinner } from "react-bootstrap"
import api from "../../services/api"
import { PAIEMENTS, STATUTS, dateFr, numeroCommande, prixTND } from "../../utils/format"

const MesCommandes = () => {
    const [orders, setOrders] = useState(null)
    const [erreur, setErreur] = useState("")

    const charger = () => api.get("/orders/mine").then((res) => setOrders(res.data))

    useEffect(() => {
        api.get("/orders/mine").then((res) => setOrders(res.data))
            .catch(() => setErreur("Impossible de charger vos commandes"))
    }, [])

    // annulation : seulement pour une commande "en attente" (le stock est rendu)
    const annuler = async (id) => {
        if (!window.confirm("Annuler cette commande ?")) return
        try {
            await api.put(`/orders/${id}/cancel`)
            charger()
        } catch {
            setErreur("Cette commande ne peut plus être annulée")
        }
    }

    if (!orders && !erreur) return <div className="text-center my-5"><Spinner /></div>

    return (
        <div className="container my-4">
            <h1>Mes commandes</h1>
            {erreur && <Alert variant="danger">{erreur}</Alert>}
            {orders?.length === 0 && <Alert variant="info">Aucune commande pour le moment. <Link to="/articlecl">Voir les articles</Link></Alert>}
            {orders?.map((o) => (
                <Card key={o._id} className="mb-3 shadow-sm">
                    <Card.Header className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <span><strong>N° {numeroCommande(o._id)}</strong> <span className="text-muted small">du {dateFr(o.createdAt)}</span></span>
                        <span>
                            <Badge bg={STATUTS[o.statut].bg} className="me-1">{STATUTS[o.statut].label}</Badge>
                            <Badge bg={PAIEMENTS[o.paiementStatut].bg}>{PAIEMENTS[o.paiementStatut].label}</Badge>
                        </span>
                    </Card.Header>
                    <Card.Body>
                        {o.lignes.map((l) => (
                            <div key={l.article} className="d-flex justify-content-between small">
                                <span>{l.quantite} × {l.designation}</span><span>{prixTND(l.prix * l.quantite)}</span>
                            </div>
                        ))}
                        <div className="d-flex justify-content-between align-items-center mt-2">
                            <span className="small text-muted">{o.paiement === "carte" ? "Carte bancaire" : "Paiement à la livraison"} · {o.livraison.ville}</span>
                            <strong>{prixTND(o.total)}</strong>
                        </div>
                        {o.statut === "en_attente" &&
                            <Button size="sm" variant="outline-danger" className="mt-2" onClick={() => annuler(o._id)}>Annuler la commande</Button>}
                    </Card.Body>
                </Card>
            ))}
        </div>
    )
}

export default MesCommandes

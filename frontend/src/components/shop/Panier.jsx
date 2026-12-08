// Page Panier : quantités modifiables, suppression, total, accès à la commande
import { Link } from "react-router"
import { Alert, Button, Card, Form, Table } from "react-bootstrap"
import { useCart } from "../../context/CartContext"
import { prixTND } from "../../utils/format"

const Panier = () => {
    const { items, modifierQuantite, retirer, vider, total, nombre } = useCart()

    if (items.length === 0) {
        return (
            <div className="container my-4">
                <h1>Mon panier</h1>
                <Alert variant="info">Votre panier est vide. <Link to="/articlecl">Voir les articles</Link></Alert>
            </div>
        )
    }

    return (
        <div className="container my-4">
            <h1>Mon panier <small className="text-muted fs-5">({nombre} article{nombre > 1 ? "s" : ""})</small></h1>
            <Table responsive className="align-middle mt-3">
                <thead>
                    <tr><th>Article</th><th>Prix</th><th style={{ width: 120 }}>Quantité</th><th className="text-end">Montant</th><th></th></tr>
                </thead>
                <tbody>
                    {items.map((i) => (
                        <tr key={i._id}>
                            <td>
                                <img src={i.imageart} alt="" width={50} height={50} style={{ objectFit: "contain" }} className="me-2" />
                                <Link to={`/article/${i._id}`}>{i.designation}</Link>
                            </td>
                            <td>{prixTND(i.prix)}</td>
                            <td>
                                <Form.Control type="number" size="sm" min="1" max={i.qtestock} value={i.quantite}
                                    aria-label={`Quantité ${i.designation}`}
                                    onChange={(e) => modifierQuantite(i._id, Number(e.target.value))} />
                            </td>
                            <td className="text-end fw-semibold">{prixTND(i.prix * i.quantite)}</td>
                            <td className="text-end"><Button size="sm" variant="outline-danger" onClick={() => retirer(i._id)}>Retirer</Button></td>
                        </tr>
                    ))}
                </tbody>
            </Table>
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                <Button variant="link" className="text-danger p-0" onClick={vider}>Vider le panier</Button>
                <Card style={{ minWidth: 300 }}>
                    <Card.Body>
                        <div className="d-flex justify-content-between fs-5"><span>Total</span><strong>{prixTND(total)}</strong></div>
                        <p className="small text-muted mb-3">Le prix final est recalculé par le serveur à la commande.</p>
                        <Button as={Link} to="/commande" className="w-100">Commander</Button>
                    </Card.Body>
                </Card>
            </div>
        </div>
    )
}

export default Panier

// Administration des commandes : filtre par statut, changement de statut, détail
import { Fragment, useEffect, useState } from "react"
import { Alert, Badge, Button, Form, Table } from "react-bootstrap"
import api from "../../services/api"
import { PAIEMENTS, STATUTS, dateFr, numeroCommande, prixTND } from "../../utils/format"

const AdminCommandes = () => {
    const [orders, setOrders] = useState([])
    const [filtre, setFiltre] = useState("")
    const [ouverte, setOuverte] = useState(null) // commande dont le détail est affiché
    const [erreur, setErreur] = useState("")

    useEffect(() => {
        api.get(`/orders${filtre ? `?statut=${filtre}` : ""}`)
            .then((res) => setOrders(res.data))
            .catch(() => setErreur("Chargement impossible"))
    }, [filtre])

    const changerStatut = async (order, statut) => {
        if (statut === "annulee" && !window.confirm("Annuler la commande ? Le stock sera rendu.")) return
        setErreur("")
        try {
            const res = await api.put(`/orders/${order._id}/status`, { statut })
            setOrders((prev) => prev.map((o) => (o._id === order._id ? { ...res.data, user: o.user } : o)))
        } catch (err) {
            setErreur(err.response?.data?.message || "Modification impossible")
        }
    }

    return (
        <div className="container-fluid my-4 px-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h1 className="mb-0">Commandes <Badge bg="secondary" className="fs-6 align-middle">{orders.length}</Badge></h1>
                <Form.Select value={filtre} onChange={(e) => setFiltre(e.target.value)} style={{ width: 220 }} aria-label="Filtrer par statut">
                    <option value="">Tous les statuts</option>
                    {Object.entries(STATUTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                </Form.Select>
            </div>
            {erreur && <Alert variant="danger" dismissible onClose={() => setErreur("")}>{erreur}</Alert>}
            <Table responsive className="align-middle">
                <thead><tr><th>N°</th><th>Date</th><th>Client</th><th>Ville</th><th className="text-end">Total</th><th>Paiement</th><th style={{ width: 170 }}>Statut</th><th></th></tr></thead>
                <tbody>
                    {orders.map((o) => (
                        <Fragment key={o._id}>
                            <tr>
                                <td className="fw-semibold">{numeroCommande(o._id)}</td>
                                <td className="small">{dateFr(o.createdAt)}</td>
                                <td>{o.user ? `${o.user.firstname} ${o.user.lastname}` : "—"}<div className="small text-muted">{o.user?.email}</div></td>
                                <td>{o.livraison.ville}</td>
                                <td className="text-end">{prixTND(o.total)}</td>
                                <td>
                                    <Badge bg={PAIEMENTS[o.paiementStatut].bg}>{PAIEMENTS[o.paiementStatut].label}</Badge>
                                    <div className="small text-muted">{o.paiement === "carte" ? "Carte" : "À la livraison"}</div>
                                </td>
                                <td>
                                    <Form.Select size="sm" value={o.statut} disabled={o.statut === "annulee"} aria-label={`Statut ${numeroCommande(o._id)}`}
                                        onChange={(e) => changerStatut(o, e.target.value)}>
                                        {Object.entries(STATUTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                                    </Form.Select>
                                </td>
                                <td><Button size="sm" variant="link" onClick={() => setOuverte(ouverte === o._id ? null : o._id)}>{ouverte === o._id ? "Masquer" : "Détail"}</Button></td>
                            </tr>
                            {ouverte === o._id && (
                                <tr className="table-light">
                                    <td colSpan={8}>
                                        {o.lignes.map((l) => <div key={l.article} className="small">{l.quantite} × {l.designation} — {prixTND(l.prix * l.quantite)}</div>)}
                                        <div className="small text-muted mt-1">Livraison : {o.livraison.nom}, {o.livraison.adresse}, {o.livraison.ville} — tél. {o.livraison.telephone}</div>
                                    </td>
                                </tr>
                            )}
                        </Fragment>
                    ))}
                </tbody>
            </Table>
        </div>
    )
}

export default AdminCommandes

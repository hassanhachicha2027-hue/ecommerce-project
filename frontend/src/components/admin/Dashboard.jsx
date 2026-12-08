// Tableau de bord administrateur : chiffres clés, ventes des 7 derniers jours,
// commandes par statut, meilleures ventes et articles en stock bas (GET /api/stats)
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { Alert, Badge, Card, Col, Row, Spinner, Table } from "react-bootstrap"
import api from "../../services/api"
import { STATUTS, prixTND } from "../../utils/format"

const Chiffre = ({ titre, valeur, couleur }) => (
    <Card className={`border-0 shadow-sm border-start border-4 border-${couleur}`}>
        <Card.Body>
            <div className="text-muted small text-uppercase">{titre}</div>
            <div className="fs-3 fw-bold">{valeur}</div>
        </Card.Body>
    </Card>
)

const Dashboard = () => {
    const [stats, setStats] = useState(null)
    const [erreur, setErreur] = useState("")

    useEffect(() => {
        api.get("/stats").then((res) => setStats(res.data)).catch(() => setErreur("Statistiques indisponibles"))
    }, [])

    if (erreur) return <div className="container my-4"><Alert variant="danger">{erreur}</Alert></div>
    if (!stats) return <div className="text-center my-5"><Spinner /></div>

    // hauteur des barres proportionnelle au meilleur jour
    const max = Math.max(1, ...stats.ventes7j.map((j) => j.total))

    return (
        <div className="container my-4">
            <h1 className="mb-4">Tableau de bord</h1>
            <Row className="g-3 mb-4">
                <Col sm={6} lg={3}><Chiffre titre="Chiffre d'affaires" valeur={prixTND(stats.chiffreAffaires)} couleur="success" /></Col>
                <Col sm={6} lg={3}><Chiffre titre="Commandes" valeur={stats.nbCommandes} couleur="primary" /></Col>
                <Col sm={6} lg={3}><Chiffre titre="Utilisateurs" valeur={stats.nbUsers} couleur="info" /></Col>
                <Col sm={6} lg={3}><Chiffre titre="Articles" valeur={stats.nbArticles} couleur="warning" /></Col>
            </Row>

            <Row className="g-4">
                <Col lg={8}>
                    <Card className="shadow-sm h-100">
                        <Card.Header>Ventes des 7 derniers jours</Card.Header>
                        <Card.Body>
                            {/* graphique en barres réalisé avec de simples div (pas de bibliothèque) */}
                            <div className="d-flex align-items-end gap-2" style={{ height: 200 }}>
                                {stats.ventes7j.map((j) => (
                                    <div key={j.jour} className="flex-fill d-flex flex-column align-items-center justify-content-end h-100"
                                        title={`${j.commandes} commande(s) — ${prixTND(j.total)}`}>
                                        <div className="small fw-semibold mb-1">{j.total ? Math.round(j.total) : ""}</div>
                                        <div className="bg-primary rounded-top w-100" style={{ height: `${(j.total / max) * 150}px`, minHeight: 2 }} />
                                    </div>
                                ))}
                            </div>
                            <div className="d-flex gap-2 mt-1">
                                {stats.ventes7j.map((j) => (
                                    <div key={j.jour} className="flex-fill text-center small text-muted">
                                        {new Date(`${j.jour}T12:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}
                                    </div>
                                ))}
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col lg={4}>
                    <Card className="shadow-sm h-100">
                        <Card.Header>Commandes par statut</Card.Header>
                        <Card.Body>
                            {Object.entries(STATUTS).map(([k, s]) => (
                                <div key={k} className="d-flex justify-content-between mb-2">
                                    <Badge bg={s.bg}>{s.label}</Badge><strong>{stats.parStatut[k] || 0}</strong>
                                </div>
                            ))}
                            <Link to="/admin/commandes" className="small">Gérer les commandes →</Link>
                        </Card.Body>
                    </Card>
                </Col>
                <Col lg={6}>
                    <Card className="shadow-sm h-100">
                        <Card.Header>Meilleures ventes</Card.Header>
                        <Table className="mb-0" size="sm">
                            <tbody>
                                {stats.topArticles.length === 0 && <tr><td className="text-muted p-3">Aucune vente.</td></tr>}
                                {stats.topArticles.map((a) => (
                                    <tr key={a._id}><td className="ps-3">{a.designation}</td><td className="text-end">{a.quantite} vendu(s)</td><td className="text-end pe-3">{prixTND(a.montant)}</td></tr>
                                ))}
                            </tbody>
                        </Table>
                    </Card>
                </Col>
                <Col lg={6}>
                    <Card className="shadow-sm h-100">
                        <Card.Header>Stock bas (moins de {stats.seuilStock})</Card.Header>
                        <Table className="mb-0" size="sm">
                            <tbody>
                                {stats.stockBas.length === 0 && <tr><td className="text-muted p-3">Aucun article en stock bas.</td></tr>}
                                {stats.stockBas.map((a) => (
                                    <tr key={a._id}><td className="ps-3">{a.reference}</td><td>{a.designation}</td><td className="text-end pe-3"><Badge bg={a.qtestock === 0 ? "danger" : "warning"}>{a.qtestock}</Badge></td></tr>
                                ))}
                            </tbody>
                        </Table>
                        <Card.Footer className="bg-white"><Link to="/articleadm" className="small">Gérer les articles →</Link></Card.Footer>
                    </Card>
                </Col>
            </Row>
        </div>
    )
}

export default Dashboard

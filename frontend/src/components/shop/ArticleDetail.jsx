// Page détail d'un article : informations, ajout au panier avec quantité, avis des clients
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner } from "react-bootstrap"
import api from "../../services/api"
import { useCart } from "../../context/CartContext"
import { useAuth } from "../../context/AuthContext"
import { dateFr, prixTND } from "../../utils/format"

// ★★★★☆ pour une note de 4
const Etoiles = ({ note }) => (
    <span className="text-warning" aria-label={`${note} sur 5`}>
        {"★".repeat(Math.round(note))}<span className="text-black-50">{"★".repeat(5 - Math.round(note))}</span>
    </span>
)

const ArticleDetail = () => {
    const { id } = useParams()
    const { ajouter } = useCart()
    const { user } = useAuth()
    const [article, setArticle] = useState(null)
    const [avis, setAvis] = useState({ reviews: [], moyenne: 0, total: 0 })
    const [quantite, setQuantite] = useState(1)
    const [message, setMessage] = useState("")
    const [erreur, setErreur] = useState("")
    const [nouvelAvis, setNouvelAvis] = useState({ note: 5, commentaire: "" })
    const [erreurAvis, setErreurAvis] = useState("")

    const chargerAvis = () => api.get(`/articles/${id}/reviews`).then((res) => setAvis(res.data))

    useEffect(() => {
        api.get(`/articles/${id}`).then((res) => setArticle(res.data))
            .catch(() => setErreur("Article introuvable"))
        api.get(`/articles/${id}/reviews`).then((res) => setAvis(res.data))
    }, [id])

    const handleAjouter = () => {
        ajouter(article, quantite)
        setMessage(`${quantite} × ${article.designation} ajouté(s) au panier`)
    }

    const envoyerAvis = async (e) => {
        e.preventDefault()
        setErreurAvis("")
        try {
            await api.post(`/articles/${id}/reviews`, nouvelAvis)
            setNouvelAvis({ note: 5, commentaire: "" })
            chargerAvis()
        } catch (err) {
            setErreurAvis(err.response?.data?.message === "You have already reviewed this article"
                ? "Vous avez déjà donné votre avis sur cet article." : "Avis non enregistré.")
        }
    }

    const supprimerAvis = async (reviewId) => {
        await api.delete(`/articles/${id}/reviews/${reviewId}`)
        chargerAvis()
    }

    if (erreur) return <div className="container my-4"><Alert variant="danger">{erreur}</Alert></div>
    if (!article) return <div className="text-center my-5"><Spinner /></div>
    const dejaNote = avis.reviews.some((r) => r.user?._id === user?._id)

    return (
        <div className="container my-4">
            <Link to="/articlecl" className="small">← Retour au catalogue</Link>
            <Row className="mt-3 g-4">
                <Col md={5}>
                    <Card className="p-3 shadow-sm">
                        <img src={article.imageart} alt={article.designation} style={{ width: "100%", height: 340, objectFit: "contain" }} />
                    </Card>
                </Col>
                <Col md={7}>
                    {article.scategorieID && <Badge bg="secondary" className="mb-2">{article.scategorieID.nomscategorie}</Badge>}
                    <h2>{article.designation}</h2>
                    <p className="text-muted mb-1">Référence : {article.reference} · Marque : {article.marque}</p>
                    {avis.total > 0 && <p className="mb-2"><Etoiles note={avis.moyenne} /> {avis.moyenne} / 5 ({avis.total} avis)</p>}
                    <p className="fs-3 fw-bold text-primary">{prixTND(article.prix)}</p>
                    <p>{article.qtestock > 0
                        ? <Badge bg="success">En stock : {article.qtestock}</Badge>
                        : <Badge bg="danger">Rupture de stock</Badge>}</p>
                    {article.qtestock > 0 && (
                        <div className="d-flex gap-2 align-items-center" style={{ maxWidth: 320 }}>
                            <Form.Control type="number" min="1" max={article.qtestock} value={quantite}
                                onChange={(e) => setQuantite(Math.max(1, Math.min(article.qtestock, Number(e.target.value))))} style={{ width: 90 }} />
                            <Button onClick={handleAjouter}>Ajouter au panier</Button>
                        </div>
                    )}
                    {message && <Alert variant="success" className="mt-3 py-2">{message} — <Link to="/panier">voir le panier</Link></Alert>}
                </Col>
            </Row>

            <h4 className="mt-5">Avis des clients</h4>
            {avis.total === 0 && <p className="text-muted">Aucun avis pour le moment.</p>}
            {avis.reviews.map((r) => (
                <Card key={r._id} className="mb-2">
                    <Card.Body className="py-2">
                        <div className="d-flex justify-content-between">
                            <strong>{r.user ? `${r.user.firstname} ${r.user.lastname}` : "Client"} <Etoiles note={r.note} /></strong>
                            <span className="small text-muted">{dateFr(r.createdAt)}</span>
                        </div>
                        {r.commentaire && <p className="mb-1">{r.commentaire}</p>}
                        {(r.user?._id === user?._id || user?.role === "admin") &&
                            <Button size="sm" variant="link" className="p-0 text-danger" onClick={() => supprimerAvis(r._id)}>Supprimer</Button>}
                    </Card.Body>
                </Card>
            ))}

            {user && !dejaNote && (
                <Form onSubmit={envoyerAvis} className="border rounded p-3 mt-3" style={{ maxWidth: 560 }}>
                    <h6>Donner mon avis</h6>
                    {erreurAvis && <Alert variant="danger" className="py-2">{erreurAvis}</Alert>}
                    <Form.Select className="mb-2" style={{ width: 200 }} value={nouvelAvis.note}
                        onChange={(e) => setNouvelAvis({ ...nouvelAvis, note: Number(e.target.value) })}>
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n}/5)</option>)}
                    </Form.Select>
                    <Form.Control as="textarea" rows={2} className="mb-2" placeholder="Votre commentaire (facultatif)"
                        value={nouvelAvis.commentaire} onChange={(e) => setNouvelAvis({ ...nouvelAvis, commentaire: e.target.value })} />
                    <Button type="submit" size="sm">Publier</Button>
                </Form>
            )}
        </div>
    )
}

export default ArticleDetail

// Catalogue : recherche, filtres (sous-catégorie, prix), tri et pagination
// Les filtres sont appliqués par le backend : GET /api/articles/paginate
import { useEffect, useState } from "react"
import { Button, Col, Form, Pagination, Row, Spinner } from "react-bootstrap"
import Cardarticle from "./Cardarticle"
import api from "../services/api"
import { useAuth } from "../context/AuthContext"

const PAR_PAGE = 8
const VIDE = { search: "", scategorie: "", minPrix: "", maxPrix: "", tri: "" }

const Listarticlesclient = () => {
    const [resultat, setResultat] = useState(null) // { articles, total, page, pages }
    const [erreur, setErreur] = useState("")
    const [scategories, setScategories] = useState([])
    const [saisie, setSaisie] = useState(VIDE)     // valeurs du formulaire
    const [filtres, setFiltres] = useState(VIDE)   // filtres appliqués (après "Filtrer")
    const [page, setPage] = useState(1)
    const { user } = useAuth()

    // liste des sous-catégories pour le filtre (une seule fois)
    useEffect(() => {
        api.get("/scategories").then((res) => setScategories(res.data)).catch(() => {})
    }, [])

    // rechargement à chaque changement de page ou de filtres
    useEffect(() => {
        // URLSearchParams construit ?page=1&limit=8&search=... (valeurs vides ignorées)
        const params = new URLSearchParams({ page, limit: PAR_PAGE })
        Object.entries(filtres).forEach(([cle, valeur]) => valeur && params.set(cle, valeur))
        api.get(`/articles/paginate?${params}`)
            .then((res) => { setResultat(res.data); setErreur("") })
            .catch((error) => setErreur(error.response?.data?.message || "Impossible de charger les articles"))
    }, [page, filtres])

    const changer = (e) => setSaisie({ ...saisie, [e.target.name]: e.target.value })
    const appliquer = (e) => { e.preventDefault(); setFiltres(saisie); setPage(1) }
    const effacer = () => { setSaisie(VIDE); setFiltres(VIDE); setPage(1) }

    return (
        <div className="container my-4">
            <h1 className="mb-1">Nos articles</h1>
            {user && <p className="text-muted mb-3">Bienvenue {user.firstname} {user.lastname}</p>}

            <Form onSubmit={appliquer} className="border rounded p-3 mb-4 bg-light">
                <Row className="g-2 align-items-end">
                    <Col md={3}>
                        <Form.Label className="small mb-1">Recherche</Form.Label>
                        <Form.Control name="search" placeholder="Désignation, référence, marque" value={saisie.search} onChange={changer} />
                    </Col>
                    <Col md={3}>
                        <Form.Label className="small mb-1">Sous-catégorie</Form.Label>
                        <Form.Select name="scategorie" value={saisie.scategorie} onChange={changer}>
                            <option value="">Toutes</option>
                            {scategories.map((s) => <option key={s._id} value={s._id}>{s.nomscategorie}</option>)}
                        </Form.Select>
                    </Col>
                    <Col xs={6} md={1}>
                        <Form.Label className="small mb-1">Prix min</Form.Label>
                        <Form.Control name="minPrix" type="number" min="0" value={saisie.minPrix} onChange={changer} />
                    </Col>
                    <Col xs={6} md={1}>
                        <Form.Label className="small mb-1">Prix max</Form.Label>
                        <Form.Control name="maxPrix" type="number" min="0" value={saisie.maxPrix} onChange={changer} />
                    </Col>
                    <Col md={2}>
                        <Form.Label className="small mb-1">Trier par</Form.Label>
                        <Form.Select name="tri" value={saisie.tri} onChange={changer}>
                            <option value="">Plus récents</option>
                            <option value="prix">Prix croissant</option>
                            <option value="-prix">Prix décroissant</option>
                            <option value="designation">Nom (A → Z)</option>
                        </Form.Select>
                    </Col>
                    <Col md={2} className="d-flex gap-2">
                        <Button type="submit" className="flex-fill">Filtrer</Button>
                        <Button variant="outline-secondary" onClick={effacer}>✕</Button>
                    </Col>
                </Row>
            </Form>

            {erreur && <div className="alert alert-danger">{erreur}</div>}
            {!resultat && !erreur && <div className="text-center my-5"><Spinner /></div>}
            {resultat && (
                <>
                    <p className="text-muted small">{resultat.total} article(s) — page {resultat.page} / {Math.max(1, resultat.pages)}</p>
                    <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-4">
                        {resultat.articles.map((art) =>
                            <div className="col" key={art._id}>
                                <Cardarticle article={art} />
                            </div>
                        )}
                    </div>
                    {resultat.pages > 1 && (
                        <Pagination className="justify-content-center mt-4">
                            <Pagination.Prev disabled={page === 1} onClick={() => setPage(page - 1)} />
                            {Array.from({ length: resultat.pages }, (_, i) => i + 1).map((n) =>
                                <Pagination.Item key={n} active={n === page} onClick={() => setPage(n)}>{n}</Pagination.Item>
                            )}
                            <Pagination.Next disabled={page === resultat.pages} onClick={() => setPage(page + 1)} />
                        </Pagination>
                    )}
                </>
            )}
        </div>
    )
}

export default Listarticlesclient

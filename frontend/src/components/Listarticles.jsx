// Administration des articles : liste, recherche, ajout, modification, suppression
import { useEffect, useState } from "react"
import { Alert, Badge, Button, Form } from "react-bootstrap"
import api from "../services/api"
import ArticleForm from "./admin/ArticleForm"
import { prixTND } from "../utils/format"

const Listarticles = () => {
    const [articles, setArticles] = useState([])
    const [erreur, setErreur] = useState("")
    const [recherche, setRecherche] = useState("")
    // fenêtre ouverte : { article: null } pour un ajout, { article } pour une modification
    const [edition, setEdition] = useState(null)
    const [ouvertures, setOuvertures] = useState(0) // remonte le formulaire à chaque ouverture

    // api ajoute automatiquement le token du localStorage (Authorization: Bearer ...)
    useEffect(() => {
        api.get("/articles")
            .then((res) => setArticles(res.data))
            .catch((error) => setErreur(error.response?.data?.message || "Impossible de charger les articles"))
    }, [])

    const ouvrir = (article) => { setEdition({ article }); setOuvertures(ouvertures + 1) }

    // après l'enregistrement : on remplace (modification) ou on ajoute en tête (ajout)
    const enregistre = (art) => {
        setArticles((prev) => prev.some((a) => a._id === art._id) ? prev.map((a) => (a._id === art._id ? art : a)) : [art, ...prev])
        setEdition(null)
    }

    const supprimer = async (art) => {
        if (!window.confirm(`Supprimer l'article « ${art.designation} » ?`)) return
        try {
            await api.delete(`/articles/${art._id}`)
            setArticles((prev) => prev.filter((a) => a._id !== art._id))
        } catch (error) {
            setErreur(error.response?.data?.message || "Suppression impossible")
        }
    }

    const motif = recherche.toLowerCase()
    const affiches = articles.filter((a) => `${a.reference} ${a.designation} ${a.marque}`.toLowerCase().includes(motif))

    return (
        <div className="container-fluid my-4 px-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h1 className="mb-0">Liste des articles <Badge bg="secondary" className="fs-6 align-middle">{articles.length}</Badge></h1>
                <div className="d-flex gap-2">
                    <Form.Control placeholder="Rechercher..." value={recherche} onChange={(e) => setRecherche(e.target.value)} style={{ width: 240 }} />
                    <Button onClick={() => ouvrir(null)}>+ Nouvel article</Button>
                </div>
            </div>
            {erreur && <Alert variant="danger" dismissible onClose={() => setErreur("")}>{erreur}</Alert>}
            <table className="table table-striped align-middle">
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Référence</th>
                        <th>Désignation</th>
                        <th>Sous-catégorie</th>
                        <th className="text-end">Prix</th>
                        <th className="text-end">Stock</th>
                        <th className="text-end">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {affiches.map((art) =>
                        <tr key={art._id}>
                            <td><img src={art.imageart} alt="" width={60} height={60} style={{ objectFit: "contain" }} /></td>
                            <td>{art.reference}</td>
                            <td>{art.designation}</td>
                            <td>{art.scategorieID?.nomscategorie}</td>
                            <td className="text-end">{prixTND(art.prix)}</td>
                            <td className="text-end">{art.qtestock < 5 ? <Badge bg="danger">{art.qtestock}</Badge> : art.qtestock}</td>
                            <td className="text-end text-nowrap">
                                <Button size="sm" variant="warning" className="me-2" onClick={() => ouvrir(art)}>Modifier</Button>
                                <Button size="sm" variant="danger" onClick={() => supprimer(art)}>Supprimer</Button>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
            {edition && <ArticleForm key={ouvertures} show article={edition.article} onClose={() => setEdition(null)} onSaved={enregistre} />}
        </div>
    )
}

export default Listarticles

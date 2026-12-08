// Fenêtre (Modal) d'ajout ou de modification d'un article
// article = null : ajout ; sinon : modification
import { useEffect, useState } from "react"
import { Alert, Button, Col, Form, Modal, Row } from "react-bootstrap"
import api from "../../services/api"
import ImageUpload from "./ImageUpload"

const VIDE = { reference: "", designation: "", marque: "", prix: "", qtestock: "", imageart: "", scategorieID: "" }

// Le parent remonte ce composant (key) à chaque ouverture : l'état initial est donc recalculé
const ArticleForm = ({ show, article, onClose, onSaved }) => {
    const [form, setForm] = useState(() => article
        ? { ...VIDE, ...article, scategorieID: article.scategorieID?._id || article.scategorieID || "" }
        : VIDE)
    const [scategories, setScategories] = useState([])
    const [erreur, setErreur] = useState("")

    useEffect(() => {
        api.get("/scategories").then((res) => setScategories(res.data)).catch(() => {})
    }, [])

    const changer = (e) => setForm({ ...form, [e.target.name]: e.target.value })

    const enregistrer = async (e) => {
        e.preventDefault()
        setErreur("")
        const donnees = { ...form, prix: Number(form.prix), qtestock: Number(form.qtestock), scategorieID: form.scategorieID || undefined }
        try {
            const res = article
                ? await api.put(`/articles/${article._id}`, donnees)
                : await api.post("/articles", donnees)
            onSaved(res.data)
        } catch (err) {
            const m = err.response?.data?.message || ""
            setErreur(/duplicate key/.test(m) ? "Cette référence ou cette désignation existe déjà." : m || "Enregistrement impossible")
        }
    }

    return (
        <Modal show={show} onHide={onClose} size="lg">
            <Form onSubmit={enregistrer}>
                <Modal.Header closeButton><Modal.Title>{article ? "Modifier l'article" : "Nouvel article"}</Modal.Title></Modal.Header>
                <Modal.Body>
                    {erreur && <Alert variant="danger">{erreur}</Alert>}
                    <Row className="g-2">
                        <Col md={4}><Form.Group className="mb-3" controlId="artRef"><Form.Label>Référence</Form.Label><Form.Control name="reference" required value={form.reference} onChange={changer} /></Form.Group></Col>
                        <Col md={8}><Form.Group className="mb-3" controlId="artDes"><Form.Label>Désignation</Form.Label><Form.Control name="designation" required value={form.designation} onChange={changer} /></Form.Group></Col>
                        <Col md={4}><Form.Group className="mb-3" controlId="artMarque"><Form.Label>Marque</Form.Label><Form.Control name="marque" required value={form.marque} onChange={changer} /></Form.Group></Col>
                        <Col md={4}><Form.Group className="mb-3" controlId="artPrix"><Form.Label>Prix (TND)</Form.Label><Form.Control name="prix" type="number" step="0.001" min="0" required value={form.prix} onChange={changer} /></Form.Group></Col>
                        <Col md={4}><Form.Group className="mb-3" controlId="artStock"><Form.Label>Stock</Form.Label><Form.Control name="qtestock" type="number" min="0" required value={form.qtestock} onChange={changer} /></Form.Group></Col>
                    </Row>
                    <Form.Group className="mb-3" controlId="artScat">
                        <Form.Label>Sous-catégorie</Form.Label>
                        <Form.Select name="scategorieID" value={form.scategorieID} onChange={changer}>
                            <option value="">— Aucune —</option>
                            {scategories.map((s) => <option key={s._id} value={s._id}>{s.categorieID?.nomcategorie ? `${s.categorieID.nomcategorie} › ` : ""}{s.nomscategorie}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <ImageUpload value={form.imageart} onChange={(url) => setForm({ ...form, imageart: url })} />
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onClose}>Annuler</Button>
                    <Button type="submit">Enregistrer</Button>
                </Modal.Footer>
            </Form>
        </Modal>
    )
}

export default ArticleForm

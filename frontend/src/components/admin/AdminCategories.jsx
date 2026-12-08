// Administration des catégories et des sous-catégories (deux onglets)
// Le même formulaire sert à l'ajout et à la modification (edition = id en cours)
import { useEffect, useState } from "react"
import { Alert, Button, Col, Form, Row, Tab, Table, Tabs } from "react-bootstrap"
import api from "../../services/api"
import ImageUpload from "./ImageUpload"

const CAT_VIDE = { nomcategorie: "", imagecategorie: "" }
const SCAT_VIDE = { nomscategorie: "", imagescat: "", categorieID: "" }

const AdminCategories = () => {
    const [categories, setCategories] = useState([])
    const [scategories, setScategories] = useState([])
    const [cat, setCat] = useState(CAT_VIDE)       // formulaire catégorie
    const [scat, setScat] = useState(SCAT_VIDE)    // formulaire sous-catégorie
    const [editionCat, setEditionCat] = useState(null)
    const [editionScat, setEditionScat] = useState(null)
    const [erreur, setErreur] = useState("")

    const charger = () => Promise.all([api.get("/categories"), api.get("/scategories")])
        .then(([c, s]) => { setCategories(c.data); setScategories(s.data) })

    useEffect(() => {
        Promise.all([api.get("/categories"), api.get("/scategories")])
            .then(([c, s]) => { setCategories(c.data); setScategories(s.data) })
            .catch(() => setErreur("Chargement impossible"))
    }, [])

    // exécute une action (ajout, modification, suppression) puis recharge les listes
    const executer = async (action) => {
        setErreur("")
        try {
            await action()
            await charger()
            return true
        } catch (err) {
            setErreur(err.response?.data?.message || "Opération impossible")
            return false
        }
    }

    const enregistrerCat = async (e) => {
        e.preventDefault()
        const ok = await executer(() => editionCat ? api.put(`/categories/${editionCat}`, cat) : api.post("/categories", cat))
        if (ok) { setCat(CAT_VIDE); setEditionCat(null) }
    }
    const enregistrerScat = async (e) => {
        e.preventDefault()
        const ok = await executer(() => editionScat ? api.put(`/scategories/${editionScat}`, scat) : api.post("/scategories", scat))
        if (ok) { setScat(SCAT_VIDE); setEditionScat(null) }
    }
    const supprimer = (url, nom) => window.confirm(`Supprimer « ${nom} » ?`) && executer(() => api.delete(url))

    return (
        <div className="container my-4">
            <h1>Catégories</h1>
            {erreur && <Alert variant="danger" dismissible onClose={() => setErreur("")}>{erreur}</Alert>}
            <Tabs defaultActiveKey="cat" className="mb-3">
                <Tab eventKey="cat" title={`Catégories (${categories.length})`}>
                    <Row className="g-4">
                        <Col md={5}>
                            <Form onSubmit={enregistrerCat} className="border rounded p-3">
                                <h5>{editionCat ? "Modifier la catégorie" : "Nouvelle catégorie"}</h5>
                                <Form.Group className="mb-3" controlId="catNom">
                                    <Form.Label>Nom</Form.Label>
                                    <Form.Control required value={cat.nomcategorie} onChange={(e) => setCat({ ...cat, nomcategorie: e.target.value })} />
                                </Form.Group>
                                <ImageUpload value={cat.imagecategorie} onChange={(url) => setCat({ ...cat, imagecategorie: url })} />
                                <Button type="submit">{editionCat ? "Enregistrer" : "Ajouter"}</Button>
                                {editionCat && <Button variant="link" onClick={() => { setCat(CAT_VIDE); setEditionCat(null) }}>Annuler</Button>}
                            </Form>
                        </Col>
                        <Col md={7}>
                            <Table striped className="align-middle">
                                <tbody>
                                    {categories.map((c) => (
                                        <tr key={c._id}>
                                            <td style={{ width: 70 }}>{c.imagecategorie && <img src={c.imagecategorie} alt="" width={50} height={50} style={{ objectFit: "contain" }} />}</td>
                                            <td>{c.nomcategorie}</td>
                                            <td className="text-end text-nowrap">
                                                <Button size="sm" variant="warning" className="me-2" onClick={() => { setCat({ nomcategorie: c.nomcategorie, imagecategorie: c.imagecategorie || "" }); setEditionCat(c._id) }}>Modifier</Button>
                                                <Button size="sm" variant="danger" onClick={() => supprimer(`/categories/${c._id}`, c.nomcategorie)}>Supprimer</Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </Col>
                    </Row>
                </Tab>
                <Tab eventKey="scat" title={`Sous-catégories (${scategories.length})`}>
                    <Row className="g-4">
                        <Col md={5}>
                            <Form onSubmit={enregistrerScat} className="border rounded p-3">
                                <h5>{editionScat ? "Modifier la sous-catégorie" : "Nouvelle sous-catégorie"}</h5>
                                <Form.Group className="mb-3" controlId="scatNom">
                                    <Form.Label>Nom</Form.Label>
                                    <Form.Control required value={scat.nomscategorie} onChange={(e) => setScat({ ...scat, nomscategorie: e.target.value })} />
                                </Form.Group>
                                <Form.Group className="mb-3" controlId="scatCat">
                                    <Form.Label>Catégorie</Form.Label>
                                    <Form.Select required value={scat.categorieID} onChange={(e) => setScat({ ...scat, categorieID: e.target.value })}>
                                        <option value="">— Choisir —</option>
                                        {categories.map((c) => <option key={c._id} value={c._id}>{c.nomcategorie}</option>)}
                                    </Form.Select>
                                </Form.Group>
                                <ImageUpload value={scat.imagescat} onChange={(url) => setScat({ ...scat, imagescat: url })} />
                                <Button type="submit">{editionScat ? "Enregistrer" : "Ajouter"}</Button>
                                {editionScat && <Button variant="link" onClick={() => { setScat(SCAT_VIDE); setEditionScat(null) }}>Annuler</Button>}
                            </Form>
                        </Col>
                        <Col md={7}>
                            <Table striped className="align-middle">
                                <tbody>
                                    {scategories.map((s) => (
                                        <tr key={s._id}>
                                            <td style={{ width: 70 }}>{s.imagescat && <img src={s.imagescat} alt="" width={50} height={50} style={{ objectFit: "contain" }} />}</td>
                                            <td>{s.nomscategorie}<div className="small text-muted">{s.categorieID?.nomcategorie}</div></td>
                                            <td className="text-end text-nowrap">
                                                <Button size="sm" variant="warning" className="me-2" onClick={() => { setScat({ nomscategorie: s.nomscategorie, imagescat: s.imagescat || "", categorieID: s.categorieID?._id || "" }); setEditionScat(s._id) }}>Modifier</Button>
                                                <Button size="sm" variant="danger" onClick={() => supprimer(`/scategories/${s._id}`, s.nomscategorie)}>Supprimer</Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </Col>
                    </Row>
                </Tab>
            </Tabs>
        </div>
    )
}

export default AdminCategories

// Page Mon profil : photo, prénom et nom, changement du mot de passe
import { useState } from "react"
import { Alert, Button, Card, Col, Form, Row, Spinner } from "react-bootstrap"
import { useAuth } from "../../context/AuthContext"
import { changePassword, updateProfile, uploadAvatar } from "../../services/authService"

const MESSAGES = {
    "Current password is incorrect": "Le mot de passe actuel est incorrect",
    "Password must contain at least 6 characters": "Le nouveau mot de passe doit contenir au moins 6 caractères",
}

const Profil = () => {
    const { user, updateUser } = useAuth()
    const [infos, setInfos] = useState({ firstname: user.firstname, lastname: user.lastname })
    const [mdp, setMdp] = useState({ oldPassword: "", newPassword: "", confirm: "" })
    const [msgInfos, setMsgInfos] = useState(null)   // { variant, texte }
    const [msgMdp, setMsgMdp] = useState(null)
    const [envoiPhoto, setEnvoiPhoto] = useState(false)

    const enregistrerInfos = async (e) => {
        e.preventDefault()
        try {
            updateUser(await updateProfile(infos.firstname, infos.lastname))
            setMsgInfos({ variant: "success", texte: "Profil enregistré" })
        } catch {
            setMsgInfos({ variant: "danger", texte: "Enregistrement impossible" })
        }
    }

    const changerPhoto = async (e) => {
        const fichier = e.target.files[0]
        if (!fichier) return
        setEnvoiPhoto(true)
        try {
            updateUser(await uploadAvatar(fichier))
            setMsgInfos({ variant: "success", texte: "Photo mise à jour" })
        } catch (err) {
            setMsgInfos({ variant: "danger", texte: err.response?.data?.message || "Envoi impossible" })
        } finally {
            setEnvoiPhoto(false)
        }
    }

    const enregistrerMdp = async (e) => {
        e.preventDefault()
        if (mdp.newPassword !== mdp.confirm) return setMsgMdp({ variant: "danger", texte: "Les deux mots de passe ne sont pas identiques" })
        try {
            await changePassword(mdp.oldPassword, mdp.newPassword)
            setMdp({ oldPassword: "", newPassword: "", confirm: "" })
            setMsgMdp({ variant: "success", texte: "Mot de passe modifié. Les autres sessions ouvertes sont déconnectées." })
        } catch (err) {
            const m = err.response?.data?.message
            setMsgMdp({ variant: "danger", texte: MESSAGES[m] || m || "Modification impossible" })
        }
    }

    return (
        <div className="container my-4" style={{ maxWidth: 900 }}>
            <h1 className="mb-4">Mon profil</h1>
            <Row className="g-4">
                <Col md={6}>
                    <Card className="shadow-sm h-100">
                        <Card.Body>
                            <div className="d-flex align-items-center gap-3 mb-3">
                                {user.avatar
                                    ? <img src={user.avatar} alt="Avatar" width={80} height={80} className="rounded-circle" style={{ objectFit: "cover" }} />
                                    : <div className="rounded-circle bg-secondary text-white d-flex justify-content-center align-items-center fs-2" style={{ width: 80, height: 80 }}>{user.firstname[0]}</div>}
                                <div>
                                    <div className="fw-semibold">{user.email}</div>
                                    <div className="small text-muted mb-1">Rôle : {user.role}</div>
                                    <Form.Label htmlFor="avatarFile" className="btn btn-sm btn-outline-primary mb-0">
                                        {envoiPhoto ? <Spinner size="sm" /> : "Changer la photo"}
                                    </Form.Label>
                                    <Form.Control id="avatarFile" type="file" accept="image/*" hidden onChange={changerPhoto} />
                                </div>
                            </div>
                            {msgInfos && <Alert variant={msgInfos.variant} className="py-2">{msgInfos.texte}</Alert>}
                            <Form onSubmit={enregistrerInfos}>
                                <Form.Group className="mb-3" controlId="profFirstname">
                                    <Form.Label>Prénom</Form.Label>
                                    <Form.Control required value={infos.firstname} onChange={(e) => setInfos({ ...infos, firstname: e.target.value })} />
                                </Form.Group>
                                <Form.Group className="mb-3" controlId="profLastname">
                                    <Form.Label>Nom</Form.Label>
                                    <Form.Control required value={infos.lastname} onChange={(e) => setInfos({ ...infos, lastname: e.target.value })} />
                                </Form.Group>
                                <Button type="submit">Enregistrer</Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={6}>
                    <Card className="shadow-sm h-100">
                        <Card.Body>
                            <h5>Changer le mot de passe</h5>
                            {msgMdp && <Alert variant={msgMdp.variant} className="py-2">{msgMdp.texte}</Alert>}
                            <Form onSubmit={enregistrerMdp}>
                                <Form.Group className="mb-3" controlId="profOld">
                                    <Form.Label>Mot de passe actuel</Form.Label>
                                    <Form.Control type="password" required value={mdp.oldPassword} onChange={(e) => setMdp({ ...mdp, oldPassword: e.target.value })} />
                                </Form.Group>
                                <Form.Group className="mb-3" controlId="profNew">
                                    <Form.Label>Nouveau mot de passe</Form.Label>
                                    <Form.Control type="password" required minLength={6} value={mdp.newPassword} onChange={(e) => setMdp({ ...mdp, newPassword: e.target.value })} />
                                </Form.Group>
                                <Form.Group className="mb-3" controlId="profConfirm">
                                    <Form.Label>Confirmer</Form.Label>
                                    <Form.Control type="password" required value={mdp.confirm} onChange={(e) => setMdp({ ...mdp, confirm: e.target.value })} />
                                </Form.Group>
                                <Button type="submit" variant="success">Changer le mot de passe</Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </div>
    )
}

export default Profil

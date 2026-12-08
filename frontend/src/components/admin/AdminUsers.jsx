// Administration des utilisateurs : activation du compte et rôle
import { useEffect, useState } from "react"
import { Alert, Badge, Form, Table } from "react-bootstrap"
import api from "../../services/api"
import { useAuth } from "../../context/AuthContext"
import { dateFr } from "../../utils/format"

const AdminUsers = () => {
    const { user: moi } = useAuth()
    const [users, setUsers] = useState([])
    const [erreur, setErreur] = useState("")
    const [recherche, setRecherche] = useState("")

    useEffect(() => {
        api.get("/users").then((res) => setUsers(res.data)).catch(() => setErreur("Chargement impossible"))
    }, [])

    // PUT /users/:id/status ou /users/:id/role, puis mise à jour de la ligne
    const modifier = async (id, route, donnees) => {
        setErreur("")
        try {
            const res = await api.put(`/users/${id}/${route}`, donnees)
            setUsers((prev) => prev.map((u) => (u._id === id ? res.data.user : u)))
        } catch (err) {
            setErreur(err.response?.data?.message || "Modification impossible")
        }
    }

    const motif = recherche.toLowerCase()
    const affiches = users.filter((u) => `${u.firstname} ${u.lastname} ${u.email}`.toLowerCase().includes(motif))

    return (
        <div className="container my-4">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <h1 className="mb-0">Utilisateurs <Badge bg="secondary" className="fs-6 align-middle">{users.length}</Badge></h1>
                <Form.Control placeholder="Rechercher..." value={recherche} onChange={(e) => setRecherche(e.target.value)} style={{ width: 260 }} />
            </div>
            {erreur && <Alert variant="danger" dismissible onClose={() => setErreur("")}>{erreur}</Alert>}
            <Table striped responsive className="align-middle">
                <thead><tr><th></th><th>Nom</th><th>Email</th><th>Inscrit le</th><th>Rôle</th><th>Compte actif</th></tr></thead>
                <tbody>
                    {affiches.map((u) => {
                        const estMoi = u._id === moi._id // on ne modifie pas son propre compte
                        return (
                            <tr key={u._id}>
                                <td style={{ width: 50 }}>
                                    {u.avatar
                                        ? <img src={u.avatar} alt="" width={36} height={36} className="rounded-circle" style={{ objectFit: "cover" }} />
                                        : <span className="d-inline-flex rounded-circle bg-secondary text-white justify-content-center align-items-center" style={{ width: 36, height: 36 }}>{u.firstname[0]}</span>}
                                </td>
                                <td>{u.firstname} {u.lastname} {estMoi && <Badge bg="info">vous</Badge>}</td>
                                <td>{u.email}</td>
                                <td className="small">{u.createdAt && dateFr(u.createdAt)}</td>
                                <td style={{ width: 130 }}>
                                    <Form.Select size="sm" value={u.role} disabled={estMoi} aria-label={`Rôle de ${u.email}`}
                                        onChange={(e) => modifier(u._id, "role", { role: e.target.value })}>
                                        <option value="user">user</option>
                                        <option value="admin">admin</option>
                                    </Form.Select>
                                </td>
                                <td>
                                    <Form.Check type="switch" id={`actif-${u._id}`} checked={u.isActive} disabled={estMoi}
                                        label={u.isActive ? "Actif" : "Inactif"} onChange={(e) => modifier(u._id, "status", { isActive: e.target.checked })} />
                                </td>
                            </tr>
                        )
                    })}
                </tbody>
            </Table>
        </div>
    )
}

export default AdminUsers

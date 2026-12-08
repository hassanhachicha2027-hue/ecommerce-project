// Champ image réutilisable : adresse saisie OU fichier envoyé au backend (POST /api/upload)
import { useState } from "react"
import { Form, Image, InputGroup, Spinner } from "react-bootstrap"
import { uploadImage } from "../../services/uploadService"

const ImageUpload = ({ value, onChange, label = "Image" }) => {
    const [envoi, setEnvoi] = useState(false)
    const [erreur, setErreur] = useState("")

    const choisirFichier = async (e) => {
        const fichier = e.target.files[0]
        if (!fichier) return
        setErreur("")
        setEnvoi(true)
        try {
            onChange(await uploadImage(fichier)) // l'adresse renvoyée remplace la valeur
        } catch (err) {
            setErreur(err.response?.data?.message || "Envoi impossible")
        } finally {
            setEnvoi(false)
        }
    }

    return (
        <Form.Group className="mb-3">
            <Form.Label>{label}</Form.Label>
            <InputGroup>
                <Form.Control placeholder="https://... ou choisir un fichier" value={value || ""} onChange={(e) => onChange(e.target.value)} />
                <Form.Control type="file" accept="image/*" onChange={choisirFichier} style={{ maxWidth: 230 }} aria-label="Fichier image" />
                {envoi && <InputGroup.Text><Spinner size="sm" /></InputGroup.Text>}
            </InputGroup>
            {erreur && <Form.Text className="text-danger">{erreur}</Form.Text>}
            {value && <Image src={value} alt="aperçu" thumbnail className="mt-2" style={{ height: 90, objectFit: "contain" }} />}
        </Form.Group>
    )
}

export default ImageUpload

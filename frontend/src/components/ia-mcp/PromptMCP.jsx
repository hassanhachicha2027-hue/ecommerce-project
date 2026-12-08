// ============================================================
// Composant commun des pages IA-MCP
//   props.tools    : noms des tools MCP données à l'agent
//   props.colonnes : colonnes du tableau [[champ, titre], ...]
// ============================================================

import { useEffect, useState } from "react"
import { listerTools } from "../../services/mcpClient"
import { executerAgent } from "../../services/agentIA"

// Valeur d'un champ, ex : "categorieID.nomcategorie"
const valeur = (objet, champ) => champ.split(".").reduce((o, cle) => o?.[cle], objet)

const PromptMCP = ({ titre, tools, colonnes }) => {
    const [toolsMCP, setToolsMCP] = useState([])
    const [prompt, setPrompt] = useState("")
    const [resultat, setResultat] = useState(null) // { reponse, etapes }
    const [loading, setLoading] = useState(false)
    const [erreur, setErreur] = useState("")

    // Au chargement : on garde les tools MCP de ce composant
    useEffect(() => {
        listerTools().then((liste) => setToolsMCP(liste.filter((t) => tools.includes(t.name))))
    }, [tools])

    const envoyer = async (e) => {
        e.preventDefault()
        setLoading(true)
        setErreur("")
        try {
            setResultat(await executerAgent(prompt, toolsMCP))
        } catch (error) {
            setErreur(error.message)
        }
        setLoading(false)
    }

    // Données de la dernière tool : une liste ou un seul objet
    const data = resultat?.etapes.at(-1)?.data
    const liste = Array.isArray(data) ? data : data?._id ? [data] : []

    return (
        <div className="container my-4">
            <h1>{titre}</h1>
            <form onSubmit={envoyer} className="mb-3">
                <textarea className="form-control mb-2" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
                <button className="btn btn-primary" disabled={loading || !prompt.trim()}>
                    {loading ? "L'agent travaille..." : "Envoyer"}
                </button>
            </form>

            {erreur && <div className="alert alert-danger">{erreur}</div>}

            {resultat && (
                <>
                    <p>Tools utilisées : {resultat.etapes.map((e, i) => <span key={i} className="badge bg-info text-dark me-1">{e.tool}</span>)}</p>
                    <div className="alert alert-secondary" style={{ whiteSpace: "pre-wrap" }}>{resultat.reponse}</div>
                </>
            )}

            {liste.length > 0 && (
                <table className="table table-striped align-middle">
                    <thead><tr>{colonnes.map(([champ, nom]) => <th key={champ}>{nom}</th>)}</tr></thead>
                    <tbody>
                        {liste.map((ligne) => (
                            <tr key={ligne._id}>
                                {colonnes.map(([champ]) => (
                                    <td key={champ}>
                                        {champ.startsWith("image")
                                            ? <img src={valeur(ligne, champ)} width={60} height={60} style={{ objectFit: "contain" }} />
                                            : valeur(ligne, champ)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    )
}

export default PromptMCP

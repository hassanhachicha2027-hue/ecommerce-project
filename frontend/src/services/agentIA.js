// ============================================================
// Agent IA : le modèle Gemini choisit les tools MCP, l'agent les exécute
// et renvoie les résultats au modèle, jusqu'à sa réponse finale.
// Gemini est appelé par le backend (POST /api/ia/generate) :
// la clé GEMINI_API_KEY n'est jamais envoyée au navigateur.
// ============================================================

import api from "./api"
import { executerTool } from "./mcpClient.js"

const INSTRUCTIONS = "Tu es l'agent IA d'une boutique e-commerce (prix en TND). " +
    "Utilise les tools pour répondre en français, en quelques phrases. " +
    "Ne demande jamais un id : retrouve-le avec une tool de liste. " +
    "Ne recopie pas les données, elles sont affichées dans un tableau."

// Un tour de conversation : le backend appelle Gemini (nouvel essai et changement
// de modèle si Gemini est surchargé) et renvoie { text, functionCalls, content }
const generer = async (params) => {
    try {
        return (await api.post("/ia/generate", params)).data
    } catch (err) {
        throw new Error(err.response?.data?.message || "Service IA indisponible", { cause: err })
    }
}

export const executerAgent = async (prompt, tools) => {
    const config = {
        systemInstruction: INSTRUCTIONS,
        // chaque tool MCP devient une "functionDeclaration" Gemini
        tools: [{ functionDeclarations: tools.map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: t.inputSchema })) }],
    }
    const contents = [{ role: "user", parts: [{ text: prompt }] }] // historique de la conversation
    const etapes = [] // tools exécutées : { tool, arguments, data }

    for (let tour = 0; tour < 5; tour++) {
        const response = await generer({ contents, config })

        // Pas de tool demandée : c'est la réponse finale
        if (!response.functionCalls) return { reponse: response.text, etapes }

        // Sinon : on exécute les tools demandées et on renvoie les résultats au modèle
        contents.push(response.content)
        const resultats = []
        for (const { id, name, args } of response.functionCalls) {
            const data = await executerTool(name, args)
            etapes.push({ tool: name, arguments: args, data })
            resultats.push({ functionResponse: { id, name, response: { result: data } } })
        }
        contents.push({ role: "user", parts: resultats })
    }
    return { reponse: "Nombre maximum d'étapes atteint.", etapes }
}

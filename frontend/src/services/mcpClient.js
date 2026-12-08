// Client MCP : dialogue avec le serveur MCP du backend (POST /mcp)
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { BACKEND_URL, getValidToken } from "./api"

const MCP_URL = `${BACKEND_URL}/mcp`

// En-têtes envoyés au serveur MCP : le token de l'utilisateur connecté
// (renouvelé avec le refresh token s'il a expiré)
// Les tools le transmettent à l'API, avec les mêmes droits que l'utilisateur
const entetes = async () => {
    const token = await getValidToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
}

// Ouvre une connexion, exécute action(client), puis ferme la connexion
const avecClient = async (action) => {
    const client = new Client({ name: "frontend-ecommerce", version: "1.0.0" })
    await client.connect(new StreamableHTTPClientTransport(new URL(MCP_URL), { requestInit: { headers: await entetes() } }))
    try {
        return await action(client)
    } finally {
        await client.close()
    }
}

// Liste des tools : [{ name, description, inputSchema }, ...]
export const listerTools = () => avecClient(async (client) => (await client.listTools()).tools)

// Exécute une tool et renvoie son résultat (objet JSON ou { message })
export const executerTool = (nom, args) => avecClient(async (client) => {
    const texte = (await client.callTool({ name: nom, arguments: args })).content[0].text
    try {
        return JSON.parse(texte)
    } catch {
        return { message: texte }
    }
})

const express=require("express")
const dotenv=require("dotenv")
const mongoose=require("mongoose")
const cors=require("cors")
const path=require("path")
const app=express()
dotenv.config()
app.use(express.json())
// CORS : en production, seule l'adresse du frontend est autorisée (CORS_ORIGIN dans .env)
app.use(cors(process.env.CORS_ORIGIN ? { origin: process.env.CORS_ORIGIN.split(',') } : {}))
// images envoyées (articles, avatars) : http://localhost:3001/uploads/<fichier>
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

const CategorieRouter=require("./routes/categorie.route.js")
const articleRouter =require("./routes/article.route")
const scategorieRouter =require("./routes/scategorie.route")
const userRouter =require("./routes/user.route")
const orderRouter =require("./routes/order.route")
const statsRouter =require("./routes/stats.route")
const iaRouter =require("./routes/ia.route")
const uploadRouter =require("./routes/upload.route")


app.use("/api/categories",CategorieRouter)
app.use('/api/articles', articleRouter);
app.use('/api/scategories', scategorieRouter);
app.use('/api/users', userRouter);
app.use('/api/orders', orderRouter);
app.use('/api/stats', statsRouter);
app.use('/api/ia', iaRouter);
app.use('/api/upload', uploadRouter);

// ============================================================
// Serveur MCP : expose les services web sous forme de "tools"
// adresse : http://localhost:PORT/mcp
// ============================================================
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StreamableHTTPServerTransport } = require("@modelcontextprotocol/sdk/server/streamableHttp.js");

// Import des fichiers qui contiennent les tools
const categorieTools = require("./mcp-server/tools/categorie.tools");
const scategorieTools = require("./mcp-server/tools/scategorie.tools");
const articleTools = require("./mcp-server/tools/article.tools");
const catalogueTools = require("./mcp-server/tools/catalogue.tools");
const creerApiFetch = require("./mcp-server/tools/apiFetch");

// Création du serveur MCP et ajout de toutes les tools
// authorization : en-tête "Bearer <token>" envoyé par le frontend,
// transmis par les tools à l'API (mêmes droits que l'utilisateur connecté)
function createMcpServer(authorization) {
const server = new McpServer({ name: "ecommerce-mcp-server", version: "1.0.0" });
const apiFetch = creerApiFetch(authorization);
categorieTools(server, apiFetch);   // tools des catégories
scategorieTools(server, apiFetch);  // tools des sous-catégories
articleTools(server, apiFetch);     // tools des articles
catalogueTools(server, apiFetch);   // tools supplémentaires (recherche, stock, panier...)
return server;
}

// Toutes les requêtes MCP arrivent sur POST /mcp
app.post("/mcp", async (req, res) => {
// Un nouveau serveur pour chaque requête (mode simple, sans session)
const server = createMcpServer(req.headers.authorization);
const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

// Quand la réponse est envoyée, on ferme le serveur et le transport
res.on("close", () => {
transport.close();
server.close();
});

await server.connect(transport);
await transport.handleRequest(req, res, req.body);
});

// Démarrage seulement si on lance "node app.js" (ou nodemon) :
// les tests importent app sans ouvrir de port ni se connecter à la base principale
if (require.main === module) {
// connexion à la base de données : MONGODB_URI (production) ou base locale
mongoose.connect(process.env.MONGODB_URI || process.env.databaselocal)
.then(() => {console.log("DataBase Successfully Connected");})
.catch(err => { console.log("Unable to connect to database", err);
process.exit(); });
app.listen(process.env.PORT, () => {
console.log(`Server is listening on port ${process.env.PORT}`); });
}
module.exports = app;

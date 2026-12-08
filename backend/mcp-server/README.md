# Serveur MCP — E-commerce

Ce serveur MCP expose l'API Express du backend sous forme de **tools**.
Le serveur MCP est intégré à `app.js` (route `POST /mcp`).
Chaque tool appelle un service web avec `fetch`.

## Structure

```
mcp-server/
└── tools/
    ├── categorie.tools.js    # tools des catégories
    ├── scategorie.tools.js   # tools des sous-catégories
    ├── article.tools.js      # tools des articles
    └── catalogue.tools.js    # tools supplémentaires
```

## Lancement

```bash
npm start   # API + serveur MCP -> http://localhost:3001/mcp
```

L'adresse de l'API utilisée par les tools est dans le `.env` :

```
API_URL=http://localhost:3001/api
```

Sur Vercel, remplacer cette valeur par l'adresse du déploiement.

Pour tester les tools : `npx @modelcontextprotocol/inspector`, puis choisir
le transport **Streamable HTTP** et l'URL `http://localhost:3001/mcp`.

## Les tools

| Fichier | Tools |
|---|---|
| categorie.tools.js  | `list_categories`, `get_categorie`, `create_categorie`, `update_categorie`, `delete_categorie` |
| scategorie.tools.js | `list_scategories`, `get_scategorie`, `list_scategories_by_categorie`, `create_scategorie`, `update_scategorie`, `delete_scategorie` |
| article.tools.js    | `list_articles`, `get_article`, `create_article`, `update_article`, `delete_article` |
| catalogue.tools.js  | `search_articles`, `list_articles_by_scategorie`, `get_article_by_reference`, `list_marques`, `low_stock_articles`, `update_stock`, `check_cart`, `get_catalogue_tree`, `get_catalogue_stats` |

## Utilisation depuis le frontend (React)

```bash
npm install @modelcontextprotocol/sdk
```

```js
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const client = new Client({ name: "frontend", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(new URL("http://localhost:3001/mcp")));

const result = await client.callTool({
  name: "search_articles",
  arguments: { keyword: "samsung", prixMax: 3000 },
});
const articles = JSON.parse(result.content[0].text);
```

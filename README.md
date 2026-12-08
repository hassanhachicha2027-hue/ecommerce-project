# ecommerce-project

Application e-commerce MERN (MongoDB, Express, React, Node.js) réalisée dans le cadre des ateliers ESSAT Gabès.

## Structure

- `backend/` : API Express + MongoDB (authentification JWT, rôles, commandes, upload d'images, statistiques, serveur MCP, proxy Gemini)
- `frontend/` : application React (Vite, React-Bootstrap) : boutique, panier, commandes, administration, agent IA
- `docs/`, `backend/docs/`, `frontend/docs/` : ateliers (tutoriels HTML)

## Lancement en local

```bash
# backend
cd backend
cp .env.example .env    # puis remplir les valeurs
npm install
npm start               # http://localhost:3001

# frontend
cd frontend
npm install
npm run dev             # http://localhost:5173
```

Tests du backend : `cd backend && npm test`

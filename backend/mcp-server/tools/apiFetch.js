// ============================================================
// fetch vers l'API Express en transmettant le token de l'utilisateur
// ------------------------------------------------------------
// Le frontend envoie son token au serveur MCP (en-tête Authorization).
// Les tools le renvoient à l'API : elles ont donc les mêmes droits
// que l'utilisateur connecté (ex : create_article seulement pour un admin).
// ============================================================

// authorization = valeur de l'en-tête reçu, ex : "Bearer eyJhbGciOi..."
function creerApiFetch(authorization) {
  return (url, options = {}) =>
    fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        ...(authorization ? { Authorization: authorization } : {}),
      },
    });
}

module.exports = creerApiFetch;

/**
*
* Middleware qui vérifie le rôle de l'utilisateur connecté
* À placer APRÈS verifyToken, qui remplit req.user = { id, role }
*
* Exemple : router.post('/', verifyToken, authorizeRoles('admin'), ...)
*
* @param {...string} roles - rôles autorisés (ex : 'admin', 'user')
*
* @return
* @status 401 Utilisateur non authentifié (verifyToken absent)
* @status 403 Rôle non autorisé
*
*/
const authorizeRoles = (...roles) => {
return (req, res, next) => {
if (!req.user) return res.status(401).send({ success: false, message: 'User not authenticated' })
if (!roles.includes(req.user.role)) {
return res.status(403).send({ success: false, message: `Access denied: role '${req.user.role}' is not allowed` })
}
next()
}
}
module.exports = { authorizeRoles }

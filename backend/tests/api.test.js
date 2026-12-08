// ============================================================
// Tests automatisés de l'API (node:test + Supertest)
// Lancement : npm test (dans backend)
// Base utilisée : <base locale>_test, vidée au début et à la fin
// ============================================================
process.env.NODE_ENV = 'test' // désactive la limitation du nombre de requêtes
require('dotenv').config({ quiet: true })
const { describe, test, before, after } = require('node:test')
const assert = require('node:assert/strict')

// Aucun email réellement envoyé : les fonctions Brevo sont remplacées
// AVANT de charger app (les routes les récupèrent au chargement)
const brevo = require('../utils/brevo')
for (const nom of Object.keys(brevo)) brevo[nom] = async () => ({ messageId: 'test' })

const request = require('supertest')
const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const app = require('../app')
const User = require('../models/user')
const Article = require('../models/article')
const Order = require('../models/order')

// base de test : même serveur MongoDB, nom de base suffixé par _test
const URI_TEST = process.env.MONGODB_URI_TEST || process.env.databaselocal.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2')

let admin, client, autre, article // tokens et article de test
const auth = (t) => ({ Authorization: `Bearer ${t.token}` })

// Crée un compte actif et renvoie { user, token, refreshToken } via la vraie route /login
const creerCompte = async (email, role = 'user') => {
    await User.create({ email, password: 'Test1234', firstname: 'Test', lastname: role, role, isActive: true })
    const res = await request(app).post('/api/users/login').send({ email, password: 'Test1234' })
    return res.body
}

before(async () => {
    await mongoose.connect(URI_TEST)
    await mongoose.connection.dropDatabase()
    admin = await creerCompte('admin@test.tn', 'admin')
    client = await creerCompte('client@test.tn')
    autre = await creerCompte('autre@test.tn')
    article = await Article.create({ reference: 'T-001', designation: 'Clavier test', prix: 50, marque: 'Test', qtestock: 10 })
    await Article.create({ reference: 'T-002', designation: 'Souris test', prix: 20, marque: 'Logi', qtestock: 3 })
})

after(async () => {
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
})

describe('Sécurité des routes', () => {
    test('modifier un article sans token : 403', async () => {
        const res = await request(app).put(`/api/articles/${article._id}`).send({ prix: 1 })
        assert.equal(res.status, 403)
    })
    test('supprimer un article avec un compte user : 403', async () => {
        const res = await request(app).delete(`/api/articles/${article._id}`).set(auth(client))
        assert.equal(res.status, 403)
    })
    test('créer une catégorie avec un compte user : 403', async () => {
        const res = await request(app).post('/api/categories').set(auth(client)).send({ nomcategorie: 'X' })
        assert.equal(res.status, 403)
    })
    test('liste des utilisateurs : refusée au user, permise à l\'admin', async () => {
        assert.equal((await request(app).get('/api/users').set(auth(client))).status, 403)
        const res = await request(app).get('/api/users').set(auth(admin))
        assert.equal(res.status, 200)
        assert.equal(res.body[0].password, undefined)
    })
    test('l\'ancienne route GET /status/edit n\'existe plus', async () => {
        const res = await request(app).get('/api/users/status/edit?email=client@test.tn')
        assert.notEqual(res.status, 200)
    })
    test('l\'admin modifie un article : 200', async () => {
        const res = await request(app).put(`/api/articles/${article._id}`).set(auth(admin)).send({ prix: 55 })
        assert.equal(res.status, 200)
        assert.equal(res.body.prix, 55)
    })
})

describe('Authentification', () => {
    test('le login renvoie token et refreshToken', () => {
        assert.ok(client.token)
        assert.ok(client.refreshToken)
    })
    test('refresh-token renvoie un nouveau token valide', async () => {
        const res = await request(app).post('/api/users/refresh-token').send({ refreshToken: client.refreshToken })
        assert.equal(res.status, 200)
        assert.equal(jwt.verify(res.body.token, process.env.SECRET).role, 'user')
    })
    test('refresh-token modifié : 401', async () => {
        const res = await request(app).post('/api/users/refresh-token').send({ refreshToken: client.refreshToken.slice(0, -2) + 'xx' })
        assert.equal(res.status, 401)
    })
    test('changer de mot de passe invalide l\'ancien refresh token', async () => {
        const res = await request(app).put('/api/users/me/password').set(auth(autre)).send({ oldPassword: 'Test1234', newPassword: 'Nouveau123' })
        assert.equal(res.status, 200)
        const r2 = await request(app).post('/api/users/refresh-token').send({ refreshToken: autre.refreshToken })
        assert.equal(r2.status, 401)
        autre = { ...autre, ...res.body } // nouveaux tokens
    })
    test('mauvais mot de passe actuel : 400', async () => {
        const res = await request(app).put('/api/users/me/password').set(auth(client)).send({ oldPassword: 'faux', newPassword: 'Nouveau123' })
        assert.equal(res.status, 400)
    })
    test('profil : lecture et modification', async () => {
        const res = await request(app).put('/api/users/me').set(auth(client)).send({ firstname: 'Sami', lastname: 'Ben Ali', role: 'admin' })
        assert.equal(res.body.user.firstname, 'Sami')
        assert.equal(res.body.user.role, 'user') // le rôle ne peut pas être changé par l'utilisateur
        const me = await request(app).get('/api/users/me').set(auth(client))
        assert.equal(me.body.user.lastname, 'Ben Ali')
    })
    test('admin : désactiver un compte et changer un rôle', async () => {
        const users = (await request(app).get('/api/users').set(auth(admin))).body
        const cible = users.find((u) => u.email === 'autre@test.tn')
        const r1 = await request(app).put(`/api/users/${cible._id}/status`).set(auth(admin)).send({ isActive: false })
        assert.equal(r1.body.user.isActive, false)
        const r2 = await request(app).put(`/api/users/${cible._id}/role`).set(auth(admin)).send({ role: 'admin' })
        assert.equal(r2.body.user.role, 'admin')
        await request(app).put(`/api/users/${cible._id}/status`).set(auth(admin)).send({ isActive: true })
        await request(app).put(`/api/users/${cible._id}/role`).set(auth(admin)).send({ role: 'user' })
    })
    test('l\'admin ne peut pas modifier son propre compte', async () => {
        const users = (await request(app).get('/api/users').set(auth(admin))).body
        const moi = users.find((u) => u.email === 'admin@test.tn')
        const res = await request(app).put(`/api/users/${moi._id}/role`).set(auth(admin)).send({ role: 'user' })
        assert.equal(res.status, 400)
    })
})

describe('Catalogue paginé', () => {
    test('recherche, filtre de prix et pagination', async () => {
        const res = await request(app).get('/api/articles/paginate?search=souris&limit=1').set(auth(client))
        assert.equal(res.body.total, 1)
        assert.equal(res.body.articles[0].reference, 'T-002')
        const r2 = await request(app).get('/api/articles/paginate?limit=1&page=2&tri=prix').set(auth(client))
        assert.equal(r2.body.pages, 2)
        assert.equal(r2.body.articles[0].reference, 'T-001') // 2e article par prix croissant
        const r3 = await request(app).get('/api/articles/paginate?minPrix=30').set(auth(client))
        assert.equal(r3.body.total, 1)
    })
})

describe('Commandes', () => {
    const livraison = { nom: 'Sami Ben Ali', telephone: '22123456', adresse: '12 rue de Gabès', ville: 'Gabès' }
    let commande

    test('passer une commande : prix de la base et stock décrémenté', async () => {
        const res = await request(app).post('/api/orders').set(auth(client))
            .send({ lignes: [{ article: article._id, quantite: 2, prix: 1 }], livraison })
        assert.equal(res.status, 201)
        commande = res.body.order
        assert.equal(commande.total, 110) // 2 x 55 : le prix envoyé (1) est ignoré
        assert.equal((await Article.findById(article._id)).qtestock, 8)
    })
    test('stock insuffisant : 400 et aucun stock retiré', async () => {
        const souris = await Article.findOne({ reference: 'T-002' })
        const res = await request(app).post('/api/orders').set(auth(client))
            .send({ lignes: [{ article: article._id, quantite: 1 }, { article: souris._id, quantite: 99 }], livraison })
        assert.equal(res.status, 400)
        assert.match(res.body.message, /Insufficient stock/)
        assert.equal((await Article.findById(article._id)).qtestock, 8) // le clavier a été remis en stock
    })
    test('adresse incomplète : 400', async () => {
        const res = await request(app).post('/api/orders').set(auth(client)).send({ lignes: [{ article: article._id, quantite: 1 }], livraison: { nom: 'X' } })
        assert.equal(res.status, 400)
    })
    test('paiement par carte sans clé Stripe : 400', async () => {
        if (process.env.STRIPE_SECRET_KEY) return
        const res = await request(app).post('/api/orders').set(auth(client)).send({ lignes: [{ article: article._id, quantite: 1 }], livraison, paiement: 'carte' })
        assert.equal(res.status, 400)
    })
    test('mes commandes, et commande d\'un autre client interdite', async () => {
        const mine = await request(app).get('/api/orders/mine').set(auth(client))
        assert.equal(mine.body.length, 1)
        const res = await request(app).get(`/api/orders/${commande._id}`).set(auth(autre))
        assert.equal(res.status, 403)
    })
    test('annuler sa commande remet le stock', async () => {
        const res = await request(app).put(`/api/orders/${commande._id}/cancel`).set(auth(client))
        assert.equal(res.body.statut, 'annulee')
        assert.equal((await Article.findById(article._id)).qtestock, 10)
    })
    test('admin : changer le statut d\'une commande', async () => {
        const c = (await request(app).post('/api/orders').set(auth(client)).send({ lignes: [{ article: article._id, quantite: 1 }], livraison })).body.order
        assert.equal((await request(app).put(`/api/orders/${c._id}/status`).set(auth(client)).send({ statut: 'livree' })).status, 403)
        const res = await request(app).put(`/api/orders/${c._id}/status`).set(auth(admin)).send({ statut: 'livree' })
        assert.equal(res.body.statut, 'livree')
        assert.equal(res.body.paiementStatut, 'paye')
    })
})

describe('Avis et statistiques', () => {
    test('un seul avis par client, moyenne calculée', async () => {
        const url = `/api/articles/${article._id}/reviews`
        assert.equal((await request(app).post(url).set(auth(client)).send({ note: 4, commentaire: 'Bien' })).status, 201)
        assert.equal((await request(app).post(url).set(auth(client)).send({ note: 5 })).status, 400)
        await request(app).post(url).set(auth(autre)).send({ note: 5 })
        const res = await request(app).get(url)
        assert.equal(res.body.total, 2)
        assert.equal(res.body.moyenne, 4.5)
    })
    test('note hors limites : 400', async () => {
        const res = await request(app).post(`/api/articles/${article._id}/reviews`).set(auth(admin)).send({ note: 9 })
        assert.equal(res.status, 400)
    })
    test('statistiques : admin seulement', async () => {
        assert.equal((await request(app).get('/api/stats').set(auth(client))).status, 403)
        const res = await request(app).get('/api/stats').set(auth(admin))
        assert.equal(res.body.nbCommandes, 2)
        assert.equal(res.body.chiffreAffaires, 55) // la commande annulée n'est pas comptée
        assert.equal(res.body.ventes7j.length, 7)
        assert.ok(res.body.stockBas.map((a) => a.reference).includes('T-002'))
    })
})

describe('Upload d\'images', () => {
    const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')
    test('l\'admin envoie une image : URL renvoyée', async () => {
        const res = await request(app).post('/api/upload').set(auth(admin)).attach('image', PNG, { filename: 'test.png', contentType: 'image/png' })
        assert.equal(res.status, 201)
        assert.match(res.body.url, /\/uploads\/.+\.png$/)
        require('fs').unlinkSync(require('path').join(__dirname, '..', 'uploads', res.body.url.split('/').pop()))
    })
    test('fichier qui n\'est pas une image : 400', async () => {
        const res = await request(app).post('/api/upload').set(auth(admin)).attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' })
        assert.equal(res.status, 400)
    })
    test('upload refusé à un user : 403', async () => {
        const res = await request(app).post('/api/upload').set(auth(client)).attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
        assert.equal(res.status, 403)
    })
})

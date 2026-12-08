// ============================================================
// Envoi d'emails transactionnels avec l'API Brevo
// Variables .env : BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME
// ============================================================

const BREVO_URL = "https://api.brevo.com/v3/smtp/email"

// Envoie un email : to = { email, name }
const envoyerEmail = async ({ to, subject, html }) => {
    const response = await fetch(BREVO_URL, {
        method: "POST",
        headers: {
            "api-key": process.env.BREVO_API_KEY,
            "Content-Type": "application/json",
            accept: "application/json",
        },
        body: JSON.stringify({
            sender: { email: process.env.BREVO_SENDER_EMAIL, name: process.env.BREVO_SENDER_NAME || "E-commerce" },
            to: [to],
            subject,
            htmlContent: html,
        }),
    })
    if (!response.ok) {
        const detail = await response.text()
        throw new Error(`Brevo ${response.status} : ${detail}`)
    }
    return response.json() // { messageId }
}

// Email d'activation envoyé après l'inscription
const envoyerEmailActivation = (user, lien) =>
    envoyerEmail({
        to: { email: user.email, name: `${user.firstname} ${user.lastname}` },
        subject: "Activez votre compte",
        html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto">
            <h2>Bienvenue ${user.firstname} !</h2>
            <p>Merci pour votre inscription. Cliquez sur le bouton ci-dessous pour activer votre compte :</p>
            <p style="text-align:center;margin:30px 0">
                <a href="${lien}" style="background:#1976d2;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none">
                    Activer mon compte
                </a>
            </p>
            <p style="color:#666;font-size:13px">Ce lien expire dans 24 heures. Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.</p>
        </div>`,
    })

// Email de réinitialisation du mot de passe (mot de passe oublié)
const envoyerEmailReset = (user, lien) =>
    envoyerEmail({
        to: { email: user.email, name: `${user.firstname} ${user.lastname}` },
        subject: "Réinitialisation de votre mot de passe",
        html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto">
            <h2>Bonjour ${user.firstname},</h2>
            <p>Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le bouton ci-dessous pour en choisir un nouveau :</p>
            <p style="text-align:center;margin:30px 0">
                <a href="${lien}" style="background:#198754;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none">
                    Choisir un nouveau mot de passe
                </a>
            </p>
            <p style="color:#666;font-size:13px">Ce lien expire dans 15 minutes et ne peut servir qu'une fois. Si vous n'avez rien demandé, ignorez cet email : votre mot de passe reste inchangé.</p>
        </div>`,
    })

// Email de confirmation de commande : récapitulatif des lignes et du total
const envoyerEmailCommande = (user, order) => {
    const lignes = order.lignes.map((l) => `
                <tr>
                    <td style="padding:6px;border-bottom:1px solid #eee">${l.designation}</td>
                    <td style="padding:6px;border-bottom:1px solid #eee;text-align:center">${l.quantite}</td>
                    <td style="padding:6px;border-bottom:1px solid #eee;text-align:right">${(l.prix * l.quantite).toFixed(3)} TND</td>
                </tr>`).join("")
    return envoyerEmail({
        to: { email: user.email, name: `${user.firstname} ${user.lastname}` },
        subject: `Confirmation de votre commande n° ${String(order._id).slice(-6).toUpperCase()}`,
        html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
            <h2>Merci ${user.firstname} !</h2>
            <p>Votre commande <strong>n° ${String(order._id).slice(-6).toUpperCase()}</strong> a bien été enregistrée.</p>
            <table style="width:100%;border-collapse:collapse;font-size:14px">
                <tr style="background:#f5f5f5"><th style="padding:6px;text-align:left">Article</th><th style="padding:6px">Qté</th><th style="padding:6px;text-align:right">Montant</th></tr>
                ${lignes}
                <tr><td colspan="2" style="padding:8px;text-align:right"><strong>Total</strong></td>
                    <td style="padding:8px;text-align:right"><strong>${order.total.toFixed(3)} TND</strong></td></tr>
            </table>
            <p>Paiement : ${order.paiement === "carte" ? "par carte (payé)" : "à la livraison"}<br>
               Livraison : ${order.livraison.nom}, ${order.livraison.adresse}, ${order.livraison.ville}</p>
            <p style="color:#666;font-size:13px">Vous pouvez suivre votre commande dans la rubrique « Mes commandes » du site.</p>
        </div>`,
    })
}

module.exports = { envoyerEmail, envoyerEmailActivation, envoyerEmailReset, envoyerEmailCommande }

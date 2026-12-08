// Route protégée : affiche la page seulement si l'utilisateur est connecté
// sinon redirection vers /login (en gardant la page demandée pour y revenir)
// role="admin" : page réservée aux administrateurs
import { Navigate, useLocation } from "react-router"
import { Alert, Container } from "react-bootstrap"
import { useAuth } from "../../context/AuthContext"
import { isAuthenticated } from "../../services/authService"

const ProtectedRoute = ({ children, role }) => {
    const { user } = useAuth()
    const location = useLocation()

    if (!user || !isAuthenticated()) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />
    }
    if (role && user.role !== role) {
        return (
            <Container className="my-5">
                <Alert variant="danger">Accès refusé : cette page est réservée aux administrateurs.</Alert>
            </Container>
        )
    }
    return children
}

export default ProtectedRoute

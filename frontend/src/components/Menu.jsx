import Badge from 'react-bootstrap/Badge';
import Button from 'react-bootstrap/Button';
import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import NavDropdown from 'react-bootstrap/NavDropdown';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

function Menu() {
  const { user, logout } = useAuth()
  const { nombre } = useCart()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  // titre du menu utilisateur : photo (ou 👤) + prénom
  const titreUser = user && (
    <span>
      {user.avatar
        ? <img src={user.avatar} alt="" width={24} height={24} className="rounded-circle me-1" style={{ objectFit: 'cover' }} />
        : '👤 '}
      {user.firstname}
    </span>
  )

  return (
    <Navbar expand="lg" className="bg-body-tertiary">
      <Container fluid>
        <Navbar.Brand as={Link} to="/">E-Commerce</Navbar.Brand>
        <Navbar.Toggle aria-controls="navbarScroll" />
        <Navbar.Collapse id="navbarScroll">
          <Nav className="me-auto my-2 my-lg-0">
            <Nav.Link as={Link} to="/articlecl">Boutique</Nav.Link>
            {user && <Nav.Link as={Link} to="/mes-commandes">Mes commandes</Nav.Link>}
            <NavDropdown title="IA" id="navbarIaDropdown">
              <NavDropdown.Item as={Link} to="/articleIA">Articles IA</NavDropdown.Item>
              <NavDropdown.Divider />
              <NavDropdown.Header>IA-MCP</NavDropdown.Header>
              <NavDropdown.Item as={Link} to="/ia-mcp/categories">Catégories</NavDropdown.Item>
              <NavDropdown.Item as={Link} to="/ia-mcp/scategories">S/Catégories</NavDropdown.Item>
              <NavDropdown.Item as={Link} to="/ia-mcp/articles">Articles</NavDropdown.Item>
            </NavDropdown>
            {/* menu Administration : seulement pour le rôle admin */}
            {user?.role === 'admin' && (
              <NavDropdown title="Administration" id="navbarAdminDropdown">
                <NavDropdown.Item as={Link} to="/admin">Tableau de bord</NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/articleadm">Articles</NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/admin/categories">Catégories</NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/admin/commandes">Commandes</NavDropdown.Item>
                <NavDropdown.Item as={Link} to="/admin/users">Utilisateurs</NavDropdown.Item>
              </NavDropdown>
            )}
          </Nav>
          <Nav.Link as={Link} to="/panier" className="me-3" aria-label="Panier">
            🛒 Panier {nombre > 0 && <Badge bg="danger" pill>{nombre}</Badge>}
          </Nav.Link>
          {/* Utilisateur connecté ou liens de connexion / inscription */}
          {user ? (
            <NavDropdown title={titreUser} id="navbarUserDropdown" align="end">
              <NavDropdown.ItemText className="small text-muted">{user.email}</NavDropdown.ItemText>
              <NavDropdown.Divider />
              <NavDropdown.Item as={Link} to="/profil">Mon profil</NavDropdown.Item>
              <NavDropdown.Item as={Link} to="/mes-commandes">Mes commandes</NavDropdown.Item>
              <NavDropdown.Divider />
              <NavDropdown.Item onClick={handleLogout}>Déconnexion</NavDropdown.Item>
            </NavDropdown>
          ) : (
            <Nav>
              <Nav.Link as={Link} to="/login">Connexion</Nav.Link>
              <Button as={Link} to="/register" variant="primary" size="sm" className="align-self-center">Inscription</Button>
            </Nav>
          )}
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default Menu;

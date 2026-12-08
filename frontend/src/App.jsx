import { Navigate, Route, Routes } from "react-router"
import Menu from "./components/Menu"
import Listarticles from "./components/Listarticles"
import Listarticlesclient from "./components/Listarticlesclient"
import ListarticlesIA from "./components/ListarticlesIA"
import CategoriesMCP from "./components/ia-mcp/CategoriesMCP"
import ScategoriesMCP from "./components/ia-mcp/ScategoriesMCP"
import ArticlesMCP from "./components/ia-mcp/ArticlesMCP"
import Login from "./components/auth/Login"
import Register from "./components/auth/Register"
import ProtectedRoute from "./components/auth/ProtectedRoute"
import ForgotPassword from "./components/auth/ForgotPassword"
import ResetPassword from "./components/auth/ResetPassword"
import Profil from "./components/auth/Profil"
import ArticleDetail from "./components/shop/ArticleDetail"
import Panier from "./components/shop/Panier"
import Commande from "./components/shop/Commande"
import CommandeSucces from "./components/shop/CommandeSucces"
import MesCommandes from "./components/shop/MesCommandes"
import Dashboard from "./components/admin/Dashboard"
import AdminCategories from "./components/admin/AdminCategories"
import AdminUsers from "./components/admin/AdminUsers"
import AdminCommandes from "./components/admin/AdminCommandes"

// raccourcis : page réservée aux utilisateurs connectés / aux administrateurs
const Connecte = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>
const Admin = ({ children }) => <ProtectedRoute role="admin">{children}</ProtectedRoute>

function App() {


  return (
    <>
      <Menu/>
      <Routes>
        <Route path="/" element={<Navigate to="/articlecl" replace/>}/>
        <Route path="/login" element={<Login/>}/>
        <Route path="/register" element={<Register/>}/>
        {/* Mot de passe oublié : pages publiques (l'utilisateur n'est pas connecté) */}
        <Route path="/forgot-password" element={<ForgotPassword/>}/>
        <Route path="/reset_password/:id/:token" element={<ResetPassword/>}/>

        {/* Boutique : le backend exige le token pour lire les articles */}
        <Route path="/articlecl" element={<Connecte><Listarticlesclient/></Connecte>}/>
        <Route path="/article/:id" element={<Connecte><ArticleDetail/></Connecte>}/>
        <Route path="/panier" element={<Panier/>}/>
        <Route path="/commande" element={<Connecte><Commande/></Connecte>}/>
        <Route path="/commande/succes" element={<Connecte><CommandeSucces/></Connecte>}/>
        <Route path="/mes-commandes" element={<Connecte><MesCommandes/></Connecte>}/>
        <Route path="/profil" element={<Connecte><Profil/></Connecte>}/>

        {/* Administration : rôle admin obligatoire */}
        <Route path="/admin" element={<Admin><Dashboard/></Admin>}/>
        <Route path="/articleadm" element={<Admin><Listarticles/></Admin>}/>
        <Route path="/admin/categories" element={<Admin><AdminCategories/></Admin>}/>
        <Route path="/admin/commandes" element={<Admin><AdminCommandes/></Admin>}/>
        <Route path="/admin/users" element={<Admin><AdminUsers/></Admin>}/>

        {/* Pages IA : les tools MCP utilisent le token de l'utilisateur connecté */}
        <Route path="/articleIA" element={<Connecte><ListarticlesIA/></Connecte>}/>
        <Route path="/ia-mcp/categories" element={<Connecte><CategoriesMCP/></Connecte>}/>
        <Route path="/ia-mcp/scategories" element={<Connecte><ScategoriesMCP/></Connecte>}/>
        <Route path="/ia-mcp/articles" element={<Connecte><ArticlesMCP/></Connecte>}/>

        <Route path="*" element={<div className="container my-5"><h2>Page introuvable</h2></div>}/>
      </Routes>
    </>
  )
}

export default App

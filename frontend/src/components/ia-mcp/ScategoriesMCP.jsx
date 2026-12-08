// Menu IA-MCP > S/Catégories : agent avec les tools des sous-catégories
import PromptMCP from "./PromptMCP"

const TOOLS = ["list_scategories", "get_scategorie", "list_scategories_by_categorie",
    "create_scategorie", "update_scategorie", "delete_scategorie"]
const COLONNES = [["nomscategorie", "Sous-catégorie"], ["categorieID.nomcategorie", "Catégorie"], ["imagescat", "Image"]]

const ScategoriesMCP = () => <PromptMCP titre="IA-MCP : Sous-catégories" tools={TOOLS} colonnes={COLONNES} />

export default ScategoriesMCP

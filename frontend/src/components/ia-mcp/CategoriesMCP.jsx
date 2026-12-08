// Menu IA-MCP > Categories : agent avec les tools des catégories
import PromptMCP from "./PromptMCP"

const TOOLS = ["list_categories", "get_categorie", "create_categorie", "update_categorie", "delete_categorie"]
const COLONNES = [["nomcategorie", "Catégorie"], ["imagecategorie", "Image"]]

const CategoriesMCP = () => <PromptMCP titre="IA-MCP : Catégories" tools={TOOLS} colonnes={COLONNES} />

export default CategoriesMCP

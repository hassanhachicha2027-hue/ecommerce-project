// Menu IA-MCP > Articles : agent avec les tools des articles
import PromptMCP from "./PromptMCP"

const TOOLS = ["list_articles", "get_article", "create_article", "update_article", "delete_article",
    "search_articles", "list_articles_by_scategorie", "get_article_by_reference", "low_stock_articles", "update_stock"]
const COLONNES = [["reference", "Référence"], ["designation", "Désignation"], ["marque", "Marque"],
    ["prix", "Prix (TND)"], ["qtestock", "Stock"], ["scategorieID.nomscategorie", "S/Catégorie"], ["imageart", "Image"]]

const ArticlesMCP = () => <PromptMCP titre="IA-MCP : Articles" tools={TOOLS} colonnes={COLONNES} />

export default ArticlesMCP

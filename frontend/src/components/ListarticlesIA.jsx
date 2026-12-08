// Articles IA : même agent que IA-MCP > Articles, mais en lecture seule
import PromptMCP from "./ia-mcp/PromptMCP"

const TOOLS = ["list_articles", "get_article", "get_article_by_reference",
    "search_articles", "list_articles_by_scategorie", "low_stock_articles"]
const COLONNES = [["reference", "Référence"], ["designation", "Désignation"], ["marque", "Marque"],
    ["prix", "Prix (TND)"], ["qtestock", "Stock"], ["imageart", "Image"]]

const ListarticlesIA = () => <PromptMCP titre="Articles IA" tools={TOOLS} colonnes={COLONNES} />

export default ListarticlesIA

import { useState } from 'react';
import { Link } from 'react-router';
import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import { useCart } from '../context/CartContext';
import { prixTND } from '../utils/format';

function Cardarticle({ article }) {
  const { ajouter } = useCart()
  const [ajoute, setAjoute] = useState(false)

  // ajoute au panier et affiche "Ajouté ✓" pendant 1,5 seconde
  const handleAjouter = () => {
    ajouter(article)
    setAjoute(true)
    setTimeout(() => setAjoute(false), 1500)
  }

  return (
    <Card className="h-100 shadow-sm">
      <Link to={`/article/${article._id}`}>
        <Card.Img
          variant="top"
          src={article.imageart}
          alt={article.designation}
          style={{ height: '200px', objectFit: 'contain', padding: '10px' }}
        />
      </Link>
      <Card.Body className="d-flex flex-column">
        <Card.Title className="fs-6">
          <Link to={`/article/${article._id}`} className="text-decoration-none text-dark">{article.designation}</Link>
        </Card.Title>
        <Card.Text className="text-muted small mb-1">
          Réf : {article.reference}
        </Card.Text>
        <Card.Text className="text-muted small mb-2">
          Marque : {article.marque}
        </Card.Text>
        <Card.Text className="fw-bold text-primary fs-5 mt-auto">
          {prixTND(article.prix)}
        </Card.Text>
        <Button
          variant={ajoute ? 'success' : 'primary'}
          disabled={article.qtestock <= 0}
          onClick={handleAjouter}
        >
          {article.qtestock <= 0 ? 'Rupture de stock' : ajoute ? 'Ajouté ✓' : 'Ajouter au panier'}
        </Button>
      </Card.Body>
    </Card>
  );
}

export default Cardarticle;

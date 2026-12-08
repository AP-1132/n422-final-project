import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState("");

  const outOfStock = product.stock <= 0;

  async function handleAddToCart() {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }

    try {
      setAdding(true);
      setFeedback("");
      await addToCart(product.id, 1);
      setFeedback("Added to cart");
      setTimeout(() => setFeedback(""), 2000);
    } catch (err) {
      setFeedback(err.message || "Could not add item");
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-card-image-wrap">
        <img
          src={product.image || "https://via.placeholder.com/400x300?text=No+Image"}
          alt={product.name}
          className="product-card-image"
        />
      </Link>

      <div className="product-card-body">
        <Link to={`/products/${product.id}`} className="product-card-title">
          <h3>{product.name}</h3>
        </Link>

        <p className="product-card-price">${Number(product.price).toFixed(2)}</p>

        <p className={`product-stock ${outOfStock ? "out-of-stock" : ""}`}>
          {outOfStock ? "Out of stock" : `${product.stock} in stock`}
        </p>

        <div className="product-card-actions">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock || adding}
            className="btn btn-primary btn-block"
          >
            {outOfStock ? "Sold Out" : adding ? "Adding..." : "Add to Cart"}
          </button>
        </div>

        {feedback && <p className="product-feedback">{feedback}</p>}
      </div>
    </article>
  );
}
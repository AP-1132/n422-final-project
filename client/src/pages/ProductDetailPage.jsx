import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchProduct() {
      try {
        setLoading(true);
        setError("");
        const data = await apiRequest(`/products/${id}`);
        if (!ignore) {
          setProduct(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Product not found.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchProduct();
    return () => {
      ignore = true;
    };
  }, [id]);

  async function handleAddToCart() {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }

    try {
      setAdding(true);
      setFeedback("");
      await addToCart(product.id, quantity);
      setFeedback("Added to your cart!");
    } catch (err) {
      setFeedback(err.message || "Failed to add item to cart.");
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <div className="page-status">Loading product...</div>;
  }

  if (error || !product) {
    return (
      <div className="page-status">
        <p className="error-text">{error || "Product not found."}</p>
        <Link to="/" className="btn btn-outline">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  return (
    <section className="product-detail-page">
      <Link to="/" className="back-link">
        &larr; Back to Catalog
      </Link>

      <div className="product-detail-layout">
        <div className="product-detail-image-wrap">
          <img
            src={product.image || "https://via.placeholder.com/600x450?text=No+Image"}
            alt={product.name}
            className="product-detail-image"
          />
        </div>

        <div className="product-detail-info">
          <h1>{product.name}</h1>
          <p className="product-detail-price">
            ${Number(product.price).toFixed(2)}
          </p>

          <p className={`product-stock ${outOfStock ? "out-of-stock" : ""}`}>
            {outOfStock ? "Out of stock" : `${product.stock} available`}
          </p>

          <p className="product-detail-description">
            {product.description || "No description available."}
          </p>

          {!outOfStock && (
            <div className="detail-actions">
              <div className="quantity-selector">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="qty-btn"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="qty-value">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock, q + 1))
                  }
                  className="qty-btn"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={adding}
                className="btn btn-primary"
              >
                {adding ? "Adding..." : "Add to Cart"}
              </button>
            </div>
          )}

          {feedback && (
            <div className="detail-feedback">
              <p>{feedback}</p>
              <Link to="/cart" className="link">
                View Cart &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
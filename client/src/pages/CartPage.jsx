import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function CartPage() {
  const { token } = useAuth();
  const { items, loading, subtotal, updateQuantity, removeFromCart } = useCart();

  const [busyId, setBusyId] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");

  async function handleQuantityChange(itemId, newQty) {
    if (newQty < 1) return;
    try {
      setError("");
      setBusyId(itemId);
      await updateQuantity(itemId, newQty);
    } catch (err) {
      setError(err.message || "Could not update quantity.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(itemId) {
    try {
      setError("");
      setBusyId(itemId);
      await removeFromCart(itemId);
    } catch (err) {
      setError(err.message || "Could not remove item.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCheckout() {
    try {
      setError("");
      setCheckingOut(true);
      const data = await apiRequest("/create-checkout-session", {
        method: "POST",
        token,
      });
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("Stripe checkout URL not returned.");
      }
    } catch (err) {
      setError(err.message || "Checkout failed. Please try again.");
      setCheckingOut(false);
    }
  }

  if (loading) {
    return <div className="page-status">Loading your cart...</div>;
  }

  return (
    <section className="cart-page">
      <h1>Your Shopping Cart</h1>

      {error && <div className="alert alert-error">{error}</div>}

      {items.length === 0 ? (
        <div className="empty-cart">
          <p>Your cart is currently empty.</p>
          <Link to="/" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map((item) => {
              const product = item.product;
              const lineTotal = Number(product.price) * item.quantity;
              const isBusy = busyId === item.id;

              return (
                <div key={item.id} className="cart-item">
                  <img
                    src={
                      product.image ||
                      "https://via.placeholder.com/120x120?text=No+Image"
                    }
                    alt={product.name}
                    className="cart-item-image"
                  />

                  <div className="cart-item-info">
                    <Link to={`/products/${product.id}`} className="cart-item-title">
                      {product.name}
                    </Link>
                    <p className="cart-item-price">
                      ${Number(product.price).toFixed(2)} each
                    </p>
                  </div>

                  <div className="quantity-selector">
                    <button
                      type="button"
                      disabled={isBusy || item.quantity <= 1}
                      onClick={() =>
                        handleQuantityChange(item.id, item.quantity - 1)
                      }
                      className="qty-btn"
                    >
                      -
                    </button>
                    <span className="qty-value">{item.quantity}</span>
                    <button
                      type="button"
                      disabled={isBusy || item.quantity >= product.stock}
                      onClick={() =>
                        handleQuantityChange(item.id, item.quantity + 1)
                      }
                      className="qty-btn"
                    >
                      +
                    </button>
                  </div>

                  <div className="cart-item-total">
                    ${lineTotal.toFixed(2)}
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRemove(item.id)}
                    className="btn btn-outline btn-sm"
                  >
                    Remove
                  </button>
                </div>
              );
            })}
          </div>

          <aside className="cart-summary">
            <h2>Order Summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={checkingOut}
              className="btn btn-primary btn-block"
            >
              {checkingOut ? "Redirecting to Stripe..." : "Proceed to Checkout"}
            </button>
          </aside>
        </div>
      )}
    </section>
  );
}
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function OrderConfirmationPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");

  const { token } = useAuth();
  const { clearCartState, refreshCart } = useCart();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (!sessionId || !token || verifiedRef.current) {
      if (!sessionId) {
        setError("Missing Stripe session ID.");
        setLoading(false);
      }
      return;
    }

    verifiedRef.current = true;

    async function verifyOrder() {
      try {
        setLoading(true);
        const data = await apiRequest("/orders/verify-session", {
          method: "POST",
          token,
          body: { sessionId },
        });
        setOrder(data.order);
        clearCartState();
        await refreshCart();
      } catch (err) {
        setError(err.message || "Could not verify your payment.");
      } finally {
        setLoading(false);
      }
    }

    verifyOrder();
  }, [sessionId, token, clearCartState, refreshCart]);

  if (loading) {
    return <div className="page-status">Confirming your payment...</div>;
  }

  if (error) {
    return (
      <section className="confirmation-page">
        <div className="confirmation-card">
          <h1>Payment Verification Issue</h1>
          <p className="error-text">{error}</p>
          <div className="confirmation-actions">
            <Link to="/orders" className="btn btn-primary">
              Check Order History
            </Link>
            <Link to="/cart" className="btn btn-outline">
              Back to Cart
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="confirmation-page">
      <div className="confirmation-card">
        <p className="confirmation-badge">Payment Successful</p>
        <h1>Thank you for your order!</h1>
        <p className="subtitle">Order #{order.id} has been confirmed.</p>

        <div className="order-items-list">
          {order.items.map((item) => (
            <div key={item.id} className="order-item-row">
              <span>
                {item.product?.name || `Product #${item.productId}`} &times;{" "}
                {item.quantity}
              </span>
              <span>
                ${(Number(item.price) * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        <div className="summary-row summary-total">
          <span>Total Paid</span>
          <span>${Number(order.total).toFixed(2)}</span>
        </div>

        <div className="confirmation-actions">
          <Link to="/orders" className="btn btn-primary">
            View Order History
          </Link>
          <Link to="/" className="btn btn-outline">
            Continue Shopping
          </Link>
        </div>
      </div>
    </section>
  );
}
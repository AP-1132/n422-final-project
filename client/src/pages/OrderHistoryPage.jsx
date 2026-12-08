import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";

export default function OrderHistoryPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchOrders() {
      try {
        setLoading(true);
        const data = await apiRequest("/orders", { token });
        if (!ignore) {
          setOrders(data);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load orders.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    if (token) {
      fetchOrders();
    }
    return () => {
      ignore = true;
    };
  }, [token]);

  if (loading) {
    return <div className="page-status">Loading order history...</div>;
  }

  if (error) {
    return <div className="page-status error-text">{error}</div>;
  }

  return (
    <section className="orders-page">
      <h1>Order History</h1>

      {orders.length === 0 ? (
        <div className="empty-cart">
          <p>You haven&apos;t placed any orders yet.</p>
          <Link to="/" className="btn btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article key={order.id} className="order-card">
              <div className="order-card-header">
                <div>
                  <strong>Order #{order.id}</strong>
                  <span className="order-date">
                    {new Date(order.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <strong className="order-total">
                  ${Number(order.total).toFixed(2)}
                </strong>
              </div>

              <div className="order-items-list">
                {order.items.map((item) => (
                  <div key={item.id} className="order-item-row">
                    <span>
                      {item.product?.name || `Product #${item.productId}`}{" "}
                      &times; {item.quantity}
                    </span>
                    <span>
                      ${(Number(item.price) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
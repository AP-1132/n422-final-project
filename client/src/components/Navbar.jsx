import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount, clearCartState } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    clearCartState();
    navigate("/");
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          Storefront
        </Link>

        <nav className="navbar-links">
          <NavLink to="/" end className="nav-link">
            Catalog
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/orders" className="nav-link">
                Orders
              </NavLink>
              <NavLink to="/cart" className="nav-link cart-link">
                Cart
                {itemCount > 0 && <span className="cart-badge">{itemCount}</span>}
              </NavLink>
              <span className="nav-user">{user?.email}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-outline btn-sm"
              >
                Log Out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Log In
              </NavLink>
              <NavLink to="/signup" className="btn btn-primary btn-sm">
                Sign Up
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
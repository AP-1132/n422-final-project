import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import ProductCard from "../components/ProductCard";

export default function CatalogPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchProducts() {
      try {
        setLoading(true);
        const data = await apiRequest("/products");
        if (!ignore) {
          setProducts(Array.isArray(data) ? data : data.products || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load products.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchProducts();
    return () => {
      ignore = true;
    };
  }, []);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  if (loading) {
    return <div className="page-status">Loading products...</div>;
  }

  if (error) {
    return <div className="page-status error-text">{error}</div>;
  }

  return (
    <section className="catalog-page">
      <div className="catalog-header">
        <div>
          <h1>Shop All Products</h1>
          <p className="subtitle">Browse our curated collection</p>
        </div>

        <input
          type="search"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      {filteredProducts.length === 0 ? (
        <p className="empty-state">No products match your search.</p>
      ) : (
        <div className="product-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
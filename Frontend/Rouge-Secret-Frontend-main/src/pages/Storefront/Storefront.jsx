import React, { useEffect, useState } from "react";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import { IoArrowBack } from "react-icons/io5";
import { storeIntegration } from '../../utils/apiIntegration';
import "./Storefront.css";

const Storefront = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab = location.pathname.split("/").pop().toLowerCase();

  // Set dynamic title and back button visibility
  let pageTitle = "Storefront";
  let showBackButton = false;

  switch (activeTab) {
    case "coins":
      pageTitle = "Coins and Payment";
      showBackButton = true;
      break;
    case "products":
      pageTitle = "Add Products";
      showBackButton = true;
      break;
    case "coinshistory":
      pageTitle = " Coins History";
      showBackButton = true;
      break;
    default:
      pageTitle = "Storefront";
      showBackButton = false;
  }

  // Fetch products from backend
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (activeTab === 'storefront') {
      setLoading(true);
      setError(null);
      storeIntegration.getProducts()
        .then((products) => {
          setProducts(Array.isArray(products) ? products : []);
        })
        .catch(() => {
          setError('Failed to load products.');
        })
        .finally(() => setLoading(false));
    }
  }, [activeTab]);

  return (
    <div>
      <div className="Storefront-header">
        <div className="Storefront-left">
          {showBackButton && (
            <button className="back-button" onClick={() => navigate(-1)}>
              <IoArrowBack size={20} />
            </button>
          )}
          <h2 className="Storefront-title">{pageTitle}</h2>
        </div>

        <div className="Storefront-header-buttons">
          <button className={`Storefront-button ${activeTab === "coins" ? "active" : ""}`} onClick={() => navigate("coins")}>Coins</button>
          <button className={`Storefront-button ${activeTab === "products" ? "active" : ""}`} onClick={() => navigate("Products")}>Add Products +</button>
          <button className={`Storefront-button ${activeTab === "coinshistory" ? "active" : ""}`} onClick={() => navigate("Coinshistory")}>Coins History</button>
        </div>
      </div>
      {/* Render product cards dynamically from backend */}
      {activeTab === 'storefront' && (
        <div className="store-items" style={{ padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '20px' }}>
          {loading && <div>Loading products...</div>}
          {error && <div style={{ color: 'red' }}>{error}</div>}
          {!loading && !error && products.length === 0 && <div>No products found.</div>}
          {!loading && !error && products.map(product => (
            <div className="Buy-card" key={product.id}>
              <img src={product.images && product.images[0]?.image ? product.images[0].image : 'https://via.placeholder.com/100'} alt={product.title} className="image" />
              <h3 className="Buy-title">{product.title}</h3>
              <p className="Buy-description">{product.description}</p>
              <p style={{ color: '#1877f2', margin: 0 }}>{product.price ? `$${product.price}` : ''}</p>
              <button className="buy-button">Buy Now</button>
            </div>
          ))}
        </div>
      )}
      <Outlet />
    </div>
  );
};

export default Storefront;


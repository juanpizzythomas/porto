import React, { useEffect, useState } from "react";
import "./Coins.css";
import { authIntegration } from "../../utils/apiIntegration";

const Coins = () => {
  const [coinPackages, setCoinPackages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    authIntegration.getCoinPackages()
      .then((data) => {
        setCoinPackages(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        setError("Failed to load coin packages.");
      })
      .finally(() => setLoading(false));
  }, []);

  // Static fallback if no data
  const fallbackPackages = Array(6).fill({
    title: "Package A",
    description: "Get 500 coins for just $4.99. Perfect for small purchases and gifts!",
    image: "/path/to/coins.jpg",
  });

  const displayPackages = coinPackages.length > 0 ? coinPackages : fallbackPackages;

  return (
    <div className="coin-packages">
      {loading && <div>Loading coin packages...</div>}
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {!loading && !error && displayPackages.map((pkg, index) => (
        <div className="Buy-card" key={pkg.id || index}>
          <img src={pkg.image || pkg.icon || 'https://via.placeholder.com/100'} alt={pkg.name || pkg.title} className="image" />
          <h3 className="Buy-title">{pkg.name || pkg.title}</h3>
          <p className="Buy-description">{pkg.description || `Get ${pkg.coins_amount || 0} coins for $${pkg.price_usd || ''}`}</p>
          <button className="buy-button">Buy Now</button>
        </div>
      ))}
    </div>
  );
};

export default Coins;

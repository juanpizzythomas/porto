import React from "react";
import "./FriendStorefront.css";

const FriendStorefront = () => {
  const packages = Array(6).fill({
    title: "A",
    description: "Perfect for small purchases and gifts!",
    image: "/path/to/coins.jpg", // Replace with actual path or import
  });

  return (
    <div className="Buy">
      {packages.map((pkg, index) => (
        <div className="Buy-card" key={index}>
          <img src={pkg.image} alt="-----" className="image" />
          <h3 className="Buy-title">{pkg.title}</h3>
          <p className="Buy-description">{pkg.description}</p>
          <button className="buy-button">Buy Now</button>
        </div>
      ))}
    </div>
  );
};

export default FriendStorefront;

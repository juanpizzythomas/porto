import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { storeIntegration, paymentsIntegration } from '../../utils/apiIntegration';
import { Loading, Button, Input, Card } from '../common';
import './Store.css';

const Store = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    stock: '',
    images: []
  });
  const [wallet, setWallet] = useState(null);
  const [coinPackages, setCoinPackages] = useState([]);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Fetch data on component mount
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Fetch initial data
  const fetchInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchProducts(),
        fetchCategories(),
        fetchWallet(),
        fetchCoinPackages()
      ]);
    } catch (error) {
      console.error('Error fetching initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch products
  const fetchProducts = async (params = {}) => {
    try {
      const response = await storeIntegration.getProducts(params);
      if (response) {
        setProducts(response);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const response = await storeIntegration.getCategories();
      if (response) {
        setCategories(response);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Fetch wallet
  const fetchWallet = async () => {
    try {
      const response = await paymentsIntegration.getWallet();
      if (response) {
        setWallet(response);
      }
    } catch (error) {
      console.error('Error fetching wallet:', error);
    }
  };

  // Fetch coin packages
  const fetchCoinPackages = async () => {
    try {
      const response = await paymentsIntegration.getCoinPackages();
      if (response) {
        setCoinPackages(response);
      }
    } catch (error) {
      console.error('Error fetching coin packages:', error);
    }
  };

  // Search products
  const handleSearch = async () => {
    const params = {};
    if (searchQuery) params.q = searchQuery;
    if (selectedCategory) params.category = selectedCategory;
    
    await fetchProducts(params);
  };

  // Create new product
  const handleCreateProduct = async () => {
    try {
      const productData = {
        ...newProduct,
        price: parseFloat(newProduct.price),
        stock: parseInt(newProduct.stock)
      };

      const response = await storeIntegration.createProduct(productData);
      if (response) {
        setProducts(prev => [...prev, response]);
        setShowAddProduct(false);
        setNewProduct({
          name: '',
          description: '',
          price: '',
          category: '',
          stock: '',
          images: []
        });
      }
    } catch (error) {
      console.error('Error creating product:', error);
    }
  };

  // Update product
  const handleUpdateProduct = async (productId, productData) => {
    try {
      const response = await storeIntegration.updateProduct(productId, productData);
      if (response) {
        setProducts(prev => prev.map(product => 
          product.id === productId ? response : product
        ));
      }
    } catch (error) {
      console.error('Error updating product:', error);
    }
  };

  // Delete product
  const handleDeleteProduct = async (productId) => {
    try {
      await storeIntegration.deleteProduct(productId);
      setProducts(prev => prev.filter(product => product.id !== productId));
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  // Purchase product
  const handlePurchaseProduct = async (product) => {
    setSelectedProduct(product);
    setShowPurchaseModal(true);
  };

  // Confirm purchase
  const handleConfirmPurchase = async () => {
    if (!selectedProduct || !wallet) return;

    try {
      const orderData = {
        product: selectedProduct.id,
        quantity: 1,
        total_amount: selectedProduct.price
      };

      const response = await storeIntegration.createOrder(orderData);
      if (response) {
        // Update wallet balance
        await fetchWallet();
        setShowPurchaseModal(false);
        setSelectedProduct(null);
      }
    } catch (error) {
      console.error('Error purchasing product:', error);
    }
  };

  // Purchase coins
  const handlePurchaseCoins = async (packageData) => {
    try {
      const response = await paymentsIntegration.purchaseCoins(packageData);
      if (response) {
        // Update wallet balance
        await fetchWallet();
      }
    } catch (error) {
      console.error('Error purchasing coins:', error);
    }
  };

  if (loading) {
    return (
      <div className="store-container">
        <Loading />
      </div>
    );
  }

  return (
    <div className="store-container">
      {/* Store Header */}
      <div className="store-header">
        <h2>Store</h2>
        {wallet && (
          <div className="wallet-info">
            <span>💰 {wallet.balance || 0} coins</span>
          </div>
        )}
      </div>

      {/* Search and Filters */}
      <div className="store-filters">
        <div className="search-section">
          <Input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          />
          <Button variant="primary" onClick={handleSearch}>
            Search
          </Button>
        </div>

        <div className="category-filter">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowAddProduct(true)}
        >
          Add Product
        </Button>
      </div>

      {/* Coin Packages */}
      <div className="coin-packages">
        <h3>Buy Coins</h3>
        <div className="packages-grid">
          {coinPackages.map((pkg) => (
            <Card key={pkg.id} className="package-card">
              <h4>{pkg.name}</h4>
              <p className="package-coins">💰 {pkg.coins} coins</p>
              <p className="package-price">${pkg.price}</p>
              <Button
                variant="primary"
                onClick={() => handlePurchaseCoins(pkg)}
              >
                Buy Now
              </Button>
            </Card>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div className="products-section">
        <h3>Products</h3>
        <div className="products-grid">
          {products.map((product) => (
            <Card key={product.id} className="product-card">
              {product.images && product.images.length > 0 && (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="product-image"
                />
              )}
              <div className="product-info">
                <h4>{product.name}</h4>
                <p>{product.description}</p>
                <div className="product-meta">
                  <span className="product-price">💰 {product.price} coins</span>
                  <span className="product-stock">Stock: {product.stock}</span>
                </div>
                <div className="product-actions">
                  <Button
                    variant="primary"
                    onClick={() => handlePurchaseProduct(product)}
                    disabled={product.stock <= 0}
                  >
                    {product.stock > 0 ? 'Buy Now' : 'Out of Stock'}
                  </Button>
                  {product.seller?.id === user?.id && (
                    <>
                      <Button
                        variant="outline"
                        size="small"
                        onClick={() => handleUpdateProduct(product.id, product)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="small"
                        onClick={() => handleDeleteProduct(product.id)}
                      >
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddProduct && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Add New Product</h3>
            <Input
              type="text"
              placeholder="Product Name"
              value={newProduct.name}
              onChange={(e) => setNewProduct(prev => ({ ...prev, name: e.target.value }))}
            />
            <Input
              type="text"
              placeholder="Description"
              value={newProduct.description}
              onChange={(e) => setNewProduct(prev => ({ ...prev, description: e.target.value }))}
            />
            <Input
              type="number"
              placeholder="Price (coins)"
              value={newProduct.price}
              onChange={(e) => setNewProduct(prev => ({ ...prev, price: e.target.value }))}
            />
            <Input
              type="number"
              placeholder="Stock"
              value={newProduct.stock}
              onChange={(e) => setNewProduct(prev => ({ ...prev, stock: e.target.value }))}
            />
            <select
              value={newProduct.category}
              onChange={(e) => setNewProduct(prev => ({ ...prev, category: e.target.value }))}
            >
              <option value="">Select Category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <div className="modal-actions">
              <Button
                variant="outline"
                onClick={() => setShowAddProduct(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleCreateProduct}
                disabled={!newProduct.name.trim() || !newProduct.price}
              >
                Add Product
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Purchase Modal */}
      {showPurchaseModal && selectedProduct && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Confirm Purchase</h3>
            <div className="purchase-details">
              <h4>{selectedProduct.name}</h4>
              <p>{selectedProduct.description}</p>
              <p className="purchase-price">Price: 💰 {selectedProduct.price} coins</p>
              {wallet && (
                <p className="wallet-balance">
                  Your Balance: 💰 {wallet.balance || 0} coins
                </p>
              )}
            </div>
            <div className="modal-actions">
              <Button
                variant="outline"
                onClick={() => setShowPurchaseModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleConfirmPurchase}
                disabled={!wallet || wallet.balance < selectedProduct.price}
              >
                Confirm Purchase
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Store; 
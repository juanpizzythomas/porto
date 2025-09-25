import React, { useState, useEffect } from 'react';
import { productAPI } from '../../utils/api';
import './ProductApproval.css';

const ProductApproval = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [approvalNote, setApprovalNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [filter, setFilter] = useState('pending'); // pending, approved, rejected
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [showBulkActions, setShowBulkActions] = useState(false);

  useEffect(() => {
    setProducts([]); // Reset products when filter changes
    setError(null); // Clear any previous errors
    fetchProducts();
  }, [filter]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      let response;

      switch (filter) {
        case 'pending':
          response = await productAPI.getPendingProducts();
          break;
        case 'approved':
          response = await productAPI.getProducts({ is_approved: true });
          break;
        case 'rejected':
          response = await productAPI.getProducts({ is_approved: false, status: 'rejected' });
          break;
        default:
          response = await productAPI.getProducts();
      }

      console.log('API Response:', response); // Debug log

      // Handle different response structures
      let productsData = [];
      if (response && response.data) {
        // If response has data property (from create_200_response)
        productsData = Array.isArray(response.data) ? response.data : [];
      } else if (response && response.results) {
        // If response has results property (paginated)
        productsData = Array.isArray(response.results) ? response.results : [];
      } else if (Array.isArray(response)) {
        // If response is directly an array
        productsData = response;
      } else {
        // Fallback to empty array
        console.warn('Unexpected response structure:', response);
        productsData = [];
      }

      console.log('Products data:', productsData); // Debug log
      setProducts(productsData);
    } catch (err) {
      setError('Failed to fetch products');
      console.error('Error fetching products:', err);
      setProducts([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (productId) => {
    try {
      await productAPI.approveProduct(productId, {
        approval_note: approvalNote,
        approved_at: new Date().toISOString(),
      });
      
      setShowModal(false);
      setApprovalNote('');
      fetchProducts();
      
      // Show success message
      alert('Product approved successfully!');
    } catch (err) {
      setError('Failed to approve product');
      console.error('Error approving product:', err);
    }
  };

  const handleReject = async (productId) => {
    try {
      await productAPI.rejectProduct(productId, {
        rejection_reason: rejectionReason,
        rejected_at: new Date().toISOString(),
      });
      
      setShowModal(false);
      setRejectionReason('');
      fetchProducts();
      
      // Show success message
      alert('Product rejected successfully!');
    } catch (err) {
      setError('Failed to reject product');
      console.error('Error rejecting product:', err);
    }
  };

  const openModal = (product, action) => {
    setSelectedProduct({ ...product, action });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedProduct(null);
    setApprovalNote('');
    setRejectionReason('');
  };

  const handleProductSelect = (productId) => {
    setSelectedProducts(prev => {
      if (prev.includes(productId)) {
        return prev.filter(id => id !== productId);
      } else {
        return [...prev, productId];
      }
    });
  };

  const handleSelectAll = () => {
    if (!Array.isArray(products)) return;

    if (selectedProducts.length === products.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(products.map(p => p.id));
    }
  };

  const handleBulkApprove = async () => {
    try {
      for (const productId of selectedProducts) {
        await productAPI.approveProduct(productId, {
          approval_note: 'Bulk approved',
          approved_at: new Date().toISOString(),
        });
      }

      setSelectedProducts([]);
      fetchProducts();
      alert(`${selectedProducts.length} products approved successfully!`);
    } catch (err) {
      setError('Failed to bulk approve products');
      console.error('Error bulk approving products:', err);
    }
  };

  const handleBulkReject = async () => {
    const reason = prompt('Enter rejection reason for all selected products:');
    if (!reason) return;

    try {
      for (const productId of selectedProducts) {
        await productAPI.rejectProduct(productId, {
          rejection_reason: reason,
          rejected_at: new Date().toISOString(),
        });
      }

      setSelectedProducts([]);
      fetchProducts();
      alert(`${selectedProducts.length} products rejected successfully!`);
    } catch (err) {
      setError('Failed to bulk reject products');
      console.error('Error bulk rejecting products:', err);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="product-approval-container">
        <div className="loading-spinner">Loading products...</div>
      </div>
    );
  }

  return (
    <div className="product-approval-container">
      <div className="product-approval-header">
        <h1>Product Approval Management</h1>
        <div className="header-controls">
          <div className="filter-controls">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="filter-select"
            >
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="all">All Products</option>
            </select>

            {filter === 'pending' && products.length > 0 && (
              <div className="select-all-control">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedProducts.length === products.length}
                    onChange={handleSelectAll}
                  />
                  Select All ({products.length})
                </label>
              </div>
            )}
          </div>

          {selectedProducts.length > 0 && filter === 'pending' && (
            <div className="bulk-actions">
              <span className="selected-count">{selectedProducts.length} selected</span>
              <button
                className="btn-bulk-approve"
                onClick={handleBulkApprove}
              >
                Bulk Approve
              </button>
              <button
                className="btn-bulk-reject"
                onClick={handleBulkReject}
              >
                Bulk Reject
              </button>
              <button
                className="btn-clear-selection"
                onClick={() => setSelectedProducts([])}
              >
                Clear Selection
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      <div className="products-grid">
        {!Array.isArray(products) || products.length === 0 ? (
          <div className="no-products">
            <p>No products found for the selected filter.</p>
          </div>
        ) : (
          products.map((product) => (
            <div key={product.id} className="product-card">
              {filter === 'pending' && (
                <div className="product-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedProducts.includes(product.id)}
                    onChange={() => handleProductSelect(product.id)}
                  />
                </div>
              )}

              <div className="product-image">
                {product.images && product.images.length > 0 ? (
                  <img src={product.images[0].image_url} alt={product.title} />
                ) : (
                  <div className="no-image">No Image</div>
                )}
              </div>
              
              <div className="product-info">
                <h3>{product.title}</h3>
                <p className="product-description">{product.short_description || product.description}</p>
                
                <div className="product-details">
                  <div className="detail-row">
                    <span className="label">Price:</span>
                    <span className="value">{formatPrice(product.price)}</span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Seller:</span>
                    <span className="value">{product.seller?.username || 'Unknown'}</span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Category:</span>
                    <span className="value">{product.category?.name || 'Uncategorized'}</span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Stock:</span>
                    <span className="value">{product.stock_quantity}</span>
                  </div>
                  
                  <div className="detail-row">
                    <span className="label">Created:</span>
                    <span className="value">{formatDate(product.created_at)}</span>
                  </div>
                </div>

                <div className="product-status">
                  <span className={`status-badge ${product.is_approved ? 'approved' : 'pending'}`}>
                    {product.is_approved ? 'Approved' : 'Pending Approval'}
                  </span>
                </div>

                {!product.is_approved && (
                  <div className="product-actions">
                    <button
                      className="btn-approve"
                      onClick={() => openModal(product, 'approve')}
                    >
                      Approve
                    </button>
                    <button
                      className="btn-reject"
                      onClick={() => openModal(product, 'reject')}
                    >
                      Reject
                    </button>
                    <button
                      className="btn-view"
                      onClick={() => openModal(product, 'view')}
                    >
                      View Details
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Approval/Rejection Modal */}
      {showModal && selectedProduct && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {selectedProduct.action === 'approve' && 'Approve Product'}
                {selectedProduct.action === 'reject' && 'Reject Product'}
                {selectedProduct.action === 'view' && 'Product Details'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>

            <div className="modal-body">
              {selectedProduct.action === 'view' ? (
                <div className="product-details-modal">
                  <h3>{selectedProduct.title}</h3>
                  <p><strong>Description:</strong> {selectedProduct.description}</p>
                  <p><strong>Price:</strong> {formatPrice(selectedProduct.price)}</p>
                  <p><strong>Seller:</strong> {selectedProduct.seller?.username}</p>
                  <p><strong>Category:</strong> {selectedProduct.category?.name}</p>
                  <p><strong>Stock:</strong> {selectedProduct.stock_quantity}</p>
                  <p><strong>SKU:</strong> {selectedProduct.sku}</p>
                  <p><strong>Created:</strong> {formatDate(selectedProduct.created_at)}</p>
                </div>
              ) : (
                <>
                  <div className="product-summary">
                    <h3>{selectedProduct.title}</h3>
                    <p>{selectedProduct.short_description}</p>
                  </div>

                  {selectedProduct.action === 'approve' && (
                    <div className="form-group">
                      <label>Approval Note (Optional):</label>
                      <textarea
                        value={approvalNote}
                        onChange={(e) => setApprovalNote(e.target.value)}
                        placeholder="Add a note about this approval..."
                        rows="3"
                      />
                    </div>
                  )}

                  {selectedProduct.action === 'reject' && (
                    <div className="form-group">
                      <label>Rejection Reason:</label>
                      <textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Please provide a reason for rejection..."
                        rows="3"
                        required
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="modal-footer">
              {selectedProduct.action === 'approve' && (
                <button
                  className="btn-approve"
                  onClick={() => handleApprove(selectedProduct.id)}
                >
                  Approve Product
                </button>
              )}
              
              {selectedProduct.action === 'reject' && (
                <button
                  className="btn-reject"
                  onClick={() => handleReject(selectedProduct.id)}
                  disabled={!rejectionReason.trim()}
                >
                  Reject Product
                </button>
              )}
              
              <button className="btn-cancel" onClick={closeModal}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductApproval;
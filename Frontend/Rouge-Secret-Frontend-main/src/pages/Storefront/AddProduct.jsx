import React, { useState, useEffect } from 'react';
import { productAPI, categoryAPI } from '../../utils/api';
import './AddProduct.css';

const AddProduct = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    short_description: '',
    price: '',
    stock_quantity: '',
    category: '',
    subcategory: '',
    tags: '',
    is_digital: false,
  });
  
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [images, setImages] = useState([]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (formData.category) {
      fetchSubcategories(formData.category);
    } else {
      setSubcategories([]);
    }
  }, [formData.category]);

  const fetchCategories = async () => {
    try {
      const response = await categoryAPI.getCategories();
      setCategories(response.results || response);
    } catch (err) {
      setError('Failed to load categories');
      console.error('Error fetching categories:', err);
    }
  };

  const fetchSubcategories = async (categoryId) => {
    try {
      const response = await categoryAPI.getSubcategories(categoryId);
      setSubcategories(response.results || response);
    } catch (err) {
      setError('Failed to load subcategories');
      console.error('Error fetching subcategories:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImages(files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form before submission
    if (!validateForm()) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();
      
      // Add product data
      Object.keys(formData).forEach(key => {
        if (formData[key] !== '') {
          formDataToSend.append(key, formData[key]);
        }
      });
      
      // Add images
      images.forEach((image, index) => {
        formDataToSend.append(`images`, image);
      });

      // Create product
      const response = await productAPI.createProduct(formDataToSend);
      
      setSuccess(true);
      setFormData({
        title: '',
        description: '',
        short_description: '',
        price: '',
        stock_quantity: '',
        category: '',
        subcategory: '',
        tags: '',
        is_digital: false,
      });
      setImages([]);
      
      // Show success message - no alert needed as we have success state
      
    } catch (err) {
      setError(err.message || 'Failed to create product');
      console.error('Error creating product:', err);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    return (
      formData.title.trim() &&
      formData.description.trim() &&
      formData.price > 0 &&
      formData.stock_quantity >= 0 &&
      formData.category
    );
  };

  return (
    <div className="add-product-container">
      <div className="add-product-header">
        <h1>Add New Product</h1>
        <p>Create a new product listing. Your product will be reviewed by admin before appearing in the marketplace.</p>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      {success && (
        <div className="success-message">
          Product created successfully! It will be reviewed by admin before appearing in the marketplace.
          <button onClick={() => setSuccess(false)}>×</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="add-product-form">
        <div className="form-section">
          <h3>Basic Information</h3>
          
          <div className="form-group">
            <label htmlFor="title">Product Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              placeholder="Enter product title"
            />
          </div>

          <div className="form-group">
            <label htmlFor="short_description">Short Description</label>
            <input
              type="text"
              id="short_description"
              name="short_description"
              value={formData.short_description}
              onChange={handleInputChange}
              placeholder="Brief description (max 500 characters)"
              maxLength="500"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Full Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              rows="5"
              placeholder="Detailed product description"
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Pricing & Inventory</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">Price *</label>
              <input
                type="number"
                id="price"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                required
                min="0"
                step="0.01"
                placeholder="0.00"
              />
            </div>

            <div className="form-group">
              <label htmlFor="stock_quantity">Stock Quantity *</label>
              <input
                type="number"
                id="stock_quantity"
                name="stock_quantity"
                value={formData.stock_quantity}
                onChange={handleInputChange}
                required
                min="0"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Category & Classification</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category *</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                required
              >
                <option value="">Select a category</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="subcategory">Subcategory</label>
              <select
                id="subcategory"
                name="subcategory"
                value={formData.subcategory}
                onChange={handleInputChange}
                disabled={!formData.category}
              >
                <option value="">Select a subcategory</option>
                {subcategories.map(subcategory => (
                  <option key={subcategory.id} value={subcategory.id}>
                    {subcategory.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tags">Tags</label>
            <input
              type="text"
              id="tags"
              name="tags"
              value={formData.tags}
              onChange={handleInputChange}
              placeholder="Enter tags separated by commas"
            />
          </div>

          <div className="form-group checkbox-group">
            <label>
              <input
                type="checkbox"
                name="is_digital"
                checked={formData.is_digital}
                onChange={handleInputChange}
              />
              This is a digital product
            </label>
          </div>
        </div>

        <div className="form-section">
          <h3>Product Images</h3>
          
          <div className="form-group">
            <label htmlFor="images">Product Images</label>
            <input
              type="file"
              id="images"
              name="images"
              onChange={handleImageChange}
              multiple
              accept="image/*"
            />
            <p className="help-text">Upload multiple images. First image will be the main product image.</p>
          </div>

          {images.length > 0 && (
            <div className="image-preview">
              <h4>Selected Images:</h4>
              <div className="image-list">
                {images.map((image, index) => (
                  <div key={index} className="image-item">
                    <img src={URL.createObjectURL(image)} alt={`Preview ${index + 1}`} />
                    <span>{image.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn-submit"
            disabled={loading || !validateForm()}
          >
            {loading ? 'Creating Product...' : 'Create Product'}
          </button>
          
          <button
            type="button"
            className="btn-cancel"
            onClick={() => {
              setFormData({
                title: '',
                description: '',
                short_description: '',
                price: '',
                stock_quantity: '',
                category: '',
                subcategory: '',
                tags: '',
                is_digital: false,
              });
              setImages([]);
            }}
          >
            Clear Form
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;

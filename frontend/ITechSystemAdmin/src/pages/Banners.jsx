import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { bannerService, getImageUrl } from '../services/backendApi';
import '../styles/banners.css';

export const Banners = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    ctaText: '',
    ctaLink: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      const data = await bannerService.getAll();
      setBanners(data);
    } catch (error) {
      showToast('Error fetching banners', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      ctaText: '',
      ctaLink: ''
    });
    setImageFile(null);
    setImagePreview('');
  };

  const handleAddBanner = async () => {
    if (!formData.title || !imageFile) {
      showToast('Please fill in title and select an image', 'error');
      return;
    }

    try {
      await bannerService.add(formData, imageFile);
      showToast('Banner added successfully', 'success');
      setIsAddModalOpen(false);
      resetForm();
      await fetchBanners();
    } catch (error) {
      showToast('Error adding banner: ' + error.message, 'error');
    }
  };

  const handleEditBanner = (banner) => {
    setSelectedBanner(banner);
    setFormData({
      title: banner.title,
      description: banner.description || '',
      ctaText: banner.ctaText || '',
      ctaLink: banner.ctaLink || banner.link || ''
    });
    setImageFile(null);
    setImagePreview(banner.image ? getImageUrl(banner.image) : '');
    setIsEditModalOpen(true);
  };

  const handleUpdateBanner = async () => {
    if (!formData.title) {
      showToast('Please fill in title', 'error');
      return;
    }

    try {
      await bannerService.update(selectedBanner.id, formData, imageFile);
      showToast('Banner updated successfully', 'success');
      setIsEditModalOpen(false);
      resetForm();
      await fetchBanners();
    } catch (error) {
      showToast('Error updating banner: ' + error.message, 'error');
    }
  };

  const handleDeleteBanner = (banner) => {
    setSelectedBanner(banner);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await bannerService.delete(selectedBanner.id);
      showToast('Banner deleted successfully', 'success');
      setIsDeleteConfirmOpen(false);
      await fetchBanners();
    } catch (error) {
      showToast('Error deleting banner: ' + error.message, 'error');
    }
  };

  return (
    <div className="banners-page">
      <div className="banners-header">
        <h1>Banner Management</h1>
        <button 
          className="btn btn-primary"
          onClick={() => {
            resetForm();
            setIsAddModalOpen(true);
          }}
        >
          + Upload New Banner
        </button>
      </div>

      {loading ? (
        <div className="loading-spinner">Loading banners...</div>
      ) : (
        <div className="banners-gallery">
          {banners.map(banner => (
            <div key={banner.id} className="banner-item">
              <div className="banner-image">
                {banner.image && (
                  <img src={getImageUrl(banner.image)} alt={banner.title} />
                )}
              </div>
              <div className="banner-info">
                <h3>{banner.title}</h3>
                {banner.description && <p>{banner.description}</p>}
              </div>
              <div className="banner-actions">
                <button 
                  className="btn btn-small btn-secondary"
                  onClick={() => handleEditBanner(banner)}
                >
                  Edit
                </button>
                <button 
                  className="btn btn-small btn-danger"
                  onClick={() => handleDeleteBanner(banner)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Banner Modal */}
      <Modal
        isOpen={isAddModalOpen}
        title="Upload New Banner"
        onClose={() => setIsAddModalOpen(false)}
        footer={
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleAddBanner}>
              Upload Banner
            </button>
          </div>
        }
      >
        <BannerForm 
          formData={formData}
          onInputChange={handleInputChange}
          onImageSelect={handleImageSelect}
          imagePreview={imagePreview}
        />
      </Modal>

      {/* Edit Banner Modal */}
      <Modal
        isOpen={isEditModalOpen}
        title="Edit Banner"
        onClose={() => setIsEditModalOpen(false)}
        footer={
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleUpdateBanner}>
              Update Banner
            </button>
          </div>
        }
      >
        <BannerForm 
          formData={formData}
          onInputChange={handleInputChange}
          onImageSelect={handleImageSelect}
          imagePreview={imagePreview}
        />
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="Delete Banner"
        message={`Are you sure you want to delete "${selectedBanner?.title}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        confirmText="Delete"
        isDangerous={true}
      />
    </div>
  );
};

const BannerForm = ({ formData, onInputChange, onImageSelect, imagePreview }) => {
  return (
    <div className="banner-form">
      <div className="form-group">
        <label htmlFor="title">Banner Title *</label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={onInputChange}
          placeholder="Enter banner title"
        />
      </div>

      <div className="form-group">
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={onInputChange}
          placeholder="Enter banner description"
          rows="2"
        />
      </div>

      <div className="form-group">
        <label htmlFor="ctaText">CTA Button Text</label>
        <input
          type="text"
          id="ctaText"
          name="ctaText"
          value={formData.ctaText}
          onChange={onInputChange}
          placeholder="e.g., Learn More"
        />
      </div>

      <div className="form-group">
        <label htmlFor="ctaLink">CTA Button Link</label>
        <input
          type="text"
          id="ctaLink"
          name="ctaLink"
          value={formData.ctaLink}
          onChange={onInputChange}
          placeholder="e.g., /courses"
        />
      </div>

      <div className="form-group">
        <label htmlFor="image">Banner Image *</label>
        <input
          type="file"
          id="image"
          accept="image/*"
          onChange={onImageSelect}
        />
        <p className="form-hint">Recommended size: 1200x400px</p>
        {imagePreview && (
          <div className="image-preview">
            <img src={imagePreview} alt="Preview" />
          </div>
        )}
      </div>
    </div>
  );
};

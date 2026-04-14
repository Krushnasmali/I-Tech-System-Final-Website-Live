import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { galleryService, getImageUrl } from '../services/backendApi';
import '../styles/gallery.css';

export const Gallery = () => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [formData, setFormData] = useState({
    caption: '',
    description: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchGallery();
  }, []);

  const fetchGallery = async () => {
    try {
      setLoading(true);
      console.log("📸 Fetching gallery images...");
      const data = await galleryService.getAll();
      console.log("📸 Gallery images fetched:", data);
      setImages(data || []);
    } catch (error) {
      console.error("❌ Error fetching gallery:", error);
      showToast('Error fetching gallery', 'error');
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

  const handleAddClick = () => {
    setFormData({ caption: '', description: '' });
    setImageFile(null);
    setImagePreview('');
    setSelectedImage(null);
    setIsAddModalOpen(true);
  };

  const handleEditClick = (image) => {
    setSelectedImage(image);
    setFormData({
      caption: image.caption || image.title || '',
      description: image.description || ''
    });
    setImagePreview(image.image || image.image_path ? getImageUrl(image.image || image.image_path) : '');
    setImageFile(null);
    setIsEditModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.caption.trim()) {
      showToast('Image caption is required', 'error');
      return;
    }

    try {
      console.log("💾 Saving gallery image...");
      if (selectedImage) {
        await galleryService.update(selectedImage.id, formData, imageFile);
        showToast('Image updated successfully', 'success');
      } else {
        await galleryService.add(formData, imageFile);
        showToast('Image added successfully', 'success');
      }
      setIsAddModalOpen(false);
      setIsEditModalOpen(false);
      await fetchGallery();
    } catch (error) {
      console.error("❌ Error saving image:", error);
      showToast(error.message || 'Error saving image', 'error');
    }
  };

  const handleDeleteClick = (image) => {
    setSelectedImage(image);
    setIsDeleteConfirmOpen(true);
  };

  const handleDelete = async () => {
    try {
      console.log("🗑️ Deleting gallery image:", selectedImage.id);
      await galleryService.delete(selectedImage.id);
      showToast('Image deleted successfully', 'success');
      setIsDeleteConfirmOpen(false);
      await fetchGallery();
    } catch (error) {
      console.error("❌ Error deleting image:", error);
      showToast(error.message || 'Error deleting image', 'error');
    }
  };

  return (
    <div className="gallery-page">
      <div className="page-header">
        <h1>Gallery Management</h1>
        <button className="btn btn-primary" onClick={handleAddClick}>
          + Add Image
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading gallery...</div>
      ) : images.length === 0 ? (
        <div className="empty-state">
          <p>No images in gallery yet</p>
        </div>
      ) : (
        <div className="gallery-grid">
          {images.map(image => (
            <div key={image.id} className="gallery-item">
              <div className="image-container">
                {image.image || image.image_path ? (
                  <img src={getImageUrl(image.image || image.image_path)} alt={image.caption || 'Gallery image'} />
                ) : (
                  <div className="image-placeholder">
                    <span>📸</span>
                  </div>
                )}
              </div>
              <h3>{image.caption || image.title || 'Untitled'}</h3>
              {image.description && (
                <p className="image-description">{image.description}</p>
              )}
              <div className="item-actions">
                <button
                  className="btn btn-secondary"
                  onClick={() => handleEditClick(image)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteClick(image)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isAddModalOpen || isEditModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setIsEditModalOpen(false);
        }}
        title={selectedImage ? 'Edit Image' : 'Add Image'}
      >
        <div className="form-group">
          <label>Image Caption *</label>
          <input
            type="text"
            name="caption"
            value={formData.caption}
            onChange={handleInputChange}
            placeholder="Enter image caption"
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Enter image description"
            rows={3}
          />
        </div>

        <div className="form-group">
          <label>Image File</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
          />
          {imagePreview && (
            <div className="image-preview">
              <img src={imagePreview} alt="Image preview" />
            </div>
          )}
        </div>

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={handleSave}>
            {selectedImage ? 'Update' : 'Add'} Image
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setIsAddModalOpen(false);
              setIsEditModalOpen(false);
            }}
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        title="Delete Image"
        message={`Are you sure you want to delete "${selectedImage?.caption || 'this image'}"?`}
      />
    </div>
  );
};

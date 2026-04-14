import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { lifeAtItechService, getImageUrl } from '../services/backendApi';
import '../styles/life-at-itech.css';

export const LifeAtItech = () => {
  const [moments, setMoments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedMoment, setSelectedMoment] = useState(null);
  const [formData, setFormData] = useState({
    caption: '',
    description: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchMoments();
  }, []);

  const fetchMoments = async () => {
    try {
      setLoading(true);
      console.log("🎓 Fetching Life at I-Tech moments...");
      const data = await lifeAtItechService.getAll();
      console.log("🎓 Moments fetched:", data);
      setMoments(data || []);
    } catch (error) {
      console.error("❌ Error fetching moments:", error);
      showToast('Error fetching moments', 'error');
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
    setSelectedMoment(null);
    setIsAddModalOpen(true);
  };

  const handleEditClick = (moment) => {
    setSelectedMoment(moment);
    setFormData({
      caption: moment.caption || moment.title || '',
      description: moment.description || ''
    });
    setImagePreview(moment.image || moment.image_path ? getImageUrl(moment.image || moment.image_path) : '');
    setImageFile(null);
    setIsEditModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.caption.trim()) {
      showToast('Caption is required', 'error');
      return;
    }

    try {
      console.log("💾 Saving moment...");
      if (selectedMoment) {
        await lifeAtItechService.update(selectedMoment.id, formData, imageFile);
        showToast('Moment updated successfully', 'success');
      } else {
        await lifeAtItechService.add(formData, imageFile);
        showToast('Moment added successfully', 'success');
      }
      setIsAddModalOpen(false);
      setIsEditModalOpen(false);
      await fetchMoments();
    } catch (error) {
      console.error("❌ Error saving moment:", error);
      showToast(error.message || 'Error saving moment', 'error');
    }
  };

  const handleDeleteClick = (moment) => {
    setSelectedMoment(moment);
    setIsDeleteConfirmOpen(true);
  };

  const handleDelete = async () => {
    try {
      console.log("🗑️ Deleting moment:", selectedMoment.id);
      await lifeAtItechService.delete(selectedMoment.id);
      showToast('Moment deleted successfully', 'success');
      setIsDeleteConfirmOpen(false);
      await fetchMoments();
    } catch (error) {
      console.error("❌ Error deleting moment:", error);
      showToast(error.message || 'Error deleting moment', 'error');
    }
  };

  return (
    <div className="life-at-itech-page">
      <div className="page-header">
        <h1>Life at I-Tech System</h1>
        <button className="btn btn-primary" onClick={handleAddClick}>
          + Add Moment
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading moments...</div>
      ) : moments.length === 0 ? (
        <div className="empty-state">
          <p>No moments added yet</p>
        </div>
      ) : (
        <div className="moments-grid">
          {moments.map(moment => (
            <div key={moment.id} className="moment-card">
              <div className="image-container">
                {moment.image || moment.image_path ? (
                  <img src={getImageUrl(moment.image || moment.image_path)} alt={moment.caption || 'Moment'} />
                ) : (
                  <div className="image-placeholder">
                    <span>🎓</span>
                  </div>
                )}
              </div>
              <h3>{moment.caption || moment.title || 'Untitled'}</h3>
              {moment.description && (
                <p className="moment-description">{moment.description}</p>
              )}
              <div className="card-actions">
                <button
                  className="btn btn-secondary"
                  onClick={() => handleEditClick(moment)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteClick(moment)}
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
        title={selectedMoment ? 'Edit Moment' : 'Add Moment'}
      >
        <div className="form-group">
          <label>Moment Caption *</label>
          <input
            type="text"
            name="caption"
            value={formData.caption}
            onChange={handleInputChange}
            placeholder="Enter moment caption"
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Enter moment description"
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
            {selectedMoment ? 'Update' : 'Add'} Moment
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
        title="Delete Moment"
        message={`Are you sure you want to delete "${selectedMoment?.caption || 'this moment'}"?`}
      />
    </div>
  );
};

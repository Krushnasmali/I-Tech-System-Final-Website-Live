import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { companyService, getImageUrl } from '../services/backendApi';
import '../styles/companies.css';

export const Companies = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    website: '',
    email: ''
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      console.log("🏢 Fetching companies...");
      const data = await companyService.getAll();
      console.log("🏢 Companies fetched:", data);
      setCompanies(data || []);
    } catch (error) {
      console.error("❌ Error fetching companies:", error);
      showToast('Error fetching companies', 'error');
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

  const handleLogoSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddClick = () => {
    setFormData({ name: '', description: '', website: '', email: '' });
    setLogoFile(null);
    setLogoPreview('');
    setSelectedCompany(null);
    setIsAddModalOpen(true);
  };

  const handleEditClick = (company) => {
    setSelectedCompany(company);
    setFormData({
      name: company.name || '',
      description: company.description || '',
      website: company.website || '',
      email: company.email || ''
    });
    setLogoPreview(company.logo || company.image ? getImageUrl(company.logo || company.image) : '');
    setLogoFile(null);
    setIsEditModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      showToast('Company name is required', 'error');
      return;
    }

    try {
      console.log("💾 Saving company...");
      if (selectedCompany) {
        await companyService.update(selectedCompany.id, formData, logoFile);
        showToast('Company updated successfully', 'success');
      } else {
        await companyService.add(formData, logoFile);
        showToast('Company added successfully', 'success');
      }
      setIsAddModalOpen(false);
      setIsEditModalOpen(false);
      await fetchCompanies();
    } catch (error) {
      console.error("❌ Error saving company:", error);
      showToast(error.message || 'Error saving company', 'error');
    }
  };

  const handleDeleteClick = (company) => {
    setSelectedCompany(company);
    setIsDeleteConfirmOpen(true);
  };

  const handleDelete = async () => {
    try {
      console.log("🗑️ Deleting company:", selectedCompany.id);
      await companyService.delete(selectedCompany.id);
      showToast('Company deleted successfully', 'success');
      setIsDeleteConfirmOpen(false);
      await fetchCompanies();
    } catch (error) {
      console.error("❌ Error deleting company:", error);
      showToast(error.message || 'Error deleting company', 'error');
    }
  };

  return (
    <div className="companies-page">
      <div className="page-header">
        <h1>Top Hiring Partners</h1>
        <button className="btn btn-primary" onClick={handleAddClick}>
          + Add Company
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading companies...</div>
      ) : companies.length === 0 ? (
        <div className="empty-state">
          <p>No companies added yet</p>
        </div>
      ) : (
        <div className="companies-grid">
          {companies.map(company => (
            <div key={company.id} className="company-card">
              <div className="company-logo">
                {company.logo || company.image ? (
                  <img src={getImageUrl(company.logo || company.image)} alt={company.name} />
                ) : (
                  <div className="logo-placeholder">
                    <span>🏢</span>
                  </div>
                )}
              </div>
              <h3>{company.name}</h3>
              <p className="company-description">{company.description}</p>
              {company.website && (
                <p className="company-website">
                  <strong>Website:</strong> {company.website}
                </p>
              )}
              {company.email && (
                <p className="company-email">
                  <strong>Email:</strong> {company.email}
                </p>
              )}
              <div className="card-actions">
                <button
                  className="btn btn-secondary"
                  onClick={() => handleEditClick(company)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteClick(company)}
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
        title={selectedCompany ? 'Edit Company' : 'Add Company'}
      >
        <div className="form-group">
          <label>Company Name *</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            placeholder="Enter company name"
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Enter company description"
            rows={3}
          />
        </div>

        <div className="form-group">
          <label>Website</label>
          <input
            type="url"
            name="website"
            value={formData.website}
            onChange={handleInputChange}
            placeholder="https://example.com"
          />
        </div>

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            placeholder="contact@company.com"
          />
        </div>

        <div className="form-group">
          <label>Company Logo</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleLogoSelect}
          />
          {logoPreview && (
            <div className="image-preview">
              <img src={logoPreview} alt="Logo preview" />
            </div>
          )}
        </div>

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={handleSave}>
            {selectedCompany ? 'Update' : 'Add'} Company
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
        title="Delete Company"
        message={`Are you sure you want to delete "${selectedCompany?.name}"?`}
      />
    </div>
  );
};

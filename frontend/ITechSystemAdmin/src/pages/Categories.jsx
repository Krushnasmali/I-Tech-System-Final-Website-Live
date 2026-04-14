import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { categoryService } from '../services/backendApi';
import '../styles/categories.css';

export const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await categoryService.getAll();
      setCategories(data);
    } catch (error) {
      showToast('Error fetching categories', 'error');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCategoryName('');
    setCategoryDescription('');
  };

  const handleAddCategory = async () => {
    if (!categoryName.trim()) {
      showToast('Category name is required', 'error');
      return;
    }

    try {
      await categoryService.add({
        name: categoryName,
        description: categoryDescription
      });
      showToast('Category added successfully', 'success');
      setIsAddModalOpen(false);
      resetForm();
      await fetchCategories();
    } catch (error) {
      showToast('Error adding category: ' + error.message, 'error');
    }
  };

  const handleEditCategory = (category) => {
    setSelectedCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description || '');
    setIsEditModalOpen(true);
  };

  const handleUpdateCategory = async () => {
    if (!categoryName.trim()) {
      showToast('Category name is required', 'error');
      return;
    }

    try {
      await categoryService.update(selectedCategory.id, {
        name: categoryName,
        description: categoryDescription
      });
      showToast('Category updated successfully', 'success');
      setIsEditModalOpen(false);
      resetForm();
      await fetchCategories();
    } catch (error) {
      showToast('Error updating category: ' + error.message, 'error');
    }
  };

  const handleDeleteCategory = (category) => {
    setSelectedCategory(category);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await categoryService.delete(selectedCategory.id);
      showToast('Category deleted successfully', 'success');
      setIsDeleteConfirmOpen(false);
      await fetchCategories();
    } catch (error) {
      showToast('Error deleting category: ' + error.message, 'error');
    }
  };

  return (
    <div className="categories-page">
      <div className="categories-header">
        <h1>Category Management</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            resetForm();
            setIsAddModalOpen(true);
          }}
        >
          + Add New Category
        </button>
      </div>

      {loading ? (
        <div className="loading-spinner">Loading categories...</div>
      ) : (
        <div className="categories-table-container">
          {categories.length === 0 ? (
            <div className="empty-state">
              <p>No categories found. Create your first category!</p>
            </div>
          ) : (
            <table className="categories-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(category => (
                  <tr key={category.id}>
                    <td>{category.id}</td>
                    <td className="category-name">{category.name}</td>
                    <td className="category-description">
                      {category.description || '-'}
                    </td>
                    <td className="actions-cell">
                      <button
                        className="btn btn-small btn-secondary"
                        onClick={() => handleEditCategory(category)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-small btn-danger"
                        onClick={() => handleDeleteCategory(category)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Add Modal */}
      <Modal
        isOpen={isAddModalOpen}
        title="Add New Category"
        onClose={() => setIsAddModalOpen(false)}
        footer={
          <div className="modal-actions">
            <button
              className="btn btn-secondary"
              onClick={() => setIsAddModalOpen(false)}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleAddCategory}
            >
              Add Category
            </button>
          </div>
        }
      >
        <div className="form-group">
          <label htmlFor="categoryName">Category Name *</label>
          <input
            id="categoryName"
            type="text"
            placeholder="Enter category name"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label htmlFor="categoryDescription">Description</label>
          <textarea
            id="categoryDescription"
            placeholder="Enter category description (optional)"
            value={categoryDescription}
            onChange={(e) => setCategoryDescription(e.target.value)}
            className="form-textarea"
            rows="4"
          />
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        title="Edit Category"
        onClose={() => setIsEditModalOpen(false)}
        footer={
          <div className="modal-actions">
            <button
              className="btn btn-secondary"
              onClick={() => setIsEditModalOpen(false)}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleUpdateCategory}
            >
              Update Category
            </button>
          </div>
        }
      >
        <div className="form-group">
          <label htmlFor="editCategoryName">Category Name *</label>
          <input
            id="editCategoryName"
            type="text"
            placeholder="Enter category name"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
            className="form-input"
          />
        </div>
        <div className="form-group">
          <label htmlFor="editCategoryDescription">Description</label>
          <textarea
            id="editCategoryDescription"
            placeholder="Enter category description (optional)"
            value={categoryDescription}
            onChange={(e) => setCategoryDescription(e.target.value)}
            className="form-textarea"
            rows="4"
          />
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="Delete Category"
        message={`Are you sure you want to delete "${selectedCategory?.name}"? This action cannot be undone.`}
        onConfirm={confirmDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous={true}
      />
    </div>
  );
};

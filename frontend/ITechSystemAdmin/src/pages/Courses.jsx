import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { courseService, categoryService, getImageUrl } from '../services/backendApi';
import '../styles/courses.css';

const getDescriptionPreview = (value, maxLength = 140) => {
  const cleaned = String(value || '')
    .replace(/\s+/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();

  if (!cleaned) {
    return 'No description available.';
  }

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, maxLength).trimEnd()}...`;
};

export const Courses = () => {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    category_id: '',
    duration: '1 months',
    fees: '',
    description: '',
    overview_title: '',
    overview_description: '',
    syllabus: '',
    faqs: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [mainImage, setMainImage] = useState(null);
  const [detailImageFile, setDetailImageFile] = useState(null);
  const [detailImagePreview, setDetailImagePreview] = useState('');
  const [detailImage, setDetailImage] = useState(null);
  const [logoFiles, setLogoFiles] = useState([]);
  const [logoPreviews, setLogoPreviews] = useState([]);
  const [existingLogos, setExistingLogos] = useState([]);
  const { showToast } = useToast();

  useEffect(() => {
    fetchCategories();
    fetchCourses();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await categoryService.getAll();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const data = await courseService.getAll();
      setCourses(data);
    } catch (error) {
      showToast('Error fetching courses', 'error');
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

  const handleDetailImageSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setDetailImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setDetailImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLogoSelect = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      console.log('New Logo Files selected:', files);
      setLogoFiles(prev => [...prev, ...files]);
      
      // Create previews for new files only (not mixed with existing logos)
      files.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          console.log('Logo preview created for:', file.name);
          setLogoPreviews(prev => [...prev, reader.result]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeLogo = (index) => {
    console.log('Removing new logo at index:', index);
    setLogoFiles(prev => prev.filter((_, i) => i !== index));
    setLogoPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const deleteLogo = async (logoId) => {
    try {
      console.log('Deleting logo ID:', logoId);
      await courseService.deleteLogo(logoId);
      showToast('Logo deleted successfully', 'success');
      setExistingLogos(prev => prev.filter(logo => logo.id !== logoId));
    } catch (error) {
      console.error('Error deleting logo:', error);
      showToast('Error deleting logo: ' + error.message, 'error');
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      category_id: '',
      duration: '1 months',
      fees: '',
      description: '',
      overview_title: '',
      overview_description: '',
      syllabus: '',
      faqs: ''
    });
    setImageFile(null);
    setImagePreview('');
    setMainImage(null);
    setDetailImageFile(null);
    setDetailImagePreview('');
    setDetailImage(null);
    setLogoFiles([]);
    setLogoPreviews([]);
    setExistingLogos([]);
  };

  const handleAddCourse = async () => {
    if (!formData.title || !formData.fees || !formData.category_id) {
      showToast('Please fill in all required fields including category', 'error');
      return;
    }

    try {
      await courseService.add(formData, imageFile, detailImageFile, logoFiles);
      showToast('Course added successfully', 'success');
      setIsAddModalOpen(false);
      resetForm();
      await fetchCourses();
    } catch (error) {
      showToast('Error adding course: ' + error.message, 'error');
    }
  };

  const handleEditCourse = async (course) => {
    try {
      const fullCourse = await courseService.getById(course.id);
      console.log('FULL COURSE:', fullCourse);

      setSelectedCourse(fullCourse);

      setFormData({
        title: fullCourse.title || fullCourse.name,
        category_id: fullCourse.category_id || '',
        duration: fullCourse.duration,
        fees: fullCourse.fees || fullCourse.price,
        description: fullCourse.description,
        overview_title: fullCourse.overview_title || '',
        overview_description: fullCourse.overview_description || '',
        syllabus: fullCourse.syllabus || '',
        faqs: fullCourse.faqs || ''
      });

      setImageFile(null);
      setImagePreview(fullCourse.image_url || (fullCourse.image ? getImageUrl(fullCourse.image) : ''));
      setMainImage(fullCourse.image || null);

      setDetailImageFile(null);
      setDetailImagePreview(fullCourse.detail_image_url || (fullCourse.detail_image ? getImageUrl(fullCourse.detail_image) : ''));
      setDetailImage(fullCourse.detail_image || null);

      setExistingLogos(fullCourse.logos || []);

      setLogoFiles([]);
      setLogoPreviews([]);

      setIsEditModalOpen(true);
    } catch (error) {
      console.error('Error fetching course:', error);
      showToast('Error loading course details', 'error');
    }
  };

  const handleUpdateCourse = async () => {
    if (!formData.title || !formData.fees || !formData.category_id) {
      showToast('Please fill in all required fields including category', 'error');
      return;
    }

    try {
      await courseService.update(selectedCourse.id, formData, imageFile, detailImageFile, logoFiles, mainImage, detailImage);
      showToast('Course updated successfully', 'success');
      setIsEditModalOpen(false);
      resetForm();
      await fetchCourses();
    } catch (error) {
      showToast('Error updating course: ' + error.message, 'error');
    }
  };

  const handleDeleteCourse = (course) => {
    setSelectedCourse(course);
    setIsDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    try {
      await courseService.delete(selectedCourse.id);
      showToast('Course deleted successfully', 'success');
      setIsDeleteConfirmOpen(false);
      await fetchCourses();
    } catch (error) {
      showToast('Error deleting course: ' + error.message, 'error');
    }
  };

  return (
    <div className="courses-page">
      <div className="courses-header">
        <h1>Course Management</h1>
        <button 
          className="btn btn-primary"
          onClick={() => {
            resetForm();
            setIsAddModalOpen(true);
          }}
        >
          + Add New Course
        </button>
      </div>

      {loading ? (
        <div className="loading-spinner">Loading courses...</div>
      ) : (
        <div className="courses-grid">
          {courses.map(course => (
            <div key={course.id} className="course-card">
              <div className="course-image">
                {course.image && <img src={getImageUrl(course.image)} alt={course.title || course.name} />}
              </div>
              <div className="course-content">
                <h3>{course.title || course.name}</h3>
                <p className="course-category">Category: {course.category_name || course.category || course.categoryName || 'Uncategorized'}</p>
                <p className="course-duration">⏱️ {course.duration}</p>
                <p className="course-fees">💰 ₹{course.fees || course.price}</p>
                <p className="course-description" title={course.description || ''}>
                  {getDescriptionPreview(course.description)}
                </p>
                <div className="course-actions">
                  <button 
                    className="btn btn-small btn-secondary"
                    onClick={() => handleEditCourse(course)}
                  >
                    Edit
                  </button>
                  <button 
                    className="btn btn-small btn-danger"
                    onClick={() => handleDeleteCourse(course)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Course Modal */}
      <Modal
        isOpen={isAddModalOpen}
        title="Add New Course"
        onClose={() => setIsAddModalOpen(false)}
        footer={
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleAddCourse}>
              Add Course
            </button>
          </div>
        }
      >
        <CourseForm 
          formData={formData}
          categories={categories}
          onInputChange={handleInputChange}
          onImageSelect={handleImageSelect}
          onDetailImageSelect={handleDetailImageSelect}
          onLogoSelect={handleLogoSelect}
          onRemoveLogo={removeLogo}
          onDeleteLogo={deleteLogo}
          imagePreview={imagePreview}
          mainImage={mainImage}
          detailImagePreview={detailImagePreview}
          detailImage={detailImage}
          logoPreviews={logoPreviews}
          existingLogos={existingLogos}
          mode="add"
        />
      </Modal>

      {/* Edit Course Modal */}
      <Modal
        isOpen={isEditModalOpen}
        title="Edit Course"
        onClose={() => setIsEditModalOpen(false)}
        contentClassName="course-edit-modal"
        footer={
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleUpdateCourse}>
              Update Course
            </button>
          </div>
        }
      >
        <CourseForm 
          formData={formData}
          categories={categories}
          onInputChange={handleInputChange}
          onImageSelect={handleImageSelect}
          onDetailImageSelect={handleDetailImageSelect}
          onLogoSelect={handleLogoSelect}
          onRemoveLogo={removeLogo}
          onDeleteLogo={deleteLogo}
          imagePreview={imagePreview}
          mainImage={mainImage}
          detailImagePreview={detailImagePreview}
          detailImage={detailImage}
          logoPreviews={logoPreviews}
          existingLogos={existingLogos}
          mode="edit"
        />
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="Delete Course"
        message={`Are you sure you want to delete "${selectedCourse?.title}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        confirmText="Delete"
        isDangerous={true}
      />
    </div>
  );
};

const CourseForm = ({ formData, categories, onInputChange, onImageSelect, onDetailImageSelect, onLogoSelect, onRemoveLogo, onDeleteLogo, imagePreview, mainImage, detailImagePreview, detailImage, logoPreviews, existingLogos, mode = 'add' }) => {
  // Debug: Log state separation
  React.useEffect(() => {
    console.log('CourseForm State Debug:', {
      mode,
      existingLogosCount: existingLogos?.length || 0,
      newLogoFilesCount: logoPreviews?.length || 0,
      mainImagePreview: !!imagePreview,
      detailImagePreview: !!detailImagePreview,
      existingLogos: existingLogos,
      logoPreviews: logoPreviews
    });
  }, [existingLogos, logoPreviews, mode, imagePreview, detailImagePreview]);
  return (
    <div className="course-form">
      <div className="form-group">
        <label htmlFor="title">Course Title *</label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={onInputChange}
          placeholder="Enter course title"
        />
      </div>

      <div className="form-group">
        <label htmlFor="category_id">Category *</label>
        <select
          id="category_id"
          name="category_id"
          value={formData.category_id}
          onChange={onInputChange}
          required
        >
          <option value="">-- Select a Category --</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>
              {category.name || category.category_name || category.categoryName}
            </option>
          ))}
        </select>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="duration">Duration *</label>
          <select
            id="duration"
            name="duration"
            value={formData.duration}
            onChange={onInputChange}
          >
            <option>1 months</option>
            <option>2 months</option>
            <option>3 months</option>
            <option>4 months</option>
            <option>5 months</option>
            <option>6 months</option>
            <option>1 year</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="fees">Fees (₹) *</label>
          <input
            type="number"
            id="fees"
            name="fees"
            value={formData.fees}
            onChange={onInputChange}
            placeholder="Enter course fees"
          />
        </div>
      </div>

      {mode !== 'add' && (
        <div className="form-group">
          <label htmlFor="syllabus">Syllabus</label>
          <textarea
            id="syllabus"
            name="syllabus"
            value={formData.syllabus}
            onChange={onInputChange}
            placeholder="Enter course syllabus (comma separated or multi-line)"
            rows="3"
          />
        </div>
      )}

      <div className="form-group">
        <label htmlFor="description">Description</label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={onInputChange}
          placeholder="Enter course description"
          rows="3"
        />
      </div>

      <div className="form-group">
        <label htmlFor="overview_title">Course Details Section Title</label>
        <input
          type="text"
          id="overview_title"
          name="overview_title"
          value={formData.overview_title}
          onChange={onInputChange}
          placeholder="Example: What is Salesforce Training?"
        />
      </div>

      <div className="form-group">
        <label htmlFor="overview_description">Course Details Section Description</label>
        <textarea
          id="overview_description"
          name="overview_description"
          value={formData.overview_description}
          onChange={onInputChange}
          placeholder={"- Salesforce is the world's #1 CRM platform\n- Learn step by step with practical projects\n- Freshers and experienced candidates can join"}
          rows="5"
        />
      </div>

      <div className="form-group">
        <label htmlFor="faqs">FAQs (Question|Answer per line)</label>
        <textarea
          id="faqs"
          name="faqs"
          value={formData.faqs}
          onChange={onInputChange}
          placeholder={"What is the course duration?|3 months\nIs placement support provided?|Yes, guidance and interview prep are included"}
          rows="4"
        />
      </div>

      <div className="form-group">
        <label htmlFor="image">Course Card Image</label>
        <input
          type="file"
          id="image"
          accept="image/*"
          onChange={onImageSelect}
        />
        {imagePreview && (
          <div className="image-preview" style={{ position: 'relative', display: 'inline-block' }}>
            <img src={imagePreview} alt="Preview" />
            <button
              type="button"
              onClick={() => {
                setImagePreview('');
                setImageFile(null);
                setMainImage(null);
              }}
              style={{
                position: 'absolute',
                top: '5px',
                right: '5px',
                backgroundColor: '#ff4444',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                padding: '0',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="detail_image">Course Detail Image (Vertical)</label>
        <input
          type="file"
          id="detail_image"
          name="detail_image"
          accept="image/*"
          onChange={onDetailImageSelect}
        />
        <small style={{ display: 'block', marginTop: '5px', color: '#666' }}>
          Upload a vertical image for course detail page (aspect ratio 9:16)
        </small>
        {detailImagePreview && (
          <div className="image-preview" style={{ position: 'relative', display: 'inline-block' }}>
            <img src={detailImagePreview} alt="Detail Image Preview" />
            <button
              type="button"
              onClick={() => {
                setDetailImagePreview('');
                setDetailImageFile(null);
                setDetailImage(null);
              }}
              style={{
                position: 'absolute',
                top: '5px',
                right: '5px',
                backgroundColor: '#ff4444',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                padding: '0',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="logos">Technology Logos (Multiple Upload)</label>
        <input
          type="file"
          id="logos"
          name="logos"
          accept="image/*"
          multiple
          onChange={onLogoSelect}
        />
        <small style={{ display: 'block', marginTop: '5px', color: '#666' }}>
          Select one or more logo images (JPG, PNG, etc.). You can upload multiple logos at once.
        </small>
        
        {/* Existing Logos from Backend */}
        {existingLogos && existingLogos.length > 0 && (
          <div style={{ marginTop: '15px' }}>
            <h4>Existing Logos (from Backend):</h4>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
              gap: '10px',
              marginTop: '10px'
            }}>
              {existingLogos.map((logo) => {
                const logoUrl = typeof logo === 'string' ? logo : (logo.image_url || logo.url || logo.path);
                const logoId = logo.id;
                console.log('Rendering existing logo:', { logoUrl, logoId, logo });
                return (
                  <div key={logoId} style={{ 
                    position: 'relative',
                    border: '2px solid #4a78f2',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: '#f5f5f5'
                  }}>
                    <img 
                      src={logoUrl}
                      alt="Existing Logo"
                      style={{
                        width: '100%',
                        height: '100px',
                        objectFit: 'contain',
                        padding: '5px'
                      }}
                      onError={(e) => {
                        console.error('Error loading logo image:', logoUrl);
                        e.target.style.display = 'none';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (logoId) {
                          onDeleteLogo(logoId);
                        } else {
                          console.error('Logo ID is missing:', logo);
                        }
                      }}
                      style={{
                        position: 'absolute',
                        top: '2px',
                        right: '2px',
                        backgroundColor: '#ff4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        padding: '0',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: 'bold'
                      }}
                      title="Delete this logo"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        
        {/* New Logos - Only from new uploads */}
        {logoPreviews && logoPreviews.length > 0 && (
          <div style={{ marginTop: '15px' }}>
            <h4>New Logo Previews (To be Uploaded):</h4>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
              gap: '10px',
              marginTop: '10px'
            }}>
              {logoPreviews.map((preview, idx) => {
                console.log('Rendering new logo preview:', { idx, preview });
                return (
                  <div key={`new-logo-${idx}`} style={{ 
                    position: 'relative',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: '#f5f5f5'
                  }}>
                    <img 
                      src={preview} 
                      alt={`New Logo ${idx + 1}`}
                      style={{
                        width: '100%',
                        height: '100px',
                        objectFit: 'contain',
                        padding: '5px'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveLogo(idx)}
                      style={{
                        position: 'absolute',
                        top: '2px',
                        right: '2px',
                        backgroundColor: '#ff4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '50%',
                        width: '24px',
                        height: '24px',
                        padding: '0',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: 'bold'
                      }}
                      title="Remove this new logo"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

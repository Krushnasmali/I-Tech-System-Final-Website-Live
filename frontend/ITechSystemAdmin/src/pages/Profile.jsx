import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { profileService } from '../services/backendApi';
import { useAuth } from '../context/AuthContext';
import '../styles/profile.css';

const Profile = () => {
  const { admin } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const data = await profileService.get();
      if (data) {
        setFormData(prev => ({
          ...prev,
          username: data.username || data.fullName || '',
          email: data.email || admin?.email || ''
        }));
      }
    } catch {
      // Fallback to auth data
      setFormData(prev => ({
        ...prev,
        email: admin?.email || ''
      }));
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.newPassword && formData.newPassword !== formData.confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }

    if (formData.newPassword && !formData.currentPassword) {
      showToast('Current password is required to set a new password', 'error');
      return;
    }

    setLoading(true);
    try {
      const updateData = {
        email: formData.email
      };
      
      if (formData.newPassword) {
        updateData.password = formData.newPassword;
      }

      await profileService.update(updateData);
      showToast('Profile updated successfully!', 'success');
      
      // Clear password fields
      setFormData(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }));
    } catch (error) {
      showToast(error.message || 'Error updating profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page">
      <h1>Admin Profile</h1>
      
      <div className="profile-card">
        <form onSubmit={handleSubmit} className="profile-form">
          <div className="section-title">Account Information</div>
          
          <div className="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              name="email" 
              value={formData.email} 
              onChange={handleInputChange}
              placeholder="Enter email"
              required
            />
          </div>

          <div className="section-title">Change Password</div>
          <p className="section-desc">Leave new password blank if you don't want to change it.</p>

          <div className="form-group">
            <label>Current Password</label>
            <input 
              type="password" 
              name="currentPassword" 
              value={formData.currentPassword} 
              onChange={handleInputChange}
              placeholder="Current password"
              required={Boolean(formData.newPassword)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>New Password</label>
              <input 
                type="password" 
                name="newPassword" 
                value={formData.newPassword} 
                onChange={handleInputChange}
                placeholder="New password"
              />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input 
                type="password" 
                name="confirmPassword" 
                value={formData.confirmPassword} 
                onChange={handleInputChange}
                placeholder="Confirm new password"
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Updating...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;

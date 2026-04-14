import React, { useState, useEffect } from 'react';
import { Book, CheckCircle, IndianRupee, MapPin, Mail, Phone, LogOut, Edit3, Camera } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getImageUrl } from '../services/api';

const normalizeCourse = (course) => {
  if (!course || typeof course !== 'object') {
    return null;
  }

  const courseId = course.course_id || course.id;
  if (!courseId) {
    return null;
  }

  return {
    ...course,
    id: course.id || courseId,
    course_id: courseId,
    title: course.title || course.name || `Course #${courseId}`,
    duration: course.duration || 'N/A',
    fees: Number(course.fees || course.price || 0),
    description: course.description || '',
    enrollmentStatus: course.enrollment_status || course.enrollmentStatus || 'active',
  };
};

const parseCourseInterested = (value) => {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const formatCurrency = (value) => {
  const amount = Number(value || 0);
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

const Profile = () => {
  const navigate = useNavigate();
  const { student, isLoggedIn, loading, logout, refreshProfile, updateProfile } = useAuth();
  const [profileLoading, setProfileLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', city: '' });
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (loading) return; // Wait for hydration
    if (!isLoggedIn) {
      setProfileLoading(false);
      navigate('/login');
      return;
    }

    const init = async () => {
      setProfileLoading(true);
      try {
        await refreshProfile();
      } catch {
        // Silently handle
      } finally {
        setProfileLoading(false);
      }
    };
    init();
  }, [isLoggedIn, loading, navigate]);

  useEffect(() => {
    if (student) {
      setEditForm({
        name: student.name || '',
        phone: student.phone || '',
        city: student.city || '',
      });
    }
  }, [student]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUpdating(true);

    try {
      await updateProfile(editForm);
      setSuccessMsg('Profile updated successfully!');
      setIsEditing(false);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('profile_photo', file);

    try {
      await updateProfile(formData);
      setSuccessMsg('Photo updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to upload photo');
    }
  };

  if (loading || profileLoading) {
    return <div className="min-h-screen py-16 flex justify-center items-center">Loading...</div>;
  }

  if (!isLoggedIn || !student) {
    return null;
  }

  const studentData = student;
  const approvedEnrollmentStatuses = ['active', 'completed', 'enrolled'];
  const enrolledCoursesFromProfile = Array.isArray(studentData.enrolledCourses)
    ? studentData.enrolledCourses
        .map(normalizeCourse)
        .filter((course) => {
          if (!course) return false;
          const status = String(course.enrollmentStatus || course.enrollment_status || '').toLowerCase();
          return approvedEnrollmentStatuses.includes(status);
        })
    : [];

  const fallbackCourseIds = String(studentData.enrollmentStatus || '').toLowerCase() === 'enrolled'
    ? parseCourseInterested(studentData.courseInterested)
    : [];
  const fallbackCourses = fallbackCourseIds
    .map((id) => normalizeCourse({ id, course_id: id, title: `Course #${id}` }))
    .filter(Boolean);

  const enrolledCourses = enrolledCoursesFromProfile.length > 0 || Array.isArray(studentData.enrolledCourses)
    ? enrolledCoursesFromProfile
    : fallbackCourses;

  const paymentSummary = studentData.paymentSummary || {};
  const totalFees = Number(
    paymentSummary.total_fees ?? enrolledCourses.reduce((sum, course) => sum + Number(course.fees || 0), 0)
  );
  const totalPaid = Number(paymentSummary.total_paid ?? 0);
  const remainingAmount = Number(
    paymentSummary.remaining_amount ?? Math.max(totalFees - totalPaid, 0)
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'enrolled':
      case 'Enrolled':
      case 'active':
      case 'Active':
        return <span className="inline-block mt-2 bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full">Enrolled</span>;
      case 'completed':
      case 'Completed':
        return <span className="inline-block mt-2 bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full">Completed</span>;
      default:
        return <span className="inline-block mt-2 bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1 rounded-full">Not Enrolled</span>;
    }
  };

  const initials = (studentData.name || 'S').split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <div className="bg-base min-h-screen py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-extrabold text-text">Student Dashboard</h1>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 px-6 py-2 rounded-lg font-bold transition-colors"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>

        {successMsg && (
          <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-6 text-sm font-bold border border-green-200">
            {successMsg}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm font-medium border border-red-100">
            {error}
          </div>
        )}
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main User Info */}
          <div className="lg:col-span-1 space-y-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-nav/20 flex flex-col items-center">
              <div className="relative group">
                {studentData.profilePhoto ? (
                  <img
                    src={getImageUrl(studentData.profilePhoto)}
                    alt={studentData.name}
                    className="w-32 h-32 rounded-full object-cover mb-6 shadow-md shadow-nav/50"
                  />
                ) : (
                  <div className="w-32 h-32 bg-primary text-white rounded-full flex items-center justify-center text-4xl font-bold mb-6 shadow-md shadow-nav/50">
                    {initials}
                  </div>
                )}
                <label className="absolute bottom-6 right-0 bg-primary text-white w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-primary-hover transition-colors shadow-md">
                  <Camera size={16} />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <h2 className="text-2xl font-bold text-text">{studentData.name}</h2>
              <p className="text-text/80 font-medium mb-6">{studentData.email}</p>
              
              {!isEditing ? (
                <div className="w-full space-y-4">
                  <div className="flex items-center text-sm text-text/90 bg-base p-3 rounded-lg border border-nav/10">
                    <Phone size={18} className="text-primary mr-3" />
                    {studentData.phone || 'Not provided'}
                  </div>
                  <div className="flex items-center text-sm text-text/90 bg-base p-3 rounded-lg border border-nav/10">
                    <Mail size={18} className="text-primary mr-3" />
                    {studentData.email}
                  </div>
                  <div className="flex items-center text-sm text-text/90 bg-base p-3 rounded-lg border border-nav/10">
                    <MapPin size={18} className="text-primary mr-3 shrink-0" />
                    {studentData.city || 'Not provided'}
                  </div>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="w-full flex items-center justify-center gap-2 bg-base hover:bg-nav/20 text-text font-semibold py-2 rounded-lg border border-nav/20 transition-colors mt-4"
                  >
                    <Edit3 size={16} /> Edit Profile
                  </button>
                </div>
              ) : (
                <form onSubmit={handleEditSubmit} className="w-full space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-text/70 mb-1">Name</label>
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                      className="w-full border border-nav/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text/70 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                      className="w-full border border-nav/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-text/70 mb-1">City</label>
                    <input
                      type="text"
                      value={editForm.city}
                      onChange={(e) => setEditForm({...editForm, city: e.target.value})}
                      className="w-full border border-nav/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={updating}
                      className="flex-1 bg-primary hover:bg-primary-hover text-white font-bold py-2 rounded-lg text-sm disabled:opacity-60"
                    >
                      {updating ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="flex-1 bg-gray-100 hover:bg-gray-200 text-text font-bold py-2 rounded-lg text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
            
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-nav/20">
              <h3 className="text-xl font-bold text-text mb-4 flex items-center">
                <CheckCircle size={24} className="text-primary mr-2" /> Certifications
              </h3>
              <div className="border border-dashed border-nav/40 bg-base rounded-xl p-6 text-center">
                <Book size={48} className="text-nav mx-auto mb-3" />
                <p className="text-text/80 text-sm font-medium">Complete courses to earn certificates.</p>
              </div>
            </div>
          </div>
          
          {/* Dashboard Detailed Data */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Enrolled Courses */}
            {enrolledCourses.length > 0 ? (
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-nav/20">
                <h3 className="text-xl font-bold text-text mb-6 flex items-center">
                  <Book size={24} className="text-primary mr-2" /> Enrolled Courses
                </h3>
                
                <div className="space-y-6">
                  {enrolledCourses.map((course) => {
                    const status = course.enrollmentStatus || studentData.enrollmentStatus || 'enrolled';
                    const progress =
                      status === 'completed' || status === 'Completed'
                        ? '100%'
                        : status === 'enrolled' || status === 'Enrolled' || status === 'active'
                          ? '35%'
                          : '0%';

                    return (
                      <div key={course.course_id} className="border border-nav/20 rounded-2xl p-6 bg-base/50">
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h4 className="text-xl font-bold text-text">{course.title}</h4>
                            {getStatusBadge(status)}
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-text/80">Duration</p>
                            <p className="font-bold text-text">{course.duration}</p>
                          </div>
                        </div>

                        {course.description && (
                          <div className="mt-6 pt-6 border-t border-nav/20">
                            <p className="text-sm font-semibold text-text/80 mb-3">Course Description:</p>
                            <p className="text-text/90">{course.description}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-nav/20">
                <h3 className="text-xl font-bold text-text mb-6 flex items-center">
                  <Book size={24} className="text-primary mr-2" /> Enrolled Courses
                </h3>
                <div className="border border-dashed border-nav/40 bg-base rounded-xl p-6 text-center">
                  <Book size={48} className="text-nav mx-auto mb-3" />
                  <p className="text-text/80 text-sm font-medium">No course enrolled yet. Visit our courses page to enroll.</p>
                </div>
              </div>
            )}

            {/* Fees Section */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-nav/20">
              <h3 className="text-xl font-bold text-text mb-6 flex items-center">
                <IndianRupee size={24} className="text-primary mr-2" /> Fee Details
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-base p-6 rounded-2xl border border-nav/20 text-center">
                  <p className="text-text/80 font-medium mb-1">Total Fees</p>
                  <h4 className="text-2xl font-bold text-text font-mono">
                    {formatCurrency(totalFees)}
                  </h4>
                </div>
                <div className="bg-green-50 p-6 rounded-2xl border border-green-100 text-center">
                  <p className="text-green-700 font-medium mb-1">Amount Paid</p>
                  <h4 className="text-2xl font-bold text-green-800 font-mono">{formatCurrency(totalPaid)}</h4>
                </div>
                <div className="bg-orange-50 p-6 rounded-2xl border border-orange-100 text-center">
                  <p className="text-orange-700 font-medium mb-1">Remaining</p>
                  <h4 className="text-2xl font-bold text-orange-800 font-mono">
                    {formatCurrency(remainingAmount)}
                  </h4>
                </div>
              </div>
            </div>
            
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default Profile;

import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { loginStudent, registerStudent, getProfile, updateProfile as updateProfileApi } from '../services/api';

const AuthContext = createContext();

const normalizeEnrolledCourses = (value) => {
  if (!Array.isArray(value)) return [];

  const normalizeStatus = (status) => {
    const parsed = String(status || '').trim().toLowerCase();
    if (['pending', 'active', 'completed', 'dropped', 'enrolled'].includes(parsed)) {
      return parsed;
    }
    return 'pending';
  };

  return value
    .map((course) => {
      if (!course || typeof course !== 'object') return null;

      const courseId = course.course_id || course.id;
      if (!courseId) return null;

      return {
        ...course,
        id: course.id || courseId,
        course_id: courseId,
        title: course.title || course.name || 'Course',
        duration: course.duration || 'N/A',
        fees: course.fees ?? course.price ?? 0,
        description: course.description || '',
        enrollmentStatus: normalizeStatus(course.enrollment_status || course.enrollmentStatus),
      };
    })
    .filter(Boolean);
};

export const AuthProvider = ({ children }) => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem('student');
    if (stored) {
      try {
        setStudent(JSON.parse(stored));
      } catch {
        localStorage.removeItem('student');
      }
    }
    setLoading(false);
  }, []);

  // Persist student to localStorage whenever it changes
  useEffect(() => {
    if (student) {
      localStorage.setItem('student', JSON.stringify(student));
      // Keep legacy flag for backward compat
      localStorage.setItem('studentLogged', 'true');
    }
  }, [student]);

  // Listen for logout events from other tabs or API errors (e.g., 401 responses)
  useEffect(() => {
    const handleLogout = () => {
      setStudent(null);
      localStorage.removeItem('student');
      localStorage.removeItem('studentLogged');
      localStorage.removeItem('studentName');
      localStorage.removeItem('studentEmail');
      localStorage.removeItem('studentPhone');
      localStorage.removeItem('studentCourse');
      localStorage.removeItem('studentCity');
    };

    window.addEventListener('auth-logout', handleLogout);
    return () => window.removeEventListener('auth-logout', handleLogout);
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await loginStudent(email, password);

    // Backend may return { status: 1, data: {...} } or { success: true, user: {...} } or direct user object
    const userData = response.data || response.user || response;

    if (response.status === 0 || response.success === false) {
      throw new Error(response.message || 'Invalid email or password');
    }

    // Safely extract ID - try multiple variants
    const studentId = userData.id || userData.user_id || userData.student_id;
    if (!studentId) {
      throw new Error('Invalid response format: missing user ID');
    }

    const studentData = {
      id: studentId,
      name: userData.name || userData.fullName || userData.full_name || '',
      email: userData.email || email,
      phone: userData.phone || userData.contact || userData.mobile || '',
      city: userData.city || userData.location || '',
      address: userData.address || userData.street_address || '',
      state: userData.state || userData.province || '',
      postal_code: userData.postal_code || userData.zip_code || userData.pincode || '',
      gender: userData.gender || '',
      profilePhoto: userData.profile_photo || userData.profilePhoto || userData.profile_image || userData.profile_photo_url || '',
      courseInterested: userData.courseInterested || userData.course_interested || userData.course_id || '',
      enrollmentStatus: userData.enrollment_status || userData.enrollmentStatus || 'not-enrolled',
      enrolledCourses: normalizeEnrolledCourses(userData.enrolled_courses || userData.enrolledCourses),
      paymentSummary: userData.payment_summary || userData.paymentSummary || null,
      token: userData.token || response.token || '',
    };

    setStudent(studentData);
    localStorage.setItem("student", JSON.stringify(studentData));

    return studentData;
  }, []);

  const register = useCallback(async (formData) => {
    const response = await registerStudent(formData);

    if (response.status === 0 || response.success === false) {
      throw new Error(response.message || 'Registration failed');
    }

    const userData = response.data || response.user || response;
    const studentId = userData.id || userData.user_id || userData.student_id;

    if (!studentId) {
      throw new Error('Invalid response: missing user ID');
    }

    const studentData = {
      id: studentId,
      name: userData.name || userData.fullName || userData.full_name || formData.fullName || formData.name,
      email: userData.email || formData.email,
      phone: userData.phone || userData.contact || formData.phone || '',
      city: userData.city || formData.city || '',
      address: userData.address || formData.address || '',
      state: userData.state || formData.state || '',
      postal_code: userData.postal_code || formData.postal_code || '',
      gender: userData.gender || formData.gender || '',
      profilePhoto: userData.profile_photo || userData.profilePhoto || userData.profile_photo_url || '',
      courseInterested: userData.courseInterested || formData.courseInterested || '',
      enrollmentStatus: userData.enrollment_status || userData.enrollmentStatus || (formData.courseInterested ? 'enrolled' : 'not-enrolled'),
      enrolledCourses: normalizeEnrolledCourses(userData.enrolled_courses || userData.enrolledCourses),
      paymentSummary: userData.payment_summary || userData.paymentSummary || null,
      token: userData.token || response.token || '',
    };

    setStudent(studentData);
    localStorage.setItem("student", JSON.stringify(studentData));
    return studentData;
  }, []);

  const logout = useCallback(() => {
    setStudent(null);
    localStorage.removeItem('student');
    localStorage.removeItem('studentLogged');
    localStorage.removeItem('studentName');
    localStorage.removeItem('studentEmail');
    localStorage.removeItem('studentPhone');
    localStorage.removeItem('studentCourse');
    localStorage.removeItem('studentCity');
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!student?.id) {
      return;
    }
    try {
      const data = await getProfile(student.id);
      const profileData = data.data || data;
      const hasOwn = Object.prototype.hasOwnProperty;

      const enrolledCourses = normalizeEnrolledCourses(profileData.enrolled_courses || profileData.enrolledCourses);
      const hasEnrolledCoursesField = hasOwn.call(profileData, 'enrolled_courses') || hasOwn.call(profileData, 'enrolledCourses');
      const hasPaymentSummaryField = hasOwn.call(profileData, 'payment_summary') || hasOwn.call(profileData, 'paymentSummary');
      const derivedCourseInterested = enrolledCourses.length > 0
        ? enrolledCourses.map((course) => String(course.course_id || course.id)).join(',')
        : '';
      const profileCourseInterested = profileData.courseInterested ?? profileData.course_interested ?? profileData.course_id;
      const profileEnrollmentStatus = profileData.enrollment_status ?? profileData.enrollmentStatus;
      
      const updated = {
        ...student,
        name: profileData.name ?? profileData.fullName ?? profileData.full_name ?? student.name,
        email: profileData.email ?? student.email,
        phone: profileData.phone ?? profileData.contact ?? profileData.mobile ?? student.phone,
        city: profileData.city ?? student.city,
        address: profileData.address ?? student.address,
        state: profileData.state ?? student.state,
        postal_code: profileData.postal_code ?? student.postal_code,
        profilePhoto: profileData.profile_photo ?? profileData.profilePhoto ?? profileData.profile_image ?? student.profilePhoto,
        enrollmentStatus: profileEnrollmentStatus ?? student.enrollmentStatus,
        courseInterested: profileCourseInterested ?? derivedCourseInterested ?? student.courseInterested,
        enrolledCourses: hasEnrolledCoursesField ? enrolledCourses : (student.enrolledCourses || []),
        paymentSummary: hasPaymentSummaryField
          ? (profileData.payment_summary ?? profileData.paymentSummary ?? null)
          : (student.paymentSummary ?? null),
      };
      
      setStudent(updated);
      localStorage.setItem("student", JSON.stringify(updated));
      return updated;
    } catch (error) {
      // Silently fail — profile page will handle errors
    }
  }, [student]);

  const updateProfile = useCallback(async (data) => {
    if (!student?.id) {
      throw new Error('Not logged in');
    }

    const response = await updateProfileApi(student.id, data);

    if (response.status === 0 || response.success === false) {
      throw new Error(response.message || 'Update failed');
    }

    await refreshProfile();
    return response;
  }, [student, refreshProfile]);

  const isLoggedIn = !!student;

  return (
    <AuthContext.Provider value={{
      student,
      loading,
      isLoggedIn,
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, IndianRupee, LogIn, UserPlus, CheckCircle2 } from 'lucide-react';
import { enrollInCourse, getCourseById, getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CourseEnroll = () => {
  const [searchParams] = useSearchParams();
  const { isLoggedIn, student, refreshProfile } = useAuth();
  const [course, setCourse] = useState(null);
  const [loadingCourse, setLoadingCourse] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const courseIdParam = searchParams.get('course') || '';
  const isValidCourseId = /^\d+$/.test(courseIdParam);

  const enrollmentStatus = useMemo(() => {
    if (!course || !student) return null;

    if (student.enrolledCourses) {
      const enrolledRecord = student.enrolledCourses.find(c => String(c.course_id || c.id) === String(course.id));
      if (enrolledRecord) {
        return (enrolledRecord.enrollment_status || enrolledRecord.enrollmentStatus || '').toLowerCase();
      }
    }

    return null;
  }, [course, student]);

  useEffect(() => {
    const fetchCourse = async () => {
      if (!isValidCourseId) {
        setLoadingCourse(false);
        return;
      }

      try {
        const data = await getCourseById(courseIdParam);
        if (data && (data.id || data.course_id)) {
          setCourse(data);
        }
      } catch {
        setCourse(null);
      } finally {
        setLoadingCourse(false);
      }
    };

    fetchCourse();
  }, [courseIdParam, isValidCourseId]);

  const handleEnroll = async () => {
    if (!course?.id) return;

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await enrollInCourse(course.id);
      await refreshProfile();
      setSuccess('Enrollment request submitted. It will appear in your profile after admin approval.');
    } catch (err) {
      setError(err.message || 'Unable to complete enrollment right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isValidCourseId) {
    return <Navigate to="/courses" replace />;
  }

  if (!loadingCourse && !course) {
    return <Navigate to="/courses" replace />;
  }

  if (loadingCourse) {
    return (
      <div className="bg-base min-h-screen py-24 flex items-center justify-center">
        <div className="max-w-xl w-full mx-4 bg-white p-10 rounded-3xl shadow-md border border-nav/30 animate-pulse">
          <div className="h-8 bg-nav/30 rounded w-2/3 mb-6"></div>
          <div className="h-4 bg-nav/20 rounded w-full mb-3"></div>
          <div className="h-4 bg-nav/20 rounded w-5/6 mb-8"></div>
          <div className="h-12 bg-nav/20 rounded"></div>
        </div>
      </div>
    );
  }

  const courseTitle = course.title || course.name || 'Course';
  const courseImage = course.image ? getImageUrl(course.image) : '/src/assets/hero.png';
  const courseFees = course.fees || course.price || '0';
  const courseDuration = course.duration || 'N/A';
  const enrollRedirect = `/enroll?course=${course.id}`;
  const loginRedirect = `/login?redirect=${encodeURIComponent(enrollRedirect)}`;
  const registerRedirect = `/register?redirect=${encodeURIComponent(enrollRedirect)}`;

  return (
    <div className="bg-base min-h-screen py-24 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl w-full mx-4 bg-white p-10 rounded-3xl shadow-md border border-nav/30"
      >
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-text mb-2">Course Enrollment</h2>
          <p className="text-text/70">Confirm your enrollment for this course.</p>
        </div>

        <div className="bg-base border border-nav/20 rounded-2xl p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-5 items-center md:items-start">
            <img
              src={courseImage}
              alt={courseTitle}
              className="w-32 h-32 object-cover rounded-xl border border-nav/20"
            />
            <div className="flex-1 text-center md:text-left">
              <h3 className="text-2xl font-bold text-text">{courseTitle}</h3>
              <div className="flex flex-wrap justify-center md:justify-start gap-4 mt-4 text-sm font-semibold text-text/90">
                <span className="inline-flex items-center gap-2 bg-white border border-nav/20 px-3 py-1 rounded-full">
                  <Clock size={16} className="text-primary" />
                  {courseDuration}
                </span>
                <span className="inline-flex items-center gap-2 bg-white border border-nav/20 px-3 py-1 rounded-full">
                  <IndianRupee size={16} className="text-primary" />
                  {courseFees}
                </span>
              </div>
            </div>
          </div>
        </div>

        {success && (
          <div className="bg-green-50 text-green-700 p-4 rounded-xl mb-6 text-sm font-semibold border border-green-200">
            {success}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm font-medium border border-red-100">
            {error}
          </div>
        )}

        {!isLoggedIn ? (
          <div className="space-y-4 text-center">
            <p className="text-text/80">
              You need a student account to complete enrollment.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link
                to={registerRedirect}
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-bold py-3 px-6 rounded-xl transition-all"
              >
                <UserPlus size={18} />
                Create Account
              </Link>
              <Link
                to={loginRedirect}
                className="inline-flex items-center justify-center gap-2 bg-white border border-nav/30 hover:bg-base text-text font-bold py-3 px-6 rounded-xl transition-all"
              >
                <LogIn size={18} />
                Sign In
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="bg-nav/10 border border-nav/20 rounded-xl p-4 text-sm text-text/80">
              Enrolling as <span className="font-bold text-text">{student?.name || student?.email}</span>
            </div>

            {enrollmentStatus === 'pending' ? (
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 text-orange-700 text-sm font-semibold flex items-start gap-2">
                <Clock size={18} className="mt-0.5" />
                Your enrollment request is pending admin approval.
              </div>
            ) : enrollmentStatus === 'active' || enrollmentStatus === 'completed' || enrollmentStatus === 'enrolled' ? (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm font-semibold flex items-start gap-2">
                <CheckCircle2 size={18} className="mt-0.5" />
                You are already enrolled in this course.
              </div>
            ) : (
              <button
                type="button"
                onClick={handleEnroll}
                disabled={submitting}
                className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-8 rounded-xl shadow-md transition-transform transform hover:-translate-y-1 disabled:opacity-60 disabled:transform-none"
              >
                {submitting ? 'Processing Enrollment...' : 'Confirm Enrollment'}
              </button>
            )}

            <Link
              to="/profile"
              className="block w-full text-center bg-white border border-nav/30 hover:bg-base text-text font-semibold py-3 px-8 rounded-xl transition-all"
            >
              Go to Profile
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default CourseEnroll;

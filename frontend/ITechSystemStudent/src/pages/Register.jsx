import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';

const Register = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    gender: '',
    address: '',
    city: '',
    state: '',
    postal_code: ''
  });
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const redirectParam = searchParams.get('redirect');
  const redirectTo = redirectParam && redirectParam.startsWith('/') ? redirectParam : '/profile';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await register(formData);

      setSuccess(true);
      setTimeout(() => {
        navigate(redirectTo);
      }, 1000);
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="bg-base dark:bg-[#0f172a] py-24 min-h-screen flex items-center justify-center transition-colors duration-300"
    >
      <Toast message="Registration Successful" isVisible={success} />
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.3 }}
        className="max-w-xl w-full mx-4 bg-white dark:bg-[#1e293b] p-10 rounded-3xl shadow-lg border border-nav/30"
      >
        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold text-text dark:text-white transition-colors duration-300 mb-2">
            Create Student Account
          </h2>
          <p className="text-text/70 dark:text-gray-300">
            Create your account to access your student dashboard and courses.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm font-medium border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-6">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Full Name</label>
              <input
                type="text"
                name="fullName"
                required
                value={formData.fullName}
                onChange={handleChange}
                className="w-full bg-white dark:bg-[#0f172a] border border-nav/20 dark:border-gray-600 rounded-xl px-4 py-3 text-text dark:text-white placeholder-text/50 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="John Doe"
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Email Address</label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="w-full bg-white dark:bg-[#0f172a] border border-nav/20 dark:border-gray-600 rounded-xl px-4 py-3 text-text dark:text-white placeholder-text/50 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="john@example.com"
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Contact Number</label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                className="w-full bg-white dark:bg-[#0f172a] border border-nav/20 dark:border-gray-600 rounded-xl px-4 py-3 text-text dark:text-white placeholder-text/50 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="+91 9876543210"
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Gender</label>
              <select
                name="gender"
                required
                value={formData.gender}
                onChange={handleChange}
                className="w-full bg-white border border-nav/20 rounded-xl px-4 py-3 text-text focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                disabled={loading}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">City</label>
              <input
                type="text"
                name="city"
                required
                value={formData.city}
                onChange={handleChange}
                className="w-full bg-white dark:bg-[#0f172a] border border-nav/20 dark:border-gray-600 rounded-xl px-4 py-3 text-text dark:text-white placeholder-text/50 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="Nashik"
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Postal Code</label>
              <input
                type="text"
                name="postal_code"
                required
                value={formData.postal_code}
                onChange={handleChange}
                className="w-full bg-white dark:bg-[#0f172a] border border-nav/20 dark:border-gray-600 rounded-xl px-4 py-3 text-text dark:text-white placeholder-text/50 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                placeholder="422001"
                disabled={loading}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">State</label>
            <input
              type="text"
              name="state"
              required
              value={formData.state}
              onChange={handleChange}
              className="w-full bg-white border border-nav/20 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder="Maharashtra"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Address</label>
            <textarea
              name="address"
              required
              rows="2"
              value={formData.address}
              onChange={handleChange}
              className="w-full bg-white border border-nav/20 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder="Your full address"
              disabled={loading}
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Password</label>
            <input
              type="password"
              name="password"
              required
              value={formData.password}
              onChange={handleChange}
              className="w-full bg-white border border-nav/20 rounded-xl px-4 py-3 text-text placeholder-text/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder="Create a strong password"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-8 rounded-xl shadow-md transition-transform transform hover:-translate-y-1 disabled:opacity-60 disabled:transform-none"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-text/80 dark:text-gray-300">
          Already have an account? <Link to="/login" className="font-bold text-primary hover:text-primary-hover transition-colors">Sign In</Link>
        </p>
      </motion.div>
    </motion.div>
  );
};

export default Register;

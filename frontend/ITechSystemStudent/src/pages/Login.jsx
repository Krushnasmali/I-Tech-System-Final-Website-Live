import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const redirectParam = searchParams.get('redirect');
  const redirectTo = redirectParam && redirectParam.startsWith('/') ? redirectParam : '/profile';
  const registerLink = redirectTo !== '/profile'
    ? `/register?redirect=${encodeURIComponent(redirectTo)}`
    : '/register';

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      setSuccess(true);
      setTimeout(() => {
        navigate(redirectTo);
      }, 1000);
    } catch (err) {
      setError(err.message || 'Invalid email or password');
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
      <Toast message="Login Successful" isVisible={success} />
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        transition={{ duration: 0.3 }}
        className="max-w-md w-full mx-4 bg-white dark:bg-[#1e293b] p-10 rounded-3xl shadow-lg border border-nav/30"
      >
        <div className="text-center mb-10">
          <img src="/src/assets/images/logo.jpeg" alt="I-Tech System" className="h-12 mx-auto mb-6 rounded" />
          <h2 className="text-3xl font-extrabold text-text dark:text-white transition-colors duration-300">Welcome Back</h2>
          <p className="text-text/70 dark:text-gray-300 mt-2">Sign in to your student account</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm font-medium border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white dark:bg-[#0f172a] border border-nav/20 dark:border-gray-600 rounded-xl px-4 py-3 text-text dark:text-white placeholder-text/50 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder="your@email.com"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-text/90 dark:text-gray-200 mb-2">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white dark:bg-[#0f172a] border border-nav/20 dark:border-gray-600 rounded-xl px-4 py-3 text-text dark:text-white placeholder-text/50 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              placeholder="••••••••"
              disabled={loading}
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-3 px-8 rounded-xl shadow-md transition-transform transform hover:-translate-y-1 disabled:opacity-60 disabled:transform-none"
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-text/80 dark:text-gray-300">
          Don't have an account? <Link to={registerLink} className="font-bold text-primary hover:text-primary-hover transition-colors">Register Here</Link>
        </p>
      </motion.div>
    </motion.div>
  );
};

export default Login;

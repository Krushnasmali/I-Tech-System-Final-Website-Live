import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, Home, BookOpen, Phone, LogIn, UserPlus, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { getCategorizedCourses } from '../services/api';
import logo from '../assets/images/logo.jpeg';
import '../styles/navbar-dropdown.css';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [categorizedCourses, setCategorizedCourses] = useState([]);
  const { isLoggedIn, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const fetchCategorizedCourses = async () => {
      try {
        const data = await getCategorizedCourses();
        // Filter to only show categories with at least 1 course
        const filtered = data.filter(category => 
          category.courses && Array.isArray(category.courses) && category.courses.length > 0
        );
        setCategorizedCourses(filtered);
      } catch {
        setCategorizedCourses([]);
      }
    };
    fetchCategorizedCourses();
  }, []);

  const handleLogout = () => {
    logout();
    setIsOpen(false);
  };

  const closeMenus = () => {
    setIsOpen(false);
    setDropdownOpen(false);
  };

  const handleLogoutClick = () => {
    logout();
    closeMenus();
  };

  const navLinkClass = (path) => `flex items-center gap-2 rounded-full px-3 py-2 font-semibold transition-all hover:bg-primary/8 hover:text-primary ${location.pathname === path ? 'text-primary' : 'text-slate-700'}`;

  return (
    <nav className="sticky top-0 z-50 border-b border-white/40 bg-white/72 text-text shadow-[0_10px_40px_rgba(16,34,53,0.08)] backdrop-blur-xl">
      <div className="section-shell">
        <div className="flex h-20 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3" onClick={closeMenus}>
            <img
              className="h-12 w-50 rounded-lg object-cover"
              src={logo}
              alt="I-Tech System"
            />
          </Link>

          <div className="hidden md:flex items-center gap-2 lg:gap-4">
            <Link to="/" className={navLinkClass('/')}>
              <Home size={18} />
              <span>Home</span>
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setDropdownOpen(true)}
              onMouseLeave={() => setDropdownOpen(false)}
            >
              <button type="button" className={`flex items-center gap-2 rounded-full px-3 py-2 font-semibold transition-all hover:bg-primary/8 hover:text-primary ${location.pathname.includes('/course') ? 'text-primary' : 'text-slate-700'}`}>
                <BookOpen size={18} />
                <span>Courses</span>
                <ChevronDown size={16} />
              </button>
              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 12, x: '-50%' }}
                    animate={{ opacity: 1, y: 0, x: '-50%' }}
                    exit={{ opacity: 0, y: 12, x: '-50%' }}
                    transition={{ duration: 0.2 }}
                    className="navbar-mega-menu"
                  >
                    <Link to="/courses" className="mega-menu-header" onClick={closeMenus}>
                      View All Courses
                    </Link>

                    {categorizedCourses.length > 0 ? (
                      <div className="mega-menu-content">
                        {categorizedCourses.map((category, catIndex) => {
                          const categoryName = category.name || category.category_name || category.categoryName || 'Uncategorized';
                          const courses = Array.isArray(category.courses) ? category.courses : [];

                          if (courses.length === 0) return null;

                          return (
                            <div key={category.id || categoryName + catIndex} className="mega-menu-column">
                              <h3 className="mega-menu-category-title">{categoryName}</h3>
                              <ul className="mega-menu-courses">
                                {courses.map((course) => (
                                  <li key={course.id || course.courseId || course.name}>
                                    <Link
                                      to={`/course/${course.id || course.courseId}`}
                                      className="mega-menu-course-link"
                                      onClick={closeMenus}
                                    >
                                      {course.title || course.name}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="mega-menu-loading">
                        <p>Loading courses...</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link to="/about" className={navLinkClass('/about')}>
              <BookOpen size={18} />
              <span>About</span>
            </Link>

            <Link to="/contact" className={navLinkClass('/contact')}>
              <Phone size={18} />
              <span>Contact</span>
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {!isLoggedIn ? (
              <>
                <Link to="/login" className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-slate-700 transition-all hover:bg-primary/8 hover:text-primary">
                  <LogIn size={18} />
                  <span>Log In</span>
                </Link>
                <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 font-bold text-white shadow-[0_16px_30px_rgba(31,111,169,0.24)] transition-all hover:bg-primary-hover">
                  <UserPlus size={18} />
                  <span>Register</span>
                </Link>
              </>
            ) : (
              <>
                <Link to="/profile" className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 font-semibold text-slate-700 transition-all hover:bg-white hover:text-primary">
                  <User size={18} />
                  <span>Profile</span>
                </Link>
                <button
                  onClick={handleLogoutClick}
                  className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-slate-700 transition-all hover:bg-primary/8 hover:text-primary"
                >
                  Logout
                </button>
              </>
            )}
          </div>

          <div className="flex items-center md:hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="rounded-full border border-slate-200 bg-white/80 p-2 text-slate-700 shadow-sm transition hover:bg-white">
              {isOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-white/40 bg-white/92 backdrop-blur-xl"
          >
            <div className="section-shell flex flex-col gap-2 py-4">
              <Link to="/" onClick={closeMenus} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-bold text-slate-700 transition hover:bg-primary/8 hover:text-primary">
                <Home size={18} />
                <span>Home</span>
              </Link>
              <Link to="/courses" onClick={closeMenus} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-bold text-slate-700 transition hover:bg-primary/8 hover:text-primary">
                <BookOpen size={18} />
                <span>All Courses</span>
              </Link>
              <Link to="/about" onClick={closeMenus} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-bold text-slate-700 transition hover:bg-primary/8 hover:text-primary">
                <BookOpen size={18} />
                <span>About</span>
              </Link>
              <Link to="/contact" onClick={closeMenus} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-bold text-slate-700 transition hover:bg-primary/8 hover:text-primary">
                <Phone size={18} />
                <span>Contact</span>
              </Link>

              <div className="my-2 h-px bg-slate-200" />

              {!isLoggedIn ? (
                <>
                  <Link to="/login" onClick={closeMenus} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-bold text-slate-700 transition hover:bg-primary/8 hover:text-primary">
                    <LogIn size={18} />
                    <span>Log In</span>
                  </Link>
                  <Link to="/register" onClick={closeMenus} className="mt-1 flex items-center gap-3 rounded-2xl bg-primary px-4 py-3 font-bold text-white transition hover:bg-primary-hover">
                    <UserPlus size={18} />
                    <span>Register</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/profile" onClick={closeMenus} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-bold text-slate-700 transition hover:bg-primary/8 hover:text-primary">
                    <User size={18} />
                    <span>Profile</span>
                  </Link>
                  <button onClick={handleLogoutClick} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-bold text-slate-700 transition hover:bg-primary/8 hover:text-primary">
                    Logout
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;

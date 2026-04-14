import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Tag,
  Image,
  Building2,
  Images,
  School,
  ListTree,
  CreditCard,
  ClipboardList,
  Mail,
  UserCircle2,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { logout } = useAuth();
  const location = useLocation();

  const menuItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/students', label: 'Students', icon: Users },
    { path: '/admin/courses', label: 'Courses', icon: BookOpen },
    { path: '/admin/categories', label: 'Categories', icon: Tag },
    { path: '/admin/banners', label: 'Banners', icon: Image },
    { path: '/admin/companies', label: 'Companies', icon: Building2 },
    { path: '/admin/gallery', label: 'Gallery', icon: Images },
    { path: '/admin/life-at-itech', label: 'Life at I-Tech', icon: School },
    { path: '/admin/course-topics', label: 'Course Topics', icon: ListTree },
    { path: '/admin/enrollment-requests', label: 'Enrollment Requests', icon: ClipboardList },
    { path: '/admin/payments', label: 'Payments', icon: CreditCard },
    { path: '/admin/contact-messages', label: 'Contact Messages', icon: Mail },
    { path: '/admin/profile', label: 'Profile', icon: UserCircle2 },
  ];

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
  };

  return (
    <>
      <button className="sidebar-toggle" onClick={() => setIsOpen(!isOpen)}>
        <Menu size={20} aria-hidden="true" />
      </button>
      
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h1 className="sidebar-title">Admin Panel</h1>
          <button 
            className="sidebar-close" 
            onClick={() => setIsOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-menu">
          {menuItems.map(item => {
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`menu-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => setIsOpen(false)}
              >
                <span className="menu-icon"><Icon size={18} aria-hidden="true" /></span>
                <span className="menu-label">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button className="btn-logout" onClick={handleLogout}>
            <LogOut size={18} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {isOpen && <div className="sidebar-overlay" onClick={() => setIsOpen(false)} />}
    </>
  );
};

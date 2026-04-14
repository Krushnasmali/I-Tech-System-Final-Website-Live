import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './layouts/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import ScrollToTop from './components/ScrollToTop';

// Pages
import  Login  from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Students } from './pages/Students';
import { Courses } from './pages/Courses';
import { Categories } from './pages/Categories';
import { Banners } from './pages/Banners';
import Profile from './pages/Profile';
import { Companies } from './pages/Companies';
import { Gallery } from './pages/Gallery';
import { LifeAtItech } from './pages/LifeAtItech';
import { CourseTopics } from './pages/CourseTopics';
import { Payments } from './pages/Payments';
import { ContactMessages } from './pages/ContactMessages';
import { EnrollmentRequests } from './pages/EnrollmentRequests';

// Styles
import './styles/index.css';
import './styles/layout.css';

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/admin/login" element={<Login />} />

            {/* Protected Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Dashboard />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/students"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Students />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/courses"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Courses />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/categories"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Categories />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/banners"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Banners />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/profile"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Profile />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/companies"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Companies />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/gallery"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Gallery />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/life-at-itech"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <LifeAtItech />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/course-topics"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <CourseTopics />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Payments />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/enrollment-requests"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <EnrollmentRequests />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/contact-messages"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <ContactMessages />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Default Route */}
            <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

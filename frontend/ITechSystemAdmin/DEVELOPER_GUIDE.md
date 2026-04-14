# Developer Quick Reference Guide

## 🚀 Quick Start (Copy-Paste Ready)

```bash
# Navigate to admin panel
cd ITechSystemAdmin

# Install dependencies
npm install

# Start development server
npm run dev

# Open browser
# http://localhost:5173

# Login credentials
Email: admin@itech.com
Password: admin123
```

---

## 📁 File Navigation Guide

### Finding What You Need

**Want to add a new menu item?**
→ Edit: `src/components/Sidebar.jsx` (line ~18)

**Want to change the app colors?**
→ Edit: 
- `src/styles/index.css` (lines 10-20 for buttons and status colors)
- `src/styles/login.css` (line ~16 for gradient)
- `src/styles/layout.css` (line ~16 for sidebar gradient)

**Want to add a new page?**
→ Create: `src/pages/NewPage.jsx`
→ Edit: `src/App.jsx` (add route)
→ Edit: `src/components/Sidebar.jsx` (add menu item)

**Want to change mock data?**
→ Edit: `src/services/mockApi.js` (lines ~3-120)

**Want to connect real API?**
→ Replace in: `src/services/mockApi.js` (replace all Promise.resolve() with fetch())

**Want to modify form validation?**
→ Edit: Individual page component (e.g., `src/pages/Courses.jsx` line ~70)

**Want to change authentication credentials?**
→ Edit: `src/context/AuthContext.jsx` (line ~25-30)

**Want to modify styles for a page?**
→ Edit corresponding CSS file, e.g.:
- Dashboard → `src/styles/dashboard.css`
- Students → `src/styles/students.css`
- Courses → `src/styles/courses.css`
- Banners → `src/styles/banners.css`

---

## 🔧 Common Customizations

### Add a New Menu Item to Sidebar

```javascript
// File: src/components/Sidebar.jsx
// Around line 18

const menuItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/students', label: 'Students', icon: '👨‍🎓' },
  { path: '/courses', label: 'Courses', icon: '📚' },
  { path: '/banners', label: 'Banners', icon: '🖼️' },
  // Add here:
  { path: '/analytics', label: 'Analytics', icon: '📈' },
];
```

### Change Login Credentials

```javascript
// File: src/context/AuthContext.jsx
// Around line 25

const demoAdmin = {
  email: 'your-email@company.com',  // Change this
  password: 'your-password-123'      // Change this
};
```

### Modify Toast Notification Duration

```javascript
// File: src/context/ToastContext.jsx
// Around line 16

const showToast = useCallback((message, type = 'success', duration = 3000) => {
  // Change 3000 (milliseconds) to your preferred duration
  // 5000 = 5 seconds, 2000 = 2 seconds
```

### Change Button Colors

```css
/* File: src/styles/index.css */
/* Around line 50-70 */

.btn-primary {
  background: #4A90E2;  /* Change to your color */
}

.btn-secondary {
  background: #e8eef5;
}

.btn-danger {
  background: #E74C3C;
}
```

### Add a New Form Field to Course

```javascript
// File: src/pages/Courses.jsx
// In formData state (line ~13)

const [formData, setFormData] = useState({
  title: '',
  duration: '1 months',
  fees: '',
  syllabus: '',
  description: '',
  image: '',
  instructor: '',  // Add new field
});
```

---

## 🎨 CSS Tips & Tricks

### Common CSS Classes Used

```css
/* Containers */
.page-container { }
.card { }
.modal { }

/* Typography */
h1, h2, h3, h4, h5, h6 { }
p { }

/* Buttons */
.btn { }
.btn-primary { }
.btn-secondary { }
.btn-danger { }

/* Forms */
.form-group { }
.form-row { }
input, select, textarea { }

/* Tables */
table { }
th, td { }
tbody tr:hover { }

/* Status */
.status-badge { }
.status-badge.enrolled { }
.status-badge.not-enrolled { }

/* Utils */
.text-center { }
.loading-spinner { }
```

### Breakpoints (Responsive)

```css
/* All styles are mobile-first */

/* Tablets: 768px and up */
@media (min-width: 768px) {
  /* Tablet styles */
}

/* Desktops: 1024px and up */
@media (min-width: 1024px) {
  /* Desktop styles */
}

/* Large screens: 1920px and up */
@media (min-width: 1920px) {
  /* Large screen styles */
}

/* Mobile only: below 768px */
@media (max-width: 767px) {
  /* Mobile styles */
}
```

---

## 🎯 Component Props & Usage

### Modal Component

```jsx
<Modal
  isOpen={isOpen}
  title="Modal Title"
  onClose={handleClose}
  footer={<div>Footer content</div>}
>
  Modal body content goes here
</Modal>
```

### ConfirmDialog Component

```jsx
<ConfirmDialog
  isOpen={isOpen}
  title="Are you sure?"
  message="This action cannot be undone."
  onConfirm={handleConfirm}
  onCancel={handleCancel}
  confirmText="Delete"
  isDangerous={true}
/>
```

### useAuth Hook

```jsx
const { admin, loading, login, logout } = useAuth();

// admin: { id, name, email, avatar }
// loading: boolean
// login(email, password): { success: boolean, message?: string }
// logout(): void
```

### useToast Hook

```jsx
const { showToast } = useToast();

// showToast(message, type, duration)
// Types: 'success', 'error', 'warning', 'info'
// Duration in milliseconds (default: 3000)

showToast('Operation successful!', 'success', 3000);
showToast('An error occurred', 'error', 4000);
```

---

## 🔌 API Integration Checklist

When connecting to real backend:

### Step 1: Update mockApi.js

Before:
```javascript
export const studentService = {
  getAll: () => Promise.resolve([...mockStudents])
};
```

After:
```javascript
export const studentService = {
  getAll: () => fetch('/api/students').then(r => r.json())
};
```

### Step 2: Add Error Handling

```javascript
export const studentService = {
  getAll: async () => {
    try {
      const response = await fetch('/api/students');
      if (!response.ok) throw new Error('Failed to fetch');
      return await response.json();
    } catch (error) {
      console.error('Error:', error);
      throw error;
    }
  }
};
```

### Step 3: Update Components

```javascript
// In component, add try-catch
try {
  const data = await studentService.getAll();
  setStudents(data);
} catch (error) {
  showToast('Error loading students', 'error');
}
```

---

## 📊 Data Flow Diagram

```
┌─────────────┐
│   User      │
└──────┬──────┘
       │ Types/Clicks
       ▼
┌────────────────────┐
│  React Component   │ (e.g., Courses.jsx)
│  (Page/Modal)      │
└────────┬───────────┘
         │ Calls
         ▼
┌───────────────────┐
│   Service Layer   │ (mockApi.js)
│   (API calls)     │
└────────┬──────────┘
         │ Returns Promise
         ▼
┌────────────────────┐
│   Mock Data / API  │
└────────────────────┘

         │
         ▼ Processes response
┌──────────────────────────┐
│ Update Component State   │
│ (setStudents, setError) │
└──────────────────────────┘
         │
         ▼ Re-render
    ┌──────────┐
    │  UI      │
    └──────────┘
```

---

## 🐛 Debugging Tips

### Enable Redux DevTools (if added)
```bash
npm install @redux-devtools/extension
```

### Console Logging

```javascript
// Add to component for debugging
console.log('Component mounted');
console.log('Props:', props);
console.log('State:', { students, loading });
```

### Check Network Requests

1. Open DevTools (F12)
2. Go to Network tab
3. Make a request
4. Check response status and data

### Common Issues

**Issue**: Styles not loading
**Fix**: 
- Clear browser cache (Ctrl+Shift+Del)
- Restart dev server (Ctrl+C then `npm run dev`)
- Check import paths in CSS files

**Issue**: Components not showing
**Fix**:
- Check browser console for errors
- Verify component exports
- Check routing in App.jsx

**Issue**: Data not persisting
**Fix**:
- Check localStorage in DevTools
- Verify JSON.stringify/parse
- Check key name in localStorage

---

## 📖 File Size Reference

```
components/
  - Sidebar.jsx          ~60 lines
  - Topbar.jsx           ~20 lines
  - Modal.jsx            ~50 lines

pages/
  - Login.jsx            ~80 lines
  - Dashboard.jsx        ~100 lines
  - Students.jsx         ~180 lines
  - Courses.jsx          ~230 lines
  - Banners.jsx          ~200 lines

services/
  - mockApi.js           ~300 lines

context/
  - AuthContext.jsx      ~60 lines
  - ToastContext.jsx     ~50 lines

layouts/
  - MainLayout.jsx       ~20 lines
  - ProtectedRoute.jsx   ~20 lines

styles/
  - index.css            ~500 lines
  - layout.css           ~300 lines
  - login.css            ~100 lines
  - dashboard.css        ~150 lines
  - students.css         ~150 lines
  - courses.css          ~150 lines
  - banners.css          ~150 lines
```

---

## ✅ Pre-Deployment Checklist

- [ ] Test login with correct credentials
- [ ] Test login with wrong credentials
- [ ] Test all CRUD operations (Add, Edit, Delete)
- [ ] Test search and filters
- [ ] Test responsive design on mobile
- [ ] Test responsive design on tablet
- [ ] Check console for errors
- [ ] Verify all images load correctly
- [ ] Test modal open/close
- [ ] Test toast notifications
- [ ] Test logout functionality
- [ ] Build production version: `npm run build`
- [ ] Preview build: `npm run preview`

---

## 🔗 Quick Links

- React Docs: https://react.dev
- React Router: https://reactrouter.com
- Vite Docs: https://vite.dev
- MDN CSS: https://developer.mozilla.org/en-US/docs/Web/CSS

---

## 💡 Pro Tips

1. **Use React DevTools**: Install React DevTools browser extension for easier debugging
2. **Use CSS Grid/Flexbox**: Most layouts use grid or flexbox for responsiveness
3. **Mobile-First**: CSS is written mobile-first, then enhanced for larger screens
4. **Component Reuse**: Many components are reused (Modal, buttons, forms)
5. **Keep It DRY**: Don't repeat code - extract to utilities or components
6. **Test Responsively**: Always test on different screen sizes
7. **Check Performance**: Use Lighthouse in DevTools to check performance

---

Happy Coding! 🚀

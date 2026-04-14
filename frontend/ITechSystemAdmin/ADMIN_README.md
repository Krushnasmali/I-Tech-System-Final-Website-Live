# iTech System Admin Panel

A complete, fully responsive admin dashboard for managing an educational institute's website. Built with React (Vite) and pure CSS.

## Features

### 1. Authentication
- Simple admin login page
- Demo credentials: `admin@itech.com` / `admin123`
- Persistent login state using localStorage
- Protected routes (cannot access admin pages without login)

### 2. Dashboard
- Summary cards showing:
  - Total Students
  - Enrolled Students
  - Not Enrolled Students
  - Total Courses
- Quick action buttons
- Responsive card layout

### 3. Student Management
- View all registered students in a table
- Fields: Name, Email, Contact, Course Interested, Enrollment Status
- Filter students by enrollment status (All, Enrolled, Not Enrolled)
- Search functionality by name or email
- View student details in a modal
- Update enrollment status
- Responsive table design

### 4. Course Management (CRUD)
- Display all courses in a grid layout
- Add new courses with:
  - Course Title
  - Duration (month/year selector)
  - Fees
  - Syllabus Topics
  - Description
  - Course Image Upload
- Edit existing courses
- Delete courses with confirmation
- Base64 image encoding for logo storage

### 5. Banner Management
- Display all banners in a gallery view
- Upload new banners with title and image
- Edit banner details
- Delete banners with confirmation
- Upload dates tracking

## Technical Stack

- **Frontend**: React 19.2.4
- **Bundler**: Vite 8
- **Routing**: React Router v6
- **State Management**: React Context API
- **Styling**: Pure CSS (No Tailwind, No PostCSS)
- **Data**: Mock API with localStorage persistence

## Project Structure

```
src/
├── components/
│   ├── Sidebar.jsx          # Navigation sidebar
│   ├── Topbar.jsx           # Top navigation bar
│   └── Modal.jsx            # Reusable modal and confirm dialogs
├── context/
│   ├── AuthContext.jsx      # Authentication state management
│   └── ToastContext.jsx     # Toast notifications system
├── layouts/
│   ├── MainLayout.jsx       # Main layout wrapper
│   └── ProtectedRoute.jsx   # Route protection HOC
├── pages/
│   ├── Login.jsx            # Admin login page
│   ├── Dashboard.jsx        # Dashboard with stats
│   ├── Students.jsx         # Student management
│   ├── Courses.jsx          # Course management
│   └── Banners.jsx          # Banner management
├── services/
│   └── mockApi.js           # Mock API and dummy data
├── styles/
│   ├── index.css            # Global styles
│   ├── layout.css           # Layout and responsive styles
│   ├── login.css            # Login page styles
│   ├── dashboard.css        # Dashboard styles
│   ├── students.css         # Students page styles
│   ├── courses.css          # Courses page styles
│   └── banners.css          # Banners page styles
├── utils/                   # Utility functions (empty, ready for expansion)
├── App.jsx                  # Main app with routing
└── main.jsx                 # Entry point
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Navigate to the admin panel directory:**
   ```bash
   cd ITechSystemAdmin
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

5. **Preview production build:**
   ```bash
   npm run preview
   ```

## Default Login Credentials

For testing purposes, use:
- **Email**: `admin@itech.com`
- **Password**: `admin123`

## Features in Detail

### Authentication
- Login form with email and password validation
- Demo credentials displayed on login page
- Token stored in localStorage
- Auto-redirect to dashboard on successful login
- Protected routes redirect to login

### Responsive Design
- **Desktop (1024px+)**: Full sidebar with full menu labels
- **Tablet (768px-1024px)**: Narrower sidebar
- **Mobile (below 768px)**: Collapsible sidebar, menu accessible via hamburger button

### Notifications
- Toast notifications for success/error messages
- Auto-dismiss after 3 seconds
- Positioned at top-right corner
- Responsive on all screen sizes

### Modals & Dialogs
- Reusable modal component for viewing/editing
- Confirmation dialog for dangerous actions (delete)
- Click outside to close
- Smooth animations

### Forms
- Input validation
- Image file upload with preview
- Multi-line textarea for syllabus
- Dropdown selectors for durations
- Form state management

## Mock Data

The app uses mock API services that simulate a backend:

### Students (8 sample records)
- ID, Name, Email, Contact, Course Interested, Enrollment Status

### Courses (5 sample records)
- ID, Title, Duration, Fees, Syllabus, Description, Image (Base64)

### Banners (3 sample records)
- ID, Title, Image (Base64), Upload Date

All data is stored in memory and persists during the session. On page refresh, it resets to default values.

## Customization

### Adding New Pages
1. Create a new component in `src/pages/`
2. Import it in `App.jsx`
3. Add a route in the Routes section
4. Add menu item in `src/components/Sidebar.jsx`

### Changing Colors
Edit the gradients and colors in:
- `src/styles/index.css` (global colors)
- `src/styles/login.css` (login page gradient)
- `src/styles/layout.css` (sidebar gradient)

### Adding New Fields
1. Update mock data in `src/services/mockApi.js`
2. Update forms to include new fields
3. Update table/grid display components

## Backend Integration

To connect to a real backend:

1. **Replace mock services in `src/services/mockApi.js`**:
   ```javascript
   // Before: Mock API
   export const studentService = {
     getAll: () => Promise.resolve([...mockStudents])
   };
   
   // After: Real API
   export const studentService = {
     getAll: () => fetch('/api/students').then(r => r.json())
   };
   ```

2. **Update Toast & Error Handling**: Ensure all API calls have proper error handling with toast notifications

3. **Add Loading States**: Components already have loading state handling

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Performance Optimizations

- Lazy loading of routes (can be implemented)
- Image optimization with Base64 encoding
- CSS-only animations (no JS libraries)
- Modular CSS for better caching

## Future Enhancements

- Add pagination for tables
- Implement lazy loading for images
- Add dark mode support
- Add user role-based access control
- Implement real-time updates with WebSockets
- Add export to CSV/PDF functionality
- Add advanced search and filters

## Troubleshooting

### Port already in use
If port 5173 is already in use, Vite will automatically use the next available port.

### Module not found
Run `npm install` again to ensure all dependencies are installed.

### Styles not loading
Clear browser cache and run `npm run dev` again.

## Project Notes

- **No external CSS frameworks used** - All styling is hand-written pure CSS
- **Fully responsive** - Works on mobile, tablet, and desktop
- **Production-ready** - Code is modular, commented, and follows React best practices
- **Easy to extend** - Well-organized structure makes adding features simple

## License

This project is built for educational purposes.

---

**Admin Panel Version**: 1.0.0  
**Last Updated**: March 2024

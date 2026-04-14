// ═══════════════════════════════════════════════════════════════
// API CONFIGURATION - Student Portal
// ═══════════════════════════════════════════════════════════════

const API_BASE = `${import.meta.env.VITE_API_URL}/student`;
const UPLOADS_BASE = import.meta.env.VITE_UPLOADS_URL;

// ─────────────────────────────────────────────────────────────────
// TOKEN MANAGEMENT
// ─────────────────────────────────────────────────────────────────

const getStudentToken = () => {
  try {
    const student = JSON.parse(localStorage.getItem('student') || '{}');
    return student.token || '';
  } catch {
    return '';
  }
};

const saveStudentToken = (token) => {
  try {
    const student = JSON.parse(localStorage.getItem('student') || '{}');
    student.token = token;
    localStorage.setItem('student', JSON.stringify(student));
  } catch {
    // Silently handle parse errors
  }
};

const clearStudentToken = () => {
  try {
    const student = JSON.parse(localStorage.getItem('student') || '{}');
    delete student.token;
    if (Object.keys(student).length === 0) {
      localStorage.removeItem('student');
    } else {
      localStorage.setItem('student', JSON.stringify(student));
    }
  } catch {
    localStorage.removeItem('student');
  }
};

// ─────────────────────────────────────────────────────────────────
// IMAGE URL HELPER
// ─────────────────────────────────────────────────────────────────

export const getImageUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const cleaned = path.replace(/^\/+/, '').replace(/^uploads\//, '');
  return `${UPLOADS_BASE}/${cleaned}`;
};

// ─────────────────────────────────────────────────────────────────
// CENTRAL API FETCH WRAPPER
// ─────────────────────────────────────────────────────────────────

const apiFetch = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE}/${endpoint}`;
    const token = getStudentToken();

    const headers = {
      ...(!(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Invalid response from server');
    }

    // Handle 401 Unauthorized - user token is invalid or expired
    if (response.status === 401) {
      clearStudentToken();
      localStorage.removeItem('student');
      window.dispatchEvent(new CustomEvent('auth-logout'));
      throw new Error('Unauthorized: Please log in again');
    }

    if (!response.ok) {
      throw new Error(data.message || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    if (error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to server. Please check your connection.');
    }
    throw error;
  }
};

// ─────────────────────────────────────────────────────────────────
// AUTHENTICATION ENDPOINTS
// ─────────────────────────────────────────────────────────────────

export const loginStudent = async (email, password) => {
  const response = await apiFetch('login.php', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return response;
};

export const registerStudent = async (data) => {
  const fd = new FormData();
  fd.append('fullName', data.fullName);
  fd.append('email', data.email);
  fd.append('password', data.password);
  fd.append('phone', data.phone);
  fd.append('gender', data.gender);
  fd.append('address', data.address);
  fd.append('city', data.city);
  fd.append('state', data.state);
  fd.append('postal_code', data.postal_code);
  if (data.courseInterested) {
    fd.append('courseInterested', data.courseInterested);
  }

  return apiFetch('register.php', {
    method: 'POST',
    body: fd,
  });
};

// ─────────────────────────────────────────────────────────────────
// PROFILE ENDPOINTS
// ─────────────────────────────────────────────────────────────────

export const getProfile = async (studentId) => {
  const cacheBuster = Date.now();
  return apiFetch(`profile.php?id=${studentId}&_t=${cacheBuster}`);
};

export const updateProfile = async (studentId, data) => {
  if (data instanceof FormData) {
    const fd = new FormData();
    fd.append('id', studentId);
    for (let [key, value] of data.entries()) {
      if (key === 'name') fd.append('fullName', value);
      else fd.append(key, value);
    }
    return apiFetch('profile.php', {
      method: 'POST',
      body: fd,
    });
  } else {
    const payload = {
      id: studentId,
      ...data,
    };
    if (payload.name) {
      payload.fullName = payload.name;
      delete payload.name;
    }
    return apiFetch('profile.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }
};

// ─────────────────────────────────────────────────────────────────
// COURSE ENDPOINTS
// ─────────────────────────────────────────────────────────────────

const flattenCourses = (payload) => {
  if (!payload) return [];

  if (Array.isArray(payload)) {
    const isGrouped = payload.every((item) => item && (Array.isArray(item.courses) || item.category_name || item.categoryName || item.name));

    if (isGrouped && payload.some((item) => Array.isArray(item.courses))) {
      return payload.reduce((acc, category) => {
        if (Array.isArray(category.courses)) {
          const categoryMeta = category.name || category.category_name || category.categoryName || category.category || '';
          const mappedCourses = category.courses.map((course) => ({
            ...course,
            category_name: course.category_name || course.categoryName || course.category || categoryMeta
          }));
          return acc.concat(mappedCourses);
        }
        return acc;
      }, []);
    }

    return payload;
  }

  if (payload.categories && Array.isArray(payload.categories)) {
    return flattenCourses(payload.categories);
  }

  if (payload.data && Array.isArray(payload.data)) {
    return flattenCourses(payload.data);
  }

  if (payload.courses && Array.isArray(payload.courses)) {
    return flattenCourses(payload.courses);
  }

  return [];
};

export const getCourses = async () => {
  const raw = await apiFetch('courses.php');
  const normalized = Array.isArray(raw)
    ? raw
    : (raw.data || raw.courses || raw.categories || []);
  return flattenCourses(normalized);
};

export const getCategorizedCourses = async () => {
  const data = await apiFetch('courses.php?categorized=true');
  const rawCategories = Array.isArray(data)
    ? data
    : (data.categories || data.data || []);

  return rawCategories
    .filter((cat) => cat && Array.isArray(cat.courses) && cat.courses.length > 0)
    .map((cat) => ({
      ...cat,
      name: cat.name || cat.category_name || cat.categoryName || 'Uncategorized',
      courses: Array.isArray(cat.courses) ? cat.courses : []
    }));
};

export const getCourseById = async (id) => {
  const data = await apiFetch(`courses.php?id=${id}`);
  if (data && !data.data) return data;
  return data.data || data;
};

export const getCourseTopics = async (courseId) => {
  if (!courseId) {
    return [];
  }
  return apiFetch(`course-topics.php?course_id=${courseId}`)
    .then(data => Array.isArray(data) ? data : (data.data || data.topics || []))
    .catch(() => []);
};

export const enrollInCourse = async (courseId) => {
  return apiFetch('enroll.php', {
    method: 'POST',
    body: JSON.stringify({ course_id: courseId }),
  });
};

// ─────────────────────────────────────────────────────────────────
// CONTENT ENDPOINTS
// ─────────────────────────────────────────────────────────────────

export const getBanners = async () => {
  const data = await apiFetch('banners.php');
  return Array.isArray(data) ? data : (data.data || data.banners || []);
};

export const getGallery = async () => {
  const data = await apiFetch('gallery.php');
  return Array.isArray(data) ? data : (data.data || data.gallery || []);
};

export const getCompanies = async () => {
  const data = await apiFetch('companies.php');
  return Array.isArray(data) ? data : (data.data || data.companies || []);
};

export const getLifeAtItech = async () => {
  const data = await apiFetch('life-at-itech.php');
  return Array.isArray(data) ? data : (data.data || data.images || []);
};

// ─────────────────────────────────────────────────────────────────
// CONTACT ENDPOINTS
// ─────────────────────────────────────────────────────────────────

export const submitContactMessage = async (payload) => {
  return apiFetch('contact.php', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

export { API_BASE, UPLOADS_BASE };

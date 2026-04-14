// ═══════════════════════════════════════════════════════════════
// API CONFIGURATION - Admin Portal
// ═══════════════════════════════════════════════════════════════

const API_BASE = `${import.meta.env.VITE_API_URL}/admin`;
const UPLOADS_BASE = import.meta.env.VITE_UPLOADS_URL;

// ─────────────────────────────────────────────────────────────────
// TOKEN MANAGEMENT
// ─────────────────────────────────────────────────────────────────

const getAdminToken = () => {
  try {
    const admin = JSON.parse(localStorage.getItem('admin') || '{}');
    return admin.token || '';
  } catch {
    return '';
  }
};

const saveAdminToken = (token) => {
  try {
    const admin = JSON.parse(localStorage.getItem('admin') || '{}');
    admin.token = token;
    localStorage.setItem('admin', JSON.stringify(admin));
  } catch {
    // Silently handle parse errors
  }
};

const clearAdminToken = () => {
  try {
    const admin = JSON.parse(localStorage.getItem('admin') || '{}');
    delete admin.token;
    if (Object.keys(admin).length === 0) {
      localStorage.removeItem('admin');
    } else {
      localStorage.setItem('admin', JSON.stringify(admin));
    }
  } catch {
    localStorage.removeItem('admin');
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
    const token = getAdminToken();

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
      clearAdminToken();
      localStorage.removeItem('admin');
      window.dispatchEvent(new CustomEvent('auth-logout'));
      throw new Error('Unauthorized: Please log in again');
    }

    if (!response.ok || data?.status === 0 || data?.success === false) {
      throw new Error(data?.message || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (error) {
    if (error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to server. Please check your connection.');
    }
    throw error;
  }
};

// ─── Course Service ────────────────────────────────────

export const courseService = {
  getAll: async () => {
    const data = await apiFetch('courses.php');
    const normalized = Array.isArray(data)
      ? data
      : (data.data || data.courses || data.categories || []);

    const flattenCourses = (payload) => {
      if (!payload) return [];
      if (Array.isArray(payload)) {
        const grouped = payload.some((item) => item && Array.isArray(item.courses));
        if (grouped) {
          return payload.reduce((acc, group) => {
            if (Array.isArray(group.courses)) {
              const catName = group.name || group.category_name || group.categoryName || '';
              const mapped = group.courses.map((course) => ({
                ...course,
                category_name: course.category_name || course.category || catName
              }));
              return acc.concat(mapped);
            }
            return acc;
          }, []);
        }
        return payload;
      }
      return [];
    };

    return flattenCourses(normalized);
  },

  getById: async (id) => {
    const data = await apiFetch(`courses.php?id=${id}`);
    return data.data || data;
  },

  add: async (formData, imageFile, detailImageFile, logoFiles = []) => {
    const fd = new FormData();
    fd.append('title', formData.title);
    fd.append('category_id', formData.category_id);
    fd.append('duration', formData.duration);
    fd.append('fees', formData.fees);
    fd.append('description', formData.description || '');
    fd.append('overview_title', formData.overview_title || '');
    fd.append('overview_description', formData.overview_description || '');
    fd.append('syllabus', formData.syllabus || '');
    fd.append('faqs', formData.faqs || '');
    if (imageFile) {
      fd.append('image', imageFile);
    }
    if (detailImageFile) {
      fd.append('detail_image', detailImageFile);
    }
    // Add logo files
    if (Array.isArray(logoFiles) && logoFiles.length > 0) {
      logoFiles.forEach((logoFile, index) => {
        fd.append(`logos[${index}]`, logoFile);
      });
    }
    return apiFetch('courses.php', {
      method: 'POST',
      body: fd,
    });
  },

  update: async (id, formData, imageFile, detailImageFile, logoFiles = [], mainImage = null, detailImage = null) => {
    const fd = new FormData();
    fd.append('id', id);
    fd.append('title', formData.title);
    fd.append('category_id', formData.category_id);
    fd.append('duration', formData.duration);
    fd.append('fees', formData.fees);
    fd.append('description', formData.description || '');
    fd.append('overview_title', formData.overview_title || '');
    fd.append('overview_description', formData.overview_description || '');
    fd.append('syllabus', formData.syllabus || '');
    fd.append('faqs', formData.faqs || '');
    if (imageFile) {
      fd.append('image', imageFile);
    } else if (mainImage) {
      // If no new file, keep the old image ID
      fd.append('keep_image', mainImage);
    }
    if (detailImageFile) {
      fd.append('detail_image', detailImageFile);
    } else if (detailImage) {
      // If no new file, keep the old detail image ID
      fd.append('keep_detail_image', detailImage);
    }
    // Add logo files
    if (Array.isArray(logoFiles) && logoFiles.length > 0) {
      logoFiles.forEach((logoFile, index) => {
        fd.append(`logos[${index}]`, logoFile);
      });
    }
    // Use POST with _method override for FormData compatibility
    fd.append('_method', 'PUT');
    return apiFetch('courses.php', {
      method: 'POST',
      body: fd,
    });
  },

  delete: async (id) => {
    return apiFetch(`courses.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  deleteLogo: async (logoId) => {
    return apiFetch(`course-logos.php?id=${encodeURIComponent(logoId)}`, {
      method: 'DELETE',
    });
  },
};

// ─── Category Service ──────────────────────────────────

export const categoryService = {
  getAll: async () => {
    const data = await apiFetch('categories.php');
    return Array.isArray(data) ? data : (data.data || data.categories || []);
  },

  getById: async (id) => {
    const data = await apiFetch(`categories.php?id=${id}`);
    return data.data || data;
  },

  add: async (categoryData) => {
    return apiFetch('categories.php', {
      method: 'POST',
      body: JSON.stringify(categoryData),
    });
  },

  update: async (id, categoryData) => {
    return apiFetch('categories.php', {
      method: 'PUT',
      body: JSON.stringify({ id, ...categoryData }),
    });
  },

  delete: async (id) => {
    return apiFetch(`categories.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// ─── Banner Service ────────────────────────────────────

export const bannerService = {
  getAll: async () => {
    const data = await apiFetch('banners.php');
    return Array.isArray(data) ? data : (data.data || data.banners || []);
  },

  add: async (formData, imageFile) => {
    const fd = new FormData();
    fd.append('title', formData.title);
    fd.append('link', formData.ctaLink || formData.link || '');
    if (imageFile) {
      fd.append('image', imageFile);
    }
    return apiFetch('banners.php', {
      method: 'POST',
      body: fd,
    });
  },

  update: async (id, formData, imageFile) => {
    const fd = new FormData();
    fd.append('id', id);
    fd.append('title', formData.title);
    fd.append('link', formData.ctaLink || formData.link || '');
    if (imageFile) {
      fd.append('image', imageFile);
    }
    fd.append('_method', 'PUT');
    return apiFetch('banners.php', {
      method: 'POST',
      body: fd,
    });
  },

  delete: async (id) => {
    return apiFetch(`banners.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// ─── Student Service ───────────────────────────────────

export const studentService = {
  getAll: async (filter = 'all') => {
    let normalizedFilter = String(filter || 'all').trim().toLowerCase();
    if (normalizedFilter === 'not enrolled') {
      normalizedFilter = 'not-enrolled';
    }
    const param = normalizedFilter !== 'all' ? `?filter=${encodeURIComponent(normalizedFilter)}` : '';
    const data = await apiFetch(`students.php${param}`);
    return Array.isArray(data) ? data : (data.data || data.students || []);
  },

  getById: async (id) => {
    const data = await apiFetch(`students.php?id=${id}`);
    return data.data || data;
  },

  add: async (studentData) => {
    return apiFetch('students.php', {
      method: 'POST',
      body: JSON.stringify(studentData),
    });
  },

  update: async (id, updateData) => {
    return apiFetch('students.php', {
      method: 'PUT',
      body: JSON.stringify({ id, ...updateData }),
    });
  },

  updateEnrollmentStatus: async (id, status) => {
    return apiFetch('students.php', {
      method: 'PUT',
      body: JSON.stringify({ id, enrollmentStatus: status }),
    });
  },

  enrollInCourses: async (studentId, courseIds, coursePrices = {}) => {
    const ids = Array.isArray(courseIds)
      ? courseIds.map((courseId) => Number(courseId)).filter(Boolean)
      : [];

    if (ids.length === 0) {
      return [];
    }

    const responses = [];
    for (const courseId of ids) {
      const payload = { student_id: studentId, course_id: courseId };
      if (coursePrices[courseId] !== undefined && coursePrices[courseId] !== '') {
        payload.total_fees = Number(coursePrices[courseId]);
      }
      const response = await apiFetch('enrollments.php', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      responses.push(response);
    }

    return responses;
  },
};

// ─── Profile Service ───────────────────────────────────

export const profileService = {
  get: async () => {
    const data = await apiFetch('profile.php');
    return data.data || data;
  },

  update: async (updateData) => {
    const payload = {};

    if (typeof updateData.email === 'string' && updateData.email.trim() !== '') {
      payload.email = updateData.email.trim();
    }

    if (typeof updateData.password === 'string' && updateData.password.trim() !== '') {
      payload.password = updateData.password;
    }

    return apiFetch('profile.php', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};

// ─── Dashboard Service ─────────────────────────────────

export const dashboardService = {
  getStats: async () => {
    const data = await apiFetch('dashboard.php');
    return data.data || data;
  },
};

// ─── Companies Service ─────────────────────────────────

export const companyService = {
  getAll: async () => {
    const data = await apiFetch('companies.php');
    return Array.isArray(data) ? data : (data.data || data.companies || []);
  },

  getById: async (id) => {
    const data = await apiFetch(`companies.php?id=${id}`);
    return data.data || data;
  },

  add: async (formData, logoFile) => {
    const fd = new FormData();
    fd.append('name', formData.name || formData.title);
    fd.append('description', formData.description || '');
    fd.append('website', formData.website || formData.url || '');
    fd.append('email', formData.email || formData.contact_email || '');
    if (logoFile) {
      fd.append('logo', logoFile);
      fd.append('image', logoFile); // Some backends may use 'image'
    }
    return apiFetch('companies.php', {
      method: 'POST',
      body: fd,
    });
  },

  update: async (id, formData, logoFile) => {
    const fd = new FormData();
    fd.append('id', id);
    fd.append('name', formData.name || formData.title);
    fd.append('description', formData.description || '');
    fd.append('website', formData.website || formData.url || '');
    fd.append('email', formData.email || formData.contact_email || '');
    if (logoFile) {
      fd.append('logo', logoFile);
      fd.append('image', logoFile);
    }
    fd.append('_method', 'PUT');
    return apiFetch('companies.php', {
      method: 'POST',
      body: fd,
    });
  },

  delete: async (id) => {
    return apiFetch(`companies.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// ─── Gallery Service ───────────────────────────────────

export const galleryService = {
  getAll: async () => {
    const data = await apiFetch('gallery.php');
    return Array.isArray(data) ? data : (data.data || data.gallery || []);
  },

  getById: async (id) => {
    const data = await apiFetch(`gallery.php?id=${id}`);
    return data.data || data;
  },

  add: async (formData, imageFile) => {
    const fd = new FormData();
    fd.append('title', formData.caption || formData.title || '');
    fd.append('description', formData.description || '');
    if (imageFile) {
      fd.append('image', imageFile);
    }
    return apiFetch('gallery.php', {
      method: 'POST',
      body: fd,
    });
  },

  update: async (id, formData, imageFile) => {
    const fd = new FormData();
    fd.append('id', id);
    fd.append('title', formData.caption || formData.title || '');
    fd.append('description', formData.description || '');
    if (imageFile) {
      fd.append('image', imageFile);
    }
    fd.append('_method', 'PUT');
    return apiFetch('gallery.php', {
      method: 'POST',
      body: fd,
    });
  },

  delete: async (id) => {
    return apiFetch(`gallery.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// ─── Life At I-Tech Service ────────────────────────────

export const lifeAtItechService = {
  getAll: async () => {
    const data = await apiFetch('life-at-itech.php');
    return Array.isArray(data) ? data : (data.data || data.images || []);
  },

  getById: async (id) => {
    const data = await apiFetch(`life-at-itech.php?id=${id}`);
    return data.data || data;
  },

  add: async (formData, imageFile) => {
    const fd = new FormData();
    fd.append('title', formData.caption || formData.title || '');
    fd.append('description', formData.description || '');
    if (imageFile) {
      fd.append('image', imageFile);
    }
    return apiFetch('life-at-itech.php', {
      method: 'POST',
      body: fd,
    });
  },

  update: async (id, formData, imageFile) => {
    const fd = new FormData();
    fd.append('id', id);
    fd.append('title', formData.caption || formData.title || '');
    fd.append('description', formData.description || '');
    if (imageFile) {
      fd.append('image', imageFile);
    }
    fd.append('_method', 'PUT');
    return apiFetch('life-at-itech.php', {
      method: 'POST',
      body: fd,
    });
  },

  delete: async (id) => {
    return apiFetch(`life-at-itech.php?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};

// ─── Course Topics Service ────────────────────────────

export const courseTopicService = {
  getAll: async () => {
    const data = await apiFetch('course-topics.php');
    return Array.isArray(data) ? data : (data.data || data.topics || []);
  },

  getByCourse: async (courseId) => {
    const data = await apiFetch(`course-topics.php?course_id=${courseId}`);
    return Array.isArray(data) ? data : (data.data || data.topics || []);
  },

  getById: async (id) => {
    const data = await apiFetch(`course-topics.php?id=${id}`);
    return data.data || data;
  },

  add: async (formData) => {
    const payload = {
      course_id: Number(formData.course_id),
      topic_title: formData.topic_title || formData.title || '',
      topic_description: formData.topic_description || formData.description || '',
      topic_order: Number(formData.topic_order ?? formData.order ?? 0),
    };

    return apiFetch('course-topics.php', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (id, formData) => {
    const payload = {
      id,
      course_id: Number(formData.course_id),
      topic_title: formData.topic_title || formData.title || '',
      topic_description: formData.topic_description || formData.description || '',
      topic_order: Number(formData.topic_order ?? formData.order ?? 0),
    };

    return apiFetch('course-topics.php', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  delete: async (topic) => {
    const topicId = typeof topic === 'object' ? topic?.id : topic;
    return apiFetch(`course-topics.php?id=${encodeURIComponent(topicId)}`, {
      method: 'DELETE',
    });
  },
};

// ─── Enrollment Requests Service ─────────────────────

export const enrollmentRequestService = {
  getAll: async () => {
    const data = await apiFetch('enrollments.php');
    return Array.isArray(data) ? data : (data.data || data.enrollments || []);
  },

  updateStatus: async (id, status, totalFees) => {
    const payload = {
      id: Number(id),
      enrollment_status: String(status || '').toLowerCase(),
    };

    if (totalFees !== undefined && totalFees !== null && totalFees !== '') {
      payload.total_fees = Number(totalFees);
    }

    return apiFetch('enrollments.php', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  approve: async (id, totalFees) => {
    return enrollmentRequestService.updateStatus(id, 'active', totalFees);
  },

  reject: async (id) => {
    return enrollmentRequestService.updateStatus(id, 'dropped');
  },
};

// ─── Payments Service ──────────────────────────────────

export const paymentService = {
  getAll: async () => {
    const data = await apiFetch('payments.php');
    return Array.isArray(data) ? data : (data.data || data.payments || []);
  },

  getById: async (id) => {
    const data = await apiFetch(`payments.php?id=${id}`);
    return data.data || data;
  },

  getByStudent: async (studentId) => {
    const data = await apiFetch(`payments.php?student_id=${studentId}`);
    return Array.isArray(data) ? data : (data.data || data.payments || []);
  },

  updateStatus: async (paymentId, status) => {
    return apiFetch('payments.php', {
      method: 'PUT',
      body: JSON.stringify({ id: paymentId, status }),
    });
  },

  updatePayment: async (paymentId, updateData) => {
    return apiFetch('payments.php', {
      method: 'PUT',
      body: JSON.stringify({ id: paymentId, ...updateData }),
    });
  },
};

// ─── Contact Messages Service ─────────────────────────

export const contactMessageService = {
  getAll: async (filters = {}) => {
    const params = new URLSearchParams();

    if (filters.status && filters.status !== 'all') {
      params.append('status', filters.status);
    }

    if (filters.search && String(filters.search).trim() !== '') {
      params.append('search', String(filters.search).trim());
    }

    const queryString = params.toString();
    const endpoint = queryString ? `contact-messages.php?${queryString}` : 'contact-messages.php';
    const data = await apiFetch(endpoint);
    return Array.isArray(data) ? data : (data.data || data.messages || []);
  },
};

export { API_BASE, UPLOADS_BASE };

import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { studentService } from '../services/backendApi';
import { courseService } from '../services/backendApi';
import '../styles/students.css';

export const Students = () => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [courses, setCourses] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [updateFormData, setUpdateFormData] = useState({
    name: '',
    email: '',
    contact: '',
    status: 'not-enrolled'
  });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [coursePrices, setCoursePrices] = useState({});
  const [addFormData, setAddFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });
  const { showToast } = useToast();

  useEffect(() => {
    fetchStudents();
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      console.log("📚 Fetching courses for students page...");
      const data = await courseService.getAll();
      console.log("📚 Courses fetched:", data);
      setCourses(data || []);
    } catch (err) {
      console.error("❌ Error fetching courses:", err);
      showToast('Error fetching courses', 'error');
    }
  };

  const fetchStudents = async (filterValue = filter) => {
    try {
      setLoading(true);
      console.log("👥 Fetching students with filter:", filterValue);
      const data = await studentService.getAll(filterValue);
      console.log("👥 Students fetched:", data);
      const normalizedData = Array.isArray(data) ? data : [];
      setStudents(normalizedData);
      applyFilters(normalizedData, filterValue, searchTerm);
    } catch (error) {
      console.error("❌ Error fetching students:", error);
      showToast('Error fetching students', 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (studentList, filterType, search = '') => {
    let filtered = studentList;

    // Apply enrollment filter
    if (filterType !== 'all') {
      filtered = filtered.filter(
        (s) => normalizeEnrollmentStatus(s.enrollment_status || s.enrollmentStatus) === filterType,
      );
    }

    // Apply search filter
    if (search && search.trim() !== '') {
      const searchLower = search.toLowerCase().trim();
      filtered = filtered.filter(s =>
        ((s.fullName || s.name) && (s.fullName || s.name).toLowerCase().includes(searchLower)) ||
        (s.email && s.email.toLowerCase().includes(searchLower))
      );
    }

    setFilteredStudents(filtered);
  };

  const handleFilterChange = (e) => {
    const newFilter = e.target.value;
    setFilter(newFilter);
    fetchStudents(newFilter);
  };

  const handleSearch = (e) => {
    const search = e.target.value;
    setSearchTerm(search);
    applyFilters(students, filter, search);
  };

  const handleManageStudent = (student) => {
    setSelectedStudent(student);
    setUpdateFormData({
      name: student.fullName || student.name || '',
      email: student.email || '',
      contact: student.phone || student.contact || '',
      status: normalizeEnrollmentStatus(student.enrollment_status || student.enrollmentStatus)
    });
    setSelectedCourses([]);
    setCoursePrices({});
    setIsManageModalOpen(true);
  };

  const handleSaveStudent = async () => {
    if (!selectedStudent) return;

    try {
      if (!updateFormData.name || !updateFormData.email) {
        showToast('Name and Email are required', 'warning');
        return;
      }

      await studentService.update(selectedStudent.id, {
        fullName: updateFormData.name,
        email: updateFormData.email,
        phone: updateFormData.contact,
        enrollmentStatus: updateFormData.status
      });

      if (selectedCourses.length > 0) {
        await studentService.enrollInCourses(selectedStudent.id, selectedCourses, coursePrices);
      }

      showToast('Student details updated successfully', 'success');
      setIsManageModalOpen(false);
      setSelectedStudent(null);
      setSelectedCourses([]);
      setCoursePrices({});
      fetchStudents(filter);
    } catch (error) {
      showToast('Error updating student details', 'error');
    }
  };

  const handleAddStudent = async () => {
    try {
      if (!addFormData.name || !addFormData.email) {
        showToast('Name and Email are required', 'warning');
        return;
      }
      await studentService.add(addFormData);
      showToast('Student added successfully', 'success');
      setIsAddModalOpen(false);
      setAddFormData({ name: '', email: '', phone: '', password: '' });
      fetchStudents();
    } catch (err) {
      showToast(err.message || 'Error adding student', 'error');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();

    return `${dd}/${mm}/${yyyy}`;
  };

  const getCourseNames = (courseIds) => {
    if (!courseIds) return 'N/A';

    const ids = Array.isArray(courseIds)
      ? courseIds
      : String(courseIds).split(',').map(id => id.trim());

    const names = ids.map(id => {
      const course = courses.find(c => c.id.toString() === id.toString());
      return course ? (course.title || course.name) : null;
    }).filter(name => name);

    if (names.length > 0) {
      return names.join(', ');
    }

    if (typeof courseIds === 'string' && courseIds.trim() !== '') {
      return courseIds;
    }

    return 'N/A';
  };

  const getEnrolledCourseIdsForDisplay = (student) => {
    if (!student || typeof student !== 'object') {
      return '';
    }

    return student.enrolled_course_ids || student.enrolledCourseIds || '';
  };

  const getStatusColor = (status) => {
    switch (normalizeEnrollmentStatus(status)) {
      case 'enrolled':
        return 'enrolled';
      case 'pending':
        return 'completed';
      default:
        return 'not-enrolled';
    }
  };

  const normalizeEnrollmentStatus = (status) => {
    const value = String(status || '').trim().toLowerCase();
    if (value === 'not enrolled') return 'not-enrolled';
    return value || 'not-enrolled';
  };

  const formatEnrollmentStatus = (status) => {
    const value = normalizeEnrollmentStatus(status);
    if (value === 'enrolled') return 'Enrolled';
    if (value === 'pending') return 'Pending';
    return 'Not Enrolled';
  };

  return (
    <div className="students-page">
      <h1>Student Management</h1>

      <div className="students-controls">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={handleSearch}
          className="search-input"
        />

        <select value={filter} onChange={handleFilterChange} className="filter-select">
          <option value="all">All</option>
          <option value="enrolled">Enrolled</option>
          <option value="not-enrolled">Not Enrolled</option>
          <option value="pending">Pending</option>
        </select>
        
        <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>Add Student</button>
      </div>

      {loading ? (
        <div className="loading-spinner">Loading students...</div>
      ) : (
        <div className="students-table-container">
          <table className="students-table">
            <thead>
              <tr>
                <th>Registration Date</th>
                <th>Name</th>
                <th>Email</th>
                <th>Contact</th>
                <th>Course</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length > 0 ? (
                filteredStudents.map(student => (
                  <tr key={student.id}>
                    <td>{formatDate(student.created_at || student.date)}</td>
                    <td>{student.fullName || student.name || 'N/A'}</td>
                    <td>{student.email || 'N/A'}</td>
                    <td>{student.phone || student.contact || 'N/A'}</td>
                    <td>{getCourseNames(getEnrolledCourseIdsForDisplay(student))}</td>
                    <td>
                      <span
                        className={`status-badge ${getStatusColor(student.enrollment_status || student.enrollmentStatus)}`}
                      >
                        {formatEnrollmentStatus(student.enrollment_status || student.enrollmentStatus)}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-small btn-primary"
                        onClick={() => handleManageStudent(student)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="text-center">No students found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Manage Student Modal */}
      <Modal
        isOpen={isManageModalOpen}
        title="Manage Student"
        onClose={() => {
          setIsManageModalOpen(false);
          setSelectedStudent(null);
          setSelectedCourses([]);
          setCoursePrices({});
        }}
        footer={
          <div className="modal-actions">
            <button
              className="btn btn-secondary"
              onClick={() => {
                setIsManageModalOpen(false);
                setSelectedStudent(null);
                setSelectedCourses([]);
                setCoursePrices({});
              }}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSaveStudent}
            >
              Save Changes
            </button>
          </div>
        }
      >
        {selectedStudent && (
          <div className="update-form">
            <div className="form-group">
              <label>Registration Date:</label>
              <div style={{ padding: '8px', background: '#f5f5f5', borderRadius: '4px', border: '1px solid #ddd' }}>
                 {formatDate(selectedStudent.created_at || selectedStudent.date)}
              </div>
            </div>

            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div>
                <label>Name:</label>
                <input
                  type="text"
                  value={updateFormData.name}
                  onChange={(e) => setUpdateFormData({ ...updateFormData, name: e.target.value })}
                  className="form-input"
                />
              </div>
              <div>
                <label>Email:</label>
                <input
                  type="email"
                  value={updateFormData.email}
                  onChange={(e) => setUpdateFormData({ ...updateFormData, email: e.target.value })}
                  className="form-input"
                />
              </div>
            </div>
            
            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div>
                <label>Contact:</label>
                <input
                  type="text"
                  value={updateFormData.contact}
                  onChange={(e) => setUpdateFormData({ ...updateFormData, contact: e.target.value })}
                  className="form-input"
                />
              </div>
              <div>
                <label>Enrollment Status:</label>
                <select
                  value={updateFormData.status}
                  onChange={(e) => setUpdateFormData({ ...updateFormData, status: e.target.value })}
                  className="form-input"
                >
                  <option value="not-enrolled">Not Enrolled</option>
                  <option value="enrolled">Enrolled</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
            </div>

            <hr style={{ margin: '20px 0', borderColor: '#eee' }} />

            <div className="form-group">
              <label style={{ fontSize: '1.1em', fontWeight: 'bold', marginBottom: '10px', display: 'block' }}>Course Enrollments</label>
              <div style={{ marginBottom: '15px' }}>
                <strong>Currently Enrolled/Pending: </strong>
                {getCourseNames(selectedStudent.courseInterested)}
              </div>
              
              <label>Assign New Courses (Select multiple):</label>
              <div className="course-checkboxes" style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid #ddd', padding: '10px', borderRadius: '4px' }}>
                {courses.length > 0 ? (
                  courses
                    .filter(c => {
                       const enrolled = selectedStudent.courseInterested ? (Array.isArray(selectedStudent.courseInterested) ? selectedStudent.courseInterested.map(String) : String(selectedStudent.courseInterested).split(',').map(s=>s.trim()).filter(Boolean)) : [];
                       return !enrolled.includes(String(c.id));
                    })
                    .map(course => (
                      <div key={course.id} style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', paddingBottom: '8px', borderBottom: '1px solid #eee' }}>
                        <label className="course-checkbox-label" style={{ flex: 1, margin: 0 }}>
                          <input
                            type="checkbox"
                            value={course.id}
                            checked={selectedCourses.some(id => String(id) === String(course.id))}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedCourses([...selectedCourses, String(course.id)]);
                                setCoursePrices(prev => ({ ...prev, [course.id]: course.fees }));
                              } else {
                                setSelectedCourses(selectedCourses.filter(id => String(id) !== String(course.id)));
                                const newPrices = { ...coursePrices };
                                delete newPrices[course.id];
                                setCoursePrices(newPrices);
                              }
                            }}
                          />
                          <span style={{ marginLeft: '8px' }}>{course.title || course.name}</span>
                        </label>
                        {selectedCourses.some(id => String(id) === String(course.id)) && (
                          <input
                            type="number"
                            placeholder="Custom Price"
                            value={coursePrices[course.id] !== undefined ? coursePrices[course.id] : course.fees}
                            onChange={(e) => setCoursePrices(prev => ({ ...prev, [course.id]: e.target.value }))}
                            style={{ width: '100px', padding: '4px 8px', marginLeft: '10px', border: '1px solid #ccc', borderRadius: '4px' }}
                          />
                        )}
                      </div>
                    ))
                ) : (
                  <p style={{ color: '#666', fontStyle: 'italic', margin: 0 }}>Loading courses...</p>
                )}
                {courses.filter(c => {
                   const enrolled = selectedStudent.courseInterested ? (Array.isArray(selectedStudent.courseInterested) ? selectedStudent.courseInterested.map(String) : String(selectedStudent.courseInterested).split(',').map(s=>s.trim()).filter(Boolean)) : [];
                   return !enrolled.includes(String(c.id));
                }).length === 0 && courses.length > 0 && (
                   <div style={{ fontStyle: 'italic', color: '#666' }}>Student is already enrolled in all available courses.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
      {/* Add Student Modal */}
      <Modal
        isOpen={isAddModalOpen}
        title="Add New Student"
        onClose={() => setIsAddModalOpen(false)}
        footer={
          <div className="modal-actions">
            <button className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleAddStudent}>Add Student</button>
          </div>
        }
      >
        <div className="update-form">
          <div className="form-group">
            <label>Name:</label>
            <input type="text" value={addFormData.name} onChange={(e) => setAddFormData({ ...addFormData, name: e.target.value })} className="form-input" />
          </div>
          <div className="form-group">
            <label>Email:</label>
            <input type="email" value={addFormData.email} onChange={(e) => setAddFormData({ ...addFormData, email: e.target.value })} className="form-input" />
          </div>
          <div className="form-group">
            <label>Contact:</label>
            <input type="text" value={addFormData.phone} onChange={(e) => setAddFormData({ ...addFormData, phone: e.target.value })} className="form-input" />
          </div>
          <div className="form-group">
            <label>Password (optional):</label>
            <input type="text" value={addFormData.password} onChange={(e) => setAddFormData({ ...addFormData, password: e.target.value })} className="form-input" placeholder="Default: 123456" />
          </div>
        </div>
      </Modal>

    </div>
  );
};
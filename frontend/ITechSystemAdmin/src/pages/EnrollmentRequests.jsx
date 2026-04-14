import React, { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { enrollmentRequestService } from '../services/backendApi';
import '../styles/enrollment-requests.css';

const normalizeEnrollmentStatus = (status) => {
  const value = String(status || '').trim().toLowerCase();
  if (value === 'rejected') return 'dropped';
  return value || 'pending';
};

const getStatusLabel = (status) => {
  const normalized = normalizeEnrollmentStatus(status);
  if (normalized === 'active') return 'Approved';
  if (normalized === 'completed') return 'Completed';
  if (normalized === 'dropped') return 'Rejected';
  return 'Pending';
};

const getStatusBadgeClass = (status) => {
  const normalized = normalizeEnrollmentStatus(status);
  if (normalized === 'active' || normalized === 'completed') return 'badge-success';
  if (normalized === 'dropped') return 'badge-danger';
  return 'badge-warning';
};

const getAvailableActions = (status) => {
  const normalized = normalizeEnrollmentStatus(status);
  if (normalized === 'pending') {
    return ['approve', 'reject'];
  }
  if (normalized === 'active') {
    return ['reject'];
  }
  if (normalized === 'dropped') {
    return ['approve'];
  }
  return [];
};

const formatDateTime = (dateTime) => {
  if (!dateTime) return '-';
  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) return dateTime;
  return date.toLocaleString('en-IN');
};

const formatCurrency = (amount) => {
  const value = Number(amount || 0);
  return `INR ${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

const getRequestFees = (request) => {
  if (!request || typeof request !== 'object') {
    return 0;
  }

  const parsedFees = Number(
    request.total_fees
    ?? request.default_fees
    ?? request.fees
    ?? 0
  );

  return Number.isFinite(parsedFees) ? parsedFees : 0;
};

export const EnrollmentRequests = () => {
  const [requests, setRequests] = useState([]);
  const [filteredRequests, setFilteredRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [confirmState, setConfirmState] = useState({ isOpen: false, type: '', request: null });
  const { showToast } = useToast();

  useEffect(() => {
    fetchEnrollmentRequests();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [requests, statusFilter, searchTerm]);

  const fetchEnrollmentRequests = async () => {
    try {
      setLoading(true);
      const data = await enrollmentRequestService.getAll();
      setRequests(Array.isArray(data) ? data : []);
    } catch (error) {
      showToast(error.message || 'Error fetching enrollment requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let next = [...requests];

    if (statusFilter !== 'all') {
      next = next.filter((request) => normalizeEnrollmentStatus(request.enrollment_status) === statusFilter);
    }

    if (searchTerm.trim() !== '') {
      const searchValue = searchTerm.toLowerCase().trim();
      next = next.filter((request) => {
        const studentName = String(request.student_name || '').toLowerCase();
        const studentEmail = String(request.email || '').toLowerCase();
        const courseTitle = String(request.course_title || '').toLowerCase();
        return (
          studentName.includes(searchValue)
          || studentEmail.includes(searchValue)
          || courseTitle.includes(searchValue)
        );
      });
    }

    setFilteredRequests(next);
  };

  const openConfirm = (type, request) => {
    setConfirmState({ isOpen: true, type, request });
  };

  const closeConfirm = () => {
    setConfirmState({ isOpen: false, type: '', request: null });
  };

  const handleConfirmAction = async () => {
    const request = confirmState.request;
    if (!request) {
      closeConfirm();
      return;
    }

    const requestId = Number(request.id);
    if (!requestId) {
      showToast('Invalid enrollment request', 'error');
      closeConfirm();
      return;
    }

    try {
      setProcessingId(requestId);
      if (confirmState.type === 'approve') {
        const totalFees = getRequestFees(request);
        await enrollmentRequestService.approve(requestId, totalFees);
        showToast('Enrollment request approved', 'success');
      } else {
        await enrollmentRequestService.reject(requestId);
        showToast('Enrollment request rejected', 'success');
      }

      closeConfirm();
      await fetchEnrollmentRequests();
    } catch (error) {
      showToast(error.message || 'Failed to update request', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="enrollment-requests-page">
      <div className="page-header">
        <h1>Enrollment Requests</h1>
      </div>

      <div className="filters-container">
        <div className="filter-group">
          <label>Status:</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="active">Approved</option>
            <option value="completed">Completed</option>
            <option value="dropped">Rejected</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Search:</label>
          <input
            type="text"
            placeholder="Search by student or course"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading enrollment requests...</div>
      ) : filteredRequests.length === 0 ? (
        <div className="empty-state">
          <p>No enrollment requests found</p>
        </div>
      ) : (
        <div className="requests-table">
          <table>
            <thead>
              <tr>
                <th>Requested On</th>
                <th>Student</th>
                <th>Course</th>
                <th>Status</th>
                <th>Fees</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((request) => {
                const requestStatus = normalizeEnrollmentStatus(request.enrollment_status);
                const availableActions = getAvailableActions(requestStatus);
                const isProcessing = processingId === Number(request.id);

                return (
                  <tr key={request.id}>
                    <td>{formatDateTime(request.created_at)}</td>
                    <td>
                      <div className="student-info">
                        <div className="student-name">{request.student_name || '-'}</div>
                        <div className="student-email">{request.email || '-'}</div>
                      </div>
                    </td>
                    <td>{request.course_title || '-'}</td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(requestStatus)}`}>
                        {getStatusLabel(requestStatus)}
                      </span>
                    </td>
                    <td>{formatCurrency(getRequestFees(request))}</td>
                    <td className="actions-cell">
                      {availableActions.length === 0 ? (
                        <span className="no-actions">-</span>
                      ) : (
                        availableActions.map((action) => (
                          <button
                            key={`${request.id}-${action}`}
                            type="button"
                            className={`btn btn-sm ${action === 'approve' ? 'btn-primary' : 'btn-danger'}`}
                            disabled={isProcessing}
                            onClick={() => openConfirm(action, request)}
                          >
                            {action === 'approve' ? 'Approve' : 'Reject'}
                          </button>
                        ))
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmState.isOpen}
        title={confirmState.type === 'approve' ? 'Approve Enrollment Request' : 'Reject Enrollment Request'}
        message={
          confirmState.type === 'approve'
            ? `Approve enrollment for ${confirmState.request?.student_name || 'this student'} in ${confirmState.request?.course_title || 'this course'}?`
            : `Reject enrollment for ${confirmState.request?.student_name || 'this student'} in ${confirmState.request?.course_title || 'this course'}?`
        }
        confirmText={confirmState.type === 'approve' ? 'Approve' : 'Reject'}
        isDangerous={confirmState.type !== 'approve'}
        onConfirm={handleConfirmAction}
        onCancel={closeConfirm}
      />
    </div>
  );
};

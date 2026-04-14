import React, { useState, useEffect } from 'react';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { paymentService, studentService } from '../services/backendApi';
import '../styles/payments.css';

export const Payments = () => {
  const [payments, setPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState([]);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [updateData, setUpdateData] = useState({
    status: 'pending',
    paid_amount: 0,
    total_fees: 0
  });
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const { showToast } = useToast();

  const getPaymentStatusCode = (payment) =>
    String(payment?.payment_status || payment?.status || 'pending').toLowerCase();

  const getPaymentStatusLabel = (payment) => {
    const status = getPaymentStatusCode(payment);
    if (status === 'completed' || status === 'success') return 'Completed';
    if (status === 'partial') return 'Partial';
    if (status === 'failed' || status === 'rejected') return 'Failed';
    return 'Pending';
  };

  const getPaymentAmount = (payment) =>
    payment?.total_fees ?? payment?.total_amount ?? payment?.amount ?? 0;

  useEffect(() => {
    const init = async () => {
      await fetchPayments();
      await fetchStudents();
    };
    init();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [payments, filterStatus, searchTerm]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      console.log("💳 Fetching payments...");
      const data = await paymentService.getAll();
      console.log("💳 Payments fetched:", data);
      setPayments(data || []);
    } catch (error) {
      console.error("❌ Error fetching payments:", error);
      showToast('Error fetching payments', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      console.log("👥 Fetching students...");
      const data = await studentService.getAll('All');
      console.log("👥 Students fetched:", data);
      setStudents(data || []);
    } catch (error) {
      console.error("❌ Error fetching students:", error);
    }
  };

  const applyFilters = () => {
    let filtered = payments;

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter((p) => getPaymentStatusCode(p) === filterStatus);
    }

    // Search filter
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(p => {
        const student = getStudentName(p);
        return (
          student.toLowerCase().includes(searchLower) ||
          (p.student_name || '').toLowerCase().includes(searchLower) ||
          (p.transaction_id || '').toLowerCase().includes(searchLower) ||
          (p.reference || '').toLowerCase().includes(searchLower)
        );
      });
    }

    setFilteredPayments(filtered);
  };

  const getStudentName = (payment) => {
    if (payment?.student_name) {
      return payment.student_name;
    }

    const studentId = payment?.student_id || payment?.studentId;
    const student = students.find(s => s.id?.toString() === studentId?.toString());
    return student?.fullName || student?.name || `Student #${studentId}`;
  };

  const getStudentEmail = (payment) => {
    if (payment?.email) {
      return payment.email;
    }

    const studentId = payment?.student_id || payment?.studentId;
    const student = students.find(s => s.id?.toString() === studentId?.toString());
    return student?.email || '-';
  };

  const handleViewDetails = (payment) => {
    setSelectedPayment(payment);
    setIsDetailModalOpen(true);
  };

  const handleUpdateClick = (payment) => {
    setSelectedPayment(payment);
    setUpdateData({
      status: getPaymentStatusCode(payment),
      paid_amount: payment.paid_amount || 0,
      total_fees: getPaymentAmount(payment) || 0,
    });
    setIsUpdateModalOpen(true);
  };

  const handleUpdatePayment = async () => {
    try {
      console.log("📝 Updating payment...");
      await paymentService.updatePayment(selectedPayment.id, updateData);
      showToast('Payment updated successfully', 'success');
      setIsUpdateModalOpen(false);
      await fetchPayments();
    } catch (error) {
      console.error("❌ Error updating payment:", error);
      showToast(error.message || 'Error updating payment', 'error');
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'completed':
      case 'success':
        return 'badge-success';
      case 'pending':
      case 'partial':
        return 'badge-warning';
      case 'failed':
      case 'rejected':
        return 'badge-danger';
      default:
        return 'badge-secondary';
    }
  };

  const formatCurrency = (amount) => {
    return `₹${parseFloat(amount || 0).toFixed(2)}`;
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-IN');
  };

  return (
    <div className="payments-page">
      <div className="page-header">
        <h1>Payment Management</h1>
      </div>

      <div className="filters-container">
        <div className="filter-group">
          <label>Status:</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Search:</label>
          <input
            type="text"
            placeholder="Search by student name or transaction ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading payments...</div>
      ) : filteredPayments.length === 0 ? (
        <div className="empty-state">
          <p>No payments found</p>
        </div>
      ) : (
        <div className="payments-table">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Amount</th>
                <th>Transaction ID</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map(payment => (
                <tr key={payment.id}>
                  <td>
                    <div className="student-info">
                      <div className="student-name">{getStudentName(payment)}</div>
                      <div className="student-email">{getStudentEmail(payment)}</div>
                    </div>
                  </td>
                  <td className="amount">{formatCurrency(getPaymentAmount(payment))}</td>
                  <td className="transaction-id">{payment.transaction_id || payment.reference || '-'}</td>
                  <td>
                    <span className={`badge ${getStatusBadgeColor(getPaymentStatusCode(payment))}`}>
                      {getPaymentStatusLabel(payment)}
                    </span>
                  </td>
                  <td>{formatDate(payment.payment_date || payment.created_at || payment.date)}</td>
                  <td className="actions-cell">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleViewDetails(payment)}
                    >
                      Details
                    </button>
                    <button
                      className="btn btn-sm btn-info"
                      onClick={() => handleUpdateClick(payment)}
                    >
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Details Modal */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Payment Details"
      >
        {selectedPayment && (
          <div className="payment-details">
            <div className="detail-row">
              <span className="label">Transaction ID:</span>
              <span className="value">{selectedPayment.transaction_id || selectedPayment.reference || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Student:</span>
              <span className="value">{getStudentName(selectedPayment)}</span>
            </div>
            <div className="detail-row">
              <span className="label">Email:</span>
              <span className="value">{getStudentEmail(selectedPayment)}</span>
            </div>
            <div className="detail-row">
              <span className="label">Amount:</span>
              <span className="value font-bold">{formatCurrency(getPaymentAmount(selectedPayment))}</span>
            </div>
            <div className="detail-row">
              <span className="label">Status:</span>
              <span className={`badge ${getStatusBadgeColor(getPaymentStatusCode(selectedPayment))}`}>
                {getPaymentStatusLabel(selectedPayment)}
              </span>
            </div>
            <div className="detail-row">
              <span className="label">Paid Amount:</span>
              <span className="value font-bold text-green-600">{formatCurrency(selectedPayment.paid_amount || 0)}</span>
            </div>
            <div className="detail-row">
              <span className="label">Remaining:</span>
              <span className="value font-bold text-orange-600">{formatCurrency(Math.max((getPaymentAmount(selectedPayment) || 0) - (selectedPayment.paid_amount || 0), 0))}</span>
            </div>
            <div className="detail-row">
              <span className="label">Payment Method:</span>
              <span className="value">{selectedPayment.payment_method || selectedPayment.method || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Date:</span>
              <span className="value">{formatDate(selectedPayment.payment_date || selectedPayment.created_at || selectedPayment.date)}</span>
            </div>
            {selectedPayment.notes && (
              <div className="detail-row">
                <span className="label">Notes:</span>
                <span className="value">{selectedPayment.notes}</span>
              </div>
            )}
            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setIsDetailModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Update Payment Modal */}
      <Modal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
        title="Update Payment"
      >
        {selectedPayment && (
          <div className="status-change-form">
            <div className="form-group">
              <label>Payment ID: {selectedPayment.id}</label>
            </div>
            <div className="form-group">
              <label>Total Fees:</label>
              <input 
                type="number" 
                value={updateData.total_fees} 
                onChange={(e) => setUpdateData({ ...updateData, total_fees: parseFloat(e.target.value) || 0 })}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label>Amount Paid:</label>
              <input 
                type="number" 
                value={updateData.paid_amount} 
                onChange={(e) => setUpdateData({ ...updateData, paid_amount: parseFloat(e.target.value) || 0 })}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label>Status (Optional manually override):</label>
              <select value={updateData.status} onChange={(e) => setUpdateData({ ...updateData, status: e.target.value })}>
                <option value="pending">Pending</option>
                <option value="partial">Partial</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
              <small style={{display:'block', marginTop:'5px', color:'#666'}}>Status will auto-calculate if you leave as is.</small>
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={handleUpdatePayment}>
                Update Payment
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => setIsUpdateModalOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

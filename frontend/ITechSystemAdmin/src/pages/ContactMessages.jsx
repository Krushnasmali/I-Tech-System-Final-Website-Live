import React, { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { contactMessageService } from '../services/backendApi';
import '../styles/contact-messages.css';

export const ContactMessages = () => {
  const [messages, setMessages] = useState([]);
  const [filteredMessages, setFilteredMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    fetchMessages();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [messages, filterStatus, searchTerm]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const data = await contactMessageService.getAll();
      setMessages(data || []);
    } catch (error) {
      showToast(error.message || 'Error fetching contact messages', 'error');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = messages;

    if (filterStatus !== 'all') {
      filtered = filtered.filter((message) => String(message.status || '').toLowerCase() === filterStatus);
    }

    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter((message) => {
        const fullName = String(message.full_name || message.name || '').toLowerCase();
        const email = String(message.email || '').toLowerCase();
        const subject = String(message.subject || '').toLowerCase();
        const body = String(message.message || '').toLowerCase();

        return (
          fullName.includes(searchLower)
          || email.includes(searchLower)
          || subject.includes(searchLower)
          || body.includes(searchLower)
        );
      });
    }

    setFilteredMessages(filtered);
  };

  const handleViewDetails = (message) => {
    setSelectedMessage(message);
    setIsDetailModalOpen(true);
  };

  const getStatusBadgeColor = (status) => {
    switch (String(status || '').toLowerCase()) {
      case 'replied':
        return 'badge-success';
      case 'read':
        return 'badge-info';
      case 'new':
      default:
        return 'badge-warning';
    }
  };

  const getStatusLabel = (status) => {
    const normalized = String(status || '').toLowerCase();
    if (normalized === 'replied') return 'Replied';
    if (normalized === 'read') return 'Read';
    return 'New';
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('en-IN');
  };

  const truncateMessage = (message, maxLength = 80) => {
    const value = String(message || '');
    if (value.length <= maxLength) {
      return value;
    }
    return `${value.slice(0, maxLength)}...`;
  };

  return (
    <div className="contact-messages-page">
      <div className="page-header">
        <h1>Contact Messages</h1>
      </div>

      <div className="filters-container">
        <div className="filter-group">
          <label>Status:</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="replied">Replied</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Search:</label>
          <input
            type="text"
            placeholder="Search by name, email, subject, or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading contact messages...</div>
      ) : filteredMessages.length === 0 ? (
        <div className="empty-state">
          <p>No contact messages found</p>
        </div>
      ) : (
        <div className="contact-messages-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Subject</th>
                <th>Message</th>
                <th>Student</th>
                <th>Status</th>
                <th>Received</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMessages.map((message) => (
                <tr key={message.id}>
                  <td className="sender-name">{message.full_name || '-'}</td>
                  <td>{message.email || '-'}</td>
                  <td className="subject-cell">{message.subject || '-'}</td>
                  <td className="message-cell">{truncateMessage(message.message)}</td>
                  <td>{message.student_name || '-'}</td>
                  <td>
                    <span className={`badge ${getStatusBadgeColor(message.status)}`}>
                      {getStatusLabel(message.status)}
                    </span>
                  </td>
                  <td>{formatDate(message.created_at)}</td>
                  <td className="actions-cell">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleViewDetails(message)}
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Contact Message Details"
      >
        {selectedMessage && (
          <div className="contact-message-details">
            <div className="detail-row">
              <span className="label">Name:</span>
              <span className="value">{selectedMessage.full_name || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Email:</span>
              <span className="value">{selectedMessage.email || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Phone:</span>
              <span className="value">{selectedMessage.phone || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Subject:</span>
              <span className="value">{selectedMessage.subject || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Student Account:</span>
              <span className="value">{selectedMessage.student_name || '-'}</span>
            </div>
            <div className="detail-row">
              <span className="label">Status:</span>
              <span className={`badge ${getStatusBadgeColor(selectedMessage.status)}`}>
                {getStatusLabel(selectedMessage.status)}
              </span>
            </div>
            <div className="detail-row">
              <span className="label">Received:</span>
              <span className="value">{formatDate(selectedMessage.created_at)}</span>
            </div>
            <div className="detail-row detail-message-row">
              <span className="label">Message:</span>
              <p className="value message-content">{selectedMessage.message || '-'}</p>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setIsDetailModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

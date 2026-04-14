import React, { useState, useEffect } from 'react';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { courseTopicService, courseService } from '../services/backendApi';
import '../styles/course-topics.css';

export const CourseTopics = () => {
  const [topics, setTopics] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [isReordering, setIsReordering] = useState(false);
  const [draggingTopicId, setDraggingTopicId] = useState(null);
  const [dragOverTopicId, setDragOverTopicId] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [formData, setFormData] = useState({
    course_id: '',
    title: '',
    description: '',
    order: ''
  });
  const { showToast } = useToast();

  const getTopicOrderValue = (topic) => Number(topic.order ?? topic.topic_order ?? topic.sequence ?? 0);

  const getNextTopicOrder = (topicList = topics) => {
    if (!Array.isArray(topicList) || topicList.length === 0) {
      return 1;
    }

    const maxOrder = topicList.reduce((maxValue, topic) => {
      const orderValue = getTopicOrderValue(topic);
      return orderValue > maxValue ? orderValue : maxValue;
    }, 0);

    return maxOrder + 1;
  };

  const sortTopicsByOrder = (topicList) => {
    return [...topicList].sort((a, b) => {
      const orderDiff = getTopicOrderValue(a) - getTopicOrderValue(b);
      if (orderDiff !== 0) {
        return orderDiff;
      }
      return Number(a.id ?? 0) - Number(b.id ?? 0);
    });
  };

  useEffect(() => {
    const init = async () => {
      const courseList = await fetchCourses();
      if (courseList.length > 0) {
        const defaultCourseId = String(courseList[0].id);
        setSelectedCourseId(defaultCourseId);
        await fetchTopics(defaultCourseId);
      } else {
        setTopics([]);
        setLoading(false);
      }
    };
    init();
  }, []);

  const fetchCourses = async () => {
    try {
      console.log("📚 Fetching courses...");
      const data = await courseService.getAll();
      console.log("📚 Courses fetched:", data);
      const normalizedCourses = Array.isArray(data) ? data : [];
      setCourses(normalizedCourses);
      return normalizedCourses;
    } catch (error) {
      console.error("❌ Error fetching courses:", error);
      showToast('Error fetching courses', 'error');
      return [];
    }
  };

  const fetchTopics = async (courseId = selectedCourseId) => {
    if (!courseId) {
      setTopics([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log("📖 Fetching course topics for:", courseId);
      const data = await courseTopicService.getByCourse(courseId);
      console.log("📖 Topics fetched:", data);
      const normalizedTopics = Array.isArray(data) ? data : [];
      setTopics(sortTopicsByOrder(normalizedTopics));
    } catch (error) {
      console.error("❌ Error fetching topics:", error);
      showToast('Error fetching topics', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCourseFilterChange = async (e) => {
    const courseId = e.target.value;
    setSelectedCourseId(courseId);
    setDraggingTopicId(null);
    setDragOverTopicId(null);
    await fetchTopics(courseId);
  };

  const handleAddClick = () => {
    const defaultOrder = getNextTopicOrder();

    setFormData({
      course_id: selectedCourseId || '',
      title: '',
      description: '',
      order: String(defaultOrder)
    });
    setSelectedTopic(null);
    setIsAddModalOpen(true);
  };

  const handleEditClick = (topic) => {
    setSelectedTopic(topic);
    setFormData({
      course_id: topic.course_id || topic.courseId || '',
      title: topic.title || topic.topic_title || '',
      description: topic.description || topic.topic_description || '',
      order: topic.order ?? topic.topic_order ?? topic.sequence ?? ''
    });
    setIsEditModalOpen(true);
  };

  const handleSave = async () => {
    if (!formData.course_id || !formData.title.trim()) {
      showToast('Course and title are required', 'error');
      return;
    }

    try {
      console.log("💾 Saving topic...");

      const defaultOrder = getNextTopicOrder();
      const parsedOrder = Number(formData.order);
      const finalOrder = Number.isFinite(parsedOrder) && parsedOrder > 0
        ? parsedOrder
        : defaultOrder;

      const saveData = {
        course_id: formData.course_id,
        title: formData.title,
        description: formData.description,
        order: finalOrder
      };

      if (selectedTopic) {
        await courseTopicService.update(selectedTopic.id, saveData);
        showToast('Topic updated successfully', 'success');
      } else {
        await courseTopicService.add(saveData);
        showToast('Topic added successfully', 'success');
      }
      setIsAddModalOpen(false);
      setIsEditModalOpen(false);
      setSelectedTopic(null);
      await fetchTopics(formData.course_id || selectedCourseId);
    } catch (error) {
      console.error("❌ Error saving topic:", error);
      showToast(error.message || 'Error saving topic', 'error');
    }
  };

  const handleDeleteClick = (topic) => {
    setSelectedTopic(topic);
    setIsDeleteConfirmOpen(true);
  };

  const handleDelete = async () => {
    try {
      console.log("🗑️ Deleting topic:", selectedTopic.id);
      await courseTopicService.delete(selectedTopic);
      showToast('Topic deleted successfully', 'success');
      setIsDeleteConfirmOpen(false);
      setSelectedTopic(null);
      await fetchTopics(selectedCourseId);
    } catch (error) {
      console.error("❌ Error deleting topic:", error);
      showToast(error.message || 'Error deleting topic', 'error');
    }
  };

  const handleDragStart = (event, topicId) => {
    if (isReordering) {
      event.preventDefault();
      return;
    }

    setDraggingTopicId(topicId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(topicId));
  };

  const handleDragOver = (event, topicId) => {
    event.preventDefault();
    if (isReordering) {
      return;
    }

    event.dataTransfer.dropEffect = 'move';
    if (dragOverTopicId !== topicId) {
      setDragOverTopicId(topicId);
    }
  };

  const handleDragEnd = () => {
    setDraggingTopicId(null);
    setDragOverTopicId(null);
  };

  const persistTopicOrder = async (reorderedTopics) => {
    const changedTopics = reorderedTopics
      .map((topic, index) => ({ topic, newOrder: index + 1 }))
      .filter(({ topic, newOrder }) => getTopicOrderValue(topic) !== newOrder);

    if (changedTopics.length === 0) {
      return;
    }

    for (const { topic, newOrder } of changedTopics) {
      await courseTopicService.update(topic.id, {
        course_id: topic.course_id || topic.courseId || selectedCourseId,
        title: topic.title || topic.topic_title || '',
        description: topic.description || topic.topic_description || '',
        order: newOrder,
      });
    }
  };

  const handleDrop = async (event, targetTopicId) => {
    event.preventDefault();

    if (isReordering) {
      return;
    }

    const draggedTopicId = Number(
      draggingTopicId || event.dataTransfer.getData('text/plain') || 0,
    );

    if (!draggedTopicId || draggedTopicId === Number(targetTopicId)) {
      handleDragEnd();
      return;
    }

    const orderedTopics = sortTopicsByOrder(topics);
    const fromIndex = orderedTopics.findIndex((topic) => Number(topic.id) === draggedTopicId);
    const toIndex = orderedTopics.findIndex((topic) => Number(topic.id) === Number(targetTopicId));

    if (fromIndex < 0 || toIndex < 0) {
      handleDragEnd();
      return;
    }

    const reorderedTopics = [...orderedTopics];
    const [movedTopic] = reorderedTopics.splice(fromIndex, 1);
    reorderedTopics.splice(toIndex, 0, movedTopic);

    const optimisticTopics = reorderedTopics.map((topic, index) => ({
      ...topic,
      order: index + 1,
      topic_order: index + 1,
    }));

    setTopics(optimisticTopics);
    setIsReordering(true);
    setDragOverTopicId(null);

    try {
      await persistTopicOrder(reorderedTopics);
      showToast('Topic order updated successfully', 'success');
      await fetchTopics(selectedCourseId);
    } catch (error) {
      console.error('❌ Error reordering topics:', error);
      showToast(error.message || 'Error updating topic order', 'error');
      await fetchTopics(selectedCourseId);
    } finally {
      setIsReordering(false);
      setDraggingTopicId(null);
      setDragOverTopicId(null);
    }
  };

  return (
    <div className="course-topics-page">
      <div className="page-header">
        <h1>Course Topics</h1>
        <button className="btn btn-primary" onClick={handleAddClick} disabled={!selectedCourseId || isReordering}>
          + Add Topic
        </button>
      </div>

      <div className="topics-toolbar">
        <div className="topics-filter-group">
          <label htmlFor="course-filter">Selected Course</label>
          <select
            id="course-filter"
            value={selectedCourseId}
            onChange={handleCourseFilterChange}
            disabled={courses.length === 0 || isReordering}
          >
            {courses.length === 0 ? (
              <option value="">No courses available</option>
            ) : (
              courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="topics-meta">{isReordering ? 'Saving order...' : `${topics.length} topic(s)`}</div>
      </div>

      {loading ? (
        <div className="loading">Loading topics...</div>
      ) : courses.length === 0 ? (
        <div className="empty-state">
          <p>No courses found. Add courses first, then manage topics.</p>
        </div>
      ) : topics.length === 0 ? (
        <div className="empty-state">
          <p>No topics added for this course yet</p>
        </div>
      ) : (
        <div className="topics-table">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Title</th>
                <th>Description</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {topics.map(topic => {
                const isDragging = Number(draggingTopicId) === Number(topic.id);
                const isDragOver = Number(dragOverTopicId) === Number(topic.id) && !isDragging;

                return (
                  <tr
                    key={topic.id}
                    className={`${isDragging ? 'dragging-row' : ''} ${isDragOver ? 'drag-over-row' : ''}`.trim()}
                    onDragOver={(event) => handleDragOver(event, topic.id)}
                    onDrop={(event) => handleDrop(event, topic.id)}
                  >
                    <td className="order-cell">
                      <button
                        type="button"
                        className="drag-handle-btn"
                        title="Hold and drag to reorder"
                        draggable={!isReordering}
                        onDragStart={(event) => handleDragStart(event, topic.id)}
                        onDragEnd={handleDragEnd}
                        disabled={isReordering}
                      >
                        ::
                      </button>
                      <span className="order-value">{topic.order ?? topic.topic_order ?? topic.sequence ?? '-'}</span>
                    </td>
                  <td>{topic.title || topic.topic_title || '-'}</td>
                  <td className="description-cell">{topic.description || topic.topic_description || '-'}</td>
                  <td className="actions-cell">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => handleEditClick(topic)}
                      disabled={isReordering}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDeleteClick(topic)}
                      disabled={isReordering}
                    >
                      Delete
                    </button>
                  </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isAddModalOpen || isEditModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setIsEditModalOpen(false);
        }}
        title={selectedTopic ? 'Edit Topic' : 'Add Topic'}
      >
        <div className="form-group">
          <label>Course *</label>
          <select
            name="course_id"
            value={formData.course_id}
            onChange={handleInputChange}
            disabled={!selectedTopic && Boolean(selectedCourseId)}
          >
            <option value="">Select a course</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Topic Title *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="Enter topic title"
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Enter topic description"
            rows={3}
          />
        </div>

        {!selectedTopic && (
          <div className="form-group">
            <label>Order/Sequence</label>
            <input
              type="number"
              name="order"
              value={formData.order}
              onChange={handleInputChange}
              placeholder="e.g., 1"
            />
          </div>
        )}

        <div className="modal-actions">
          <button className="btn btn-primary" onClick={handleSave}>
            {selectedTopic ? 'Update' : 'Add'} Topic
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setIsAddModalOpen(false);
              setIsEditModalOpen(false);
            }}
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteConfirmOpen(false)}
        title="Delete Topic"
        message={`Are you sure you want to delete "${selectedTopic?.title || selectedTopic?.topic_title || 'this topic'}"?`}
      />
    </div>
  );
};

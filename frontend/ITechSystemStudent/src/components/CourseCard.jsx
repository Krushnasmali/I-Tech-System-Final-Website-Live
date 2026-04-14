import React from 'react';
import { motion } from 'framer-motion';
import { Clock, IndianRupee } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

// Import a default fallback image
import defaultImage from '../assets/hero.png';

const CourseCard = ({ course }) => {
  const { student } = useAuth();

  // Get the image path from course data or use default
  const getCourseImage = () => {
    if (course.image_url) {
      return course.image_url;
    }

    if (course.image) {
      // If it's already a full URL or a local asset path starting with /src/
      if (course.image.startsWith('http') || course.image.startsWith('/src/')) {
        return course.image;
      }
      return getImageUrl(course.image);
    }
    return defaultImage;
  };

  const courseTitle = course.title || course.name || 'Course';
  const courseFees = course.fees || course.price || '0';

  let enrollmentStatus = null;
  if (student && student.enrolledCourses) {
    const enrolledRecord = student.enrolledCourses.find(c => String(c.course_id || c.id) === String(course.id));
    if (enrolledRecord) {
      enrollmentStatus = (enrolledRecord.enrollment_status || enrolledRecord.enrollmentStatus || '').toLowerCase();
    }
  }

  return (
    <motion.div 
      className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 relative"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
    >
      {enrollmentStatus === 'pending' && (
        <div className="absolute top-3 right-3 bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1 rounded-full shadow-sm z-10">
          Pending Request
        </div>
      )}
      
      {/* Image container with 16:9 ratio (1280x720) and background color */}
      <div className="w-full relative bg-gray-100 overflow-hidden">
        <div className="w-full aspect-video">
          <img 
            src={getCourseImage()} 
            alt={courseTitle} 
            className="w-full h-full object-cover"
          />
        </div>
      </div>
      
      <div className="p-6">
        <h3 className="text-xl font-bold text-text mb-2 truncate">{courseTitle}</h3>
        <p className="text-sm text-text/80 mb-4 line-clamp-2">{course.description}</p>
        
        <div className="flex justify-between mb-6">
          <div className="flex items-center text-sm font-medium text-text bg-base px-3 py-1 rounded-full border border-nav/20">
            <Clock size={16} className="text-primary mr-2" />
            {course.duration}
          </div>
          <div className="flex items-center text-sm font-medium text-text bg-base px-3 py-1 rounded-full border border-nav/20">
            <IndianRupee size={16} className="text-primary mr-1" />
            {courseFees}
          </div>
        </div>
        
        <Link 
          to={`/course/${course.id}`}
          className="block w-full text-center bg-primary text-white hover:bg-primary-hover font-bold rounded-xl py-3 transition-colors duration-300 shadow-md"
        >
          View Details
        </Link>
      </div>
    </motion.div>
  );
};

export default CourseCard;
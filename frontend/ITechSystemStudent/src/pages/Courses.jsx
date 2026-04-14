import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getCourses } from '../services/api';
import CourseCard from '../components/CourseCard';
import { Search } from 'lucide-react';

const Courses = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const data = await getCourses();
        setCourses(data);
      } catch {
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const filteredCourses = courses.filter(course =>
    (course.title || course.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (course.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-base min-h-screen pb-16">
      <div className="bg-nav py-20 text-center mb-16 relative overflow-hidden">
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h1 
            className="text-4xl md:text-5xl font-extrabold text-text mb-4"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            Our Training Programs
          </motion.h1>
          <motion.p 
            className="text-xl text-text/80 max-w-2xl mx-auto mb-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            Explore our comprehensive list of courses designed to make you industry-ready.
          </motion.p>
          
          <div className="max-w-2xl mx-auto relative bg-white rounded-full shadow-xl flex items-center p-2 overflow-hidden">
            <Search className="text-gray-400 ml-4 mr-2" size={24} />
            <input
              type="text"
              placeholder="Search for courses, technologies, or skills..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent p-2 text-text outline-none placeholder-text/50 text-lg"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-200"></div>
                <div className="p-6 space-y-3">
                  <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-10 bg-gray-200 rounded mt-4"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredCourses.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {filteredCourses.map(course => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="text-text/30 mb-4 flex justify-center"><Search size={64} /></div>
            <h3 className="text-2xl font-bold text-text mb-2">No courses found</h3>
            <p className="text-text/70">Try adjusting your search terms or browse our full catalog.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Courses;

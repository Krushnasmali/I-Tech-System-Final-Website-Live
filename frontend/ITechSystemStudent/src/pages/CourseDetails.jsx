import React, { useState, useEffect } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { getCourseById, getCourses, getImageUrl } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, IndianRupee, CheckCircle, Navigation, Award, BookOpen, Layers, ListChecks } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkBreaks from 'remark-breaks';

const getPlainTextFromMarkdown = (value) => {
  return String(value || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#~|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const parseCourseFaqs = (value) => {
  const normalizeFaq = (item) => {
    if (!item) return null;
    const question = String(item.question || item.q || '').trim();
    const answer = String(item.answer || item.a || '').trim();
    if (!question || !answer) return null;
    return { question, answer };
  };

  if (Array.isArray(value)) {
    return value.map(normalizeFaq).filter(Boolean);
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return [];
  }

  const raw = value.trim();

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(normalizeFaq).filter(Boolean);
    }
  } catch {
    // Keep plain-text parsing fallback.
  }

  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const delimiterParsed = lines
    .map((line) => {
      const [questionPart, ...answerParts] = line.split('|');
      if (!questionPart || answerParts.length === 0) return null;
      return normalizeFaq({ question: questionPart, answer: answerParts.join('|') });
    })
    .filter(Boolean);

  if (delimiterParsed.length > 0) {
    return delimiterParsed;
  }

  const pairParsed = [];
  for (let i = 0; i < lines.length; i += 2) {
    const question = lines[i] || '';
    const answer = lines[i + 1] || '';
    const normalized = normalizeFaq({ question, answer });
    if (normalized) {
      pairParsed.push(normalized);
    }
  }

  return pairParsed;
};

const normalizeOverviewDescription = (value) => {
  const raw = String(value || '').trim();
  if (!raw) {
    return '';
  }

  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) {
    return raw;
  }

  const hasMarkdownSyntax = lines.some((line) => /^(?:[-*+]\s+|\d+\.\s+|#|>|\|)/.test(line));
  if (hasMarkdownSyntax) {
    return raw;
  }

  return lines.map((line) => `- ${line.replace(/^[•-]\s*/, '')}`).join('\n');
};

const getRandomRelatedCourses = (courses, currentCourseId, limit = 3) => {
  if (!Array.isArray(courses) || courses.length === 0) {
    return [];
  }

  const filtered = courses.filter(
    (item) => String(item.id || '') !== String(currentCourseId || '')
  );

  const shuffled = [...filtered].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, limit);
};

const FaqItem = ({ faq, isOpen, onClick }) => {
  return (
    <div className="border border-nav/20 dark:border-gray-600 rounded-xl px-5 py-4 bg-base dark:bg-[#0f172a] overflow-hidden transition-colors duration-300">
      <button
        type="button"
        onClick={onClick}
        className="w-full cursor-pointer flex items-start justify-between gap-4 text-left focus:outline-none"
      >
        <span className="font-semibold text-text dark:text-white transition-colors duration-300">{faq.question}</span>
        <motion.span
          animate={{ rotate: isOpen ? 45 : 0 }}
          className="text-primary text-xl leading-none"
        >
          +
        </motion.span>
      </button>
      <AnimatePresence mode="sync">
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <p className="mt-3 text-text/80 dark:text-gray-300 leading-relaxed transition-colors duration-300">{faq.answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CourseDetails = () => {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [relatedCourses, setRelatedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);
  const [isLogoPaused, setIsLogoPaused] = useState(false);

  useEffect(() => {
    const fetchCourse = async () => {
      setLoading(true);
      setNotFound(false);
      setError(null);

      try {
        // First, fetch all courses to have a fallback
        let allCourses = [];
        try {
          const coursesData = await getCourses();
          allCourses = Array.isArray(coursesData) ? coursesData : [];
        } catch (coursesError) {
          console.warn('Failed to fetch all courses:', coursesError);
          allCourses = [];
        }

        let data = null;

        // Try fetching by ID first using getCourseById
        try {
          if (id) {
            const courseData = await getCourseById(id);
            if (courseData) {
              data = courseData;
            }
          }
        } catch (getByIdError) {
          console.warn('getCourseById failed, trying fallback:', getByIdError);
        }

        // Fallback: search in all courses if getCourseById failed or returned null
        if (!data && allCourses.length > 0) {
          data = allCourses.find(c =>
            String(c.id || '') === String(id || '') ||
            String(c.courseId || '') === String(id || '')
          );
        }

        // Final fallback: try fetching with different ID formats
        if (!data) {
          const numericId = parseInt(id, 10);
          if (!isNaN(numericId) && allCourses.length > 0) {
            data = allCourses.find(c =>
              String(c.id) === String(numericId) ||
              c.id === numericId
            );
          }
        }

        if (data) {
          setCourse(data);
          const allCoursesForRelated = allCourses.length > 0 ? allCourses : [data];
          setRelatedCourses(getRandomRelatedCourses(allCoursesForRelated, data.id, 3));
        } else {
          setNotFound(true);
          setError('Course not found');
        }
      } catch (err) {
        console.error('Error fetching course:', err);
        setError(err.message || 'Failed to load course');
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchCourse();
    } else {
      setNotFound(true);
      setLoading(false);
    }
  }, [id]);

  if (loading) {
    return (
      <div className="bg-base pb-20 min-h-screen">
        <div className="bg-nav text-text py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center gap-12 animate-pulse">
            <div className="w-48 h-48 bg-white/50 rounded-2xl"></div>
            <div className="grow space-y-4">
              <div className="h-8 bg-white/30 rounded w-1/3"></div>
              <div className="h-12 bg-white/30 rounded w-2/3"></div>
              <div className="h-6 bg-white/30 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !course) {
    return <Navigate to="/courses" replace />;
  }

  const courseTitle = course.title || course.name || 'Course';
  const courseCategoryName =
    course.category_name ||
    course.categoryName ||
    (course.category && typeof course.category === 'object' ? course.category.name : course.category) ||
    (course.category_id && course.category_label) ||
    'Not Assigned';

  console.log("Course Data:", course);
  const courseCardImage = course.image_url || (course.image ? getImageUrl(course.image) : '/src/assets/hero.png');
  const courseDetailImage = course.detail_image_url
    ? course.detail_image_url
    : course.image_url;
  const courseFees = course.fees || course.price || '0';
  const courseDuration = course.duration || 'N/A';
  const courseDescription = course.description || '';
  const courseDescriptionPlain = getPlainTextFromMarkdown(courseDescription);
  const courseOverviewTitle = String(course.overview_title || '').trim();
  const courseOverviewDescription = normalizeOverviewDescription(course.overview_description || '');
  const hasOverviewSection = Boolean(courseOverviewTitle && courseOverviewDescription);
  const courseFaqs = parseCourseFaqs(course.faqs);
  const courseTechnologies = course.technologies
    ? (typeof course.technologies === 'string' ? course.technologies.split(',').map(t => t.trim()) : course.technologies)
    : [];
  const topicRows = Array.isArray(course.topics) ? course.topics : [];
  const topicsFromApi = topicRows.map((topic, index) => ({
    order: topic.order ?? topic.topic_order ?? index + 1,
    title: topic.title || topic.topic_title || `Topic ${index + 1}`,
    description: topic.description || topic.topic_description || '',
  }));
  const syllabusTextRows = typeof course.syllabus === 'string'
    ? course.syllabus
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => ({
        order: index + 1,
        title: line,
        description: '',
      }))
    : [];
  const courseSyllabus = topicsFromApi.length > 0 ? topicsFromApi : syllabusTextRows;
  const courseBenefits = course.benefits
    ? (typeof course.benefits === 'string' ? course.benefits.split(',').map(b => b.trim()) : course.benefits)
    : ['Resume building', 'Job Assistance', 'Live Projects'];
  const courseDetails = course.courseDetails
    ? (typeof course.courseDetails === 'string' ? course.courseDetails.split('\n').filter(d => d.trim()) : course.courseDetails)
    : [];

  return (
    <div className="min-h-screen bg-base text-text transition-colors duration-300">
      <Helmet>
        <title>{courseTitle} - I-Tech System | Professional IT Training</title>
        <meta name="description" content={`${courseTitle}: ${courseDescriptionPlain} ${courseTechnologies.length > 0 ? `Learn ${courseTechnologies.join(', ')}` : ''} in ${courseDuration}. Fee: ₹${courseFees}.`} />
        <meta name="keywords" content={`${courseTitle}, IT training, ${courseTechnologies.join(', ')}, online courses, professional training, I-Tech System`} />
        <meta property="og:title" content={`${courseTitle} - I-Tech System`} />
        <meta property="og:description" content={courseDescriptionPlain} />
        <meta property="og:type" content="website" />
        <meta name="author" content="I-Tech System" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="canonical" href={`https://itechsystem.com/course/${course.id}`} />
      </Helmet>

      <section className="section-shell pt-8 lg:pt-10">
        <div className="overflow-hidden rounded-4xl border border-white/40 bg-white/82 shadow-[0_24px_70px_rgba(16,34,53,0.08)] backdrop-blur-xl">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
            <motion.div
              className="p-6 sm:p-8 lg:p-10"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span className="section-eyebrow">
                  <Award size={14} /> Certified program
                </span>
                <span className="rounded-full border border-slate-200/80 bg-white px-4 py-2 text-xs font-extrabold uppercase tracking-[0.2em] text-slate-600">
                  Beginner to advanced
                </span>
              </div>

              <h1 className="mt-5 text-3xl font-black leading-[0.95] text-text md:text-4xl lg:text-5xl">
                <span className="text-primary">I-Tech System</span>
                <span className="mx-2 text-slate-400">-</span>
                <span>{courseTitle}</span>
                <span className="text-primary"> course</span>
              </h1>

              <p className="mt-4 text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">
                Category: <span className="text-text">{courseCategoryName}</span>
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                  <Clock size={16} className="text-primary" /> {courseDuration}
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                  <IndianRupee size={16} className="text-primary" /> ₹{courseFees}
                </div>
              </div>

              <div className="mt-6 max-w-3xl leading-8 text-slate-600 md:text-lg">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkBreaks]}
                  components={{
                    p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
                    h1: ({ children }) => <h2 className="mt-2 mb-3 text-2xl font-bold text-text">{children}</h2>,
                    h2: ({ children }) => <h3 className="mt-2 mb-3 text-xl font-bold text-text">{children}</h3>,
                    h3: ({ children }) => <h4 className="mt-2 mb-2 text-lg font-semibold text-text">{children}</h4>,
                    ul: ({ children }) => <ul className="mb-3 list-disc space-y-1 pl-6">{children}</ul>,
                    ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1 pl-6">{children}</ol>,
                    li: ({ children }) => <li>{children}</li>,
                    strong: ({ children }) => <strong className="font-semibold text-text">{children}</strong>,
                    em: ({ children }) => <em className="italic">{children}</em>,
                    a: ({ children, href }) => (
                      <a href={href} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">
                        {children}
                      </a>
                    ),
                    hr: () => <hr className="my-4 border-slate-200" />,
                  }}
                >
                  {courseDescription}
                </ReactMarkdown>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to={`/enroll?course=${course.id}`}
                  className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 font-bold text-white shadow-[0_16px_30px_rgba(31,111,169,0.24)] transition hover:bg-primary-hover"
                >
                  Enroll now
                </Link>
                <Link
                  to="/courses"
                  className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3 font-bold text-slate-700 transition hover:border-primary/20 hover:text-primary"
                >
                  Back to courses
                </Link>
              </div>
            </motion.div>

            <div className="relative bg-linear-to-br from-[#07111f] via-[#0e1c32] to-[#17385f] p-6 sm:p-8 lg:p-10">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(75,179,253,0.16),transparent_28%),radial-gradient(circle_at_80%_10%,rgba(255,255,255,0.12),transparent_20%)]" />
              <div className="relative grid gap-4">
                <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl">
                  <img
                    src={courseDetailImage}
                    alt={courseTitle}
                    className="h-full w-full aspect-4/5 object-cover"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-white/10 bg-white/10 p-4 text-white backdrop-blur-xl">
                    <div className="text-xs font-bold uppercase tracking-[0.24em] text-white/60">Duration</div>
                    <div className="mt-2 text-xl font-bold">{courseDuration}</div>
                  </div>
                  <div className="rounded-3xl border border-white/10 bg-white/10 p-4 text-white backdrop-blur-xl">
                    <div className="text-xs font-bold uppercase tracking-[0.24em] text-white/60">Fees</div>
                    <div className="mt-2 text-xl font-bold">₹{courseFees}</div>
                  </div>
                </div>

                <div className="rounded-3xl border border-white/10 bg-white/10 p-4 text-white backdrop-blur-xl">
                  <div className="text-xs font-bold uppercase tracking-[0.24em] text-white/60">Category</div>
                  <div className="mt-2 text-lg font-bold">{courseCategoryName}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell py-12 lg:py-16">
        <div className="space-y-8">
          {courseTechnologies.length > 0 && (
            <section className="overflow-hidden rounded-4xl border border-white/40 bg-white/85 p-6 shadow-[0_18px_40px_rgba(16,34,53,0.08)] backdrop-blur-xl sm:p-8">
              <h2 className="mb-6 flex items-center text-2xl font-bold text-text">
                <Layers size={28} className="mr-3 text-primary" /> Technologies Covered
              </h2>
              <div className="flex flex-wrap gap-3">
                {courseTechnologies.map((tech, idx) => (
                  <div key={idx} className="flex items-center rounded-full border border-slate-200/80 bg-white px-4 py-2 font-bold text-text shadow-sm">
                    <CheckCircle size={16} className="mr-2 text-primary" /> {tech}
                  </div>
                ))}
              </div>
            </section>
          )}

          {courseSyllabus.length > 0 && (
            <section className="overflow-hidden rounded-4xl border border-white/40 bg-white/85 p-6 shadow-[0_18px_40px_rgba(16,34,53,0.08)] backdrop-blur-xl sm:p-8">
              <h2 className="mb-6 flex items-center text-2xl font-bold text-text">
                <BookOpen size={28} className="mr-3 text-primary" /> Course Syllabus
              </h2>

              <div className="space-y-3">
                {courseSyllabus.map((syl, idx) => (
                  <div key={idx} className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-primary/20">
                    <div className="text-xs font-bold uppercase tracking-[0.24em] text-primary">Topic {syl.order || idx + 1}</div>
                    <div className="mt-1 text-lg font-bold text-text">{syl.title}</div>
                    {syl.description && <p className="mt-3 leading-7 text-slate-600">{syl.description}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {courseDetails.length > 0 && (
            <section className="overflow-hidden rounded-4xl border border-white/40 bg-white/85 p-6 shadow-[0_18px_40px_rgba(16,34,53,0.08)] backdrop-blur-xl sm:p-8">
              <h2 className="mb-6 flex items-center text-2xl font-bold text-text">
                <ListChecks size={28} className="mr-3 text-primary" /> Course Information
              </h2>
              <div className="space-y-4">
                {courseDetails.map((detail, idx) => (
                  <div key={idx} className="flex items-start rounded-3xl border border-slate-200/80 bg-white p-4 transition-colors duration-300 hover:border-primary/20">
                    <div className="mr-4 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                      {idx + 1}
                    </div>
                    <p className="font-medium leading-relaxed text-slate-700">{detail}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasOverviewSection && (
            <section className="overflow-hidden rounded-4xl border border-white/40 bg-white/85 p-6 shadow-[0_18px_40px_rgba(16,34,53,0.08)] backdrop-blur-xl sm:p-8">
              <h2 className="mb-6 border-b border-slate-200 pb-3 text-2xl font-bold leading-tight text-text">
                {courseOverviewTitle}
              </h2>

              <div className="leading-relaxed text-slate-600 md:text-lg">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkBreaks]}
                  components={{
                    p: ({ children }) => <p className="mb-4 last:mb-0">{children}</p>,
                    ul: ({ children }) => <ul className="mb-2 list-disc space-y-4 pl-7 marker:text-[#4a78f2] marker:text-2xl">{children}</ul>,
                    ol: ({ children }) => <ol className="mb-2 list-decimal space-y-4 pl-7 marker:font-semibold marker:text-[#4a78f2]">{children}</ol>,
                    li: ({ children }) => <li className="font-semibold leading-relaxed">{children}</li>,
                    strong: ({ children }) => <strong className="font-extrabold text-text">{children}</strong>,
                  }}
                >
                  {courseOverviewDescription}
                </ReactMarkdown>
              </div>
            </section>
          )}

          <section className="overflow-hidden rounded-4xl border border-white/40 bg-white/85 p-6 shadow-[0_18px_40px_rgba(16,34,53,0.08)] backdrop-blur-xl sm:p-8">
            <h2 className="mb-6 text-2xl font-bold text-text">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {courseFaqs.length > 0 ? (
                courseFaqs.map((faq, idx) => (
                  <FaqItem
                    key={`${faq.question}-${idx}`}
                    faq={faq}
                    isOpen={openFaq === idx}
                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  />
                ))
              ) : (
                <p className="text-slate-600">No FAQs available for this course yet.</p>
              )}
            </div>
          </section>

          {course.logos && Array.isArray(course.logos) && course.logos.length > 0 && (
            <section className="w-full max-w-full pt-4">
              <h4 className="mb-6 flex items-center text-2xl font-bold text-text">
                <Award size={28} className="mr-3 text-primary" /> What You Will Master
              </h4>
              <div 
                className="logo-scroll-container"
                onMouseEnter={() => setIsLogoPaused(true)}
                onMouseLeave={() => setIsLogoPaused(false)}
                style={{
                  '--scroll-pause': isLogoPaused ? 'paused' : 'running',
                }}
              >
                <div className="logo-scroll-track">
                  {[...course.logos, ...course.logos, ...course.logos, ...course.logos].map((logo, idx) => {
                    const logoUrl = getImageUrl(typeof logo === 'string' ? logo : (logo.image_url || logo.url || logo.path || logo.image));
                    return (
                      <div key={idx} className="flex-shrink-0">
                        <img
                          src={logoUrl}
                          alt={`Technology ${idx + 1}`}
                          className="h-14 md:h-16 lg:h-18 object-contain transition-all duration-300 hover:scale-110"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </div>
      </section>

      <section className="section-shell py-12 lg:py-16">
        <div className="space-y-8">
          <section className="overflow-hidden rounded-4xl border border-white/40 bg-white/85 p-6 shadow-[0_18px_40px_rgba(16,34,53,0.08)] backdrop-blur-xl sm:p-8">
            <h3 className="mb-6 text-xl font-bold text-text">Learning Strategy</h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <Navigation size={20} className="mt-1 shrink-0 text-primary" />
                <div className="ml-3">
                  <h4 className="font-bold text-text">Step-by-Step Assignments</h4>
                  <p className="mt-1 text-sm text-slate-600">Practical daily tasks to ensure concept clarity.</p>
                </div>
              </li>
              <li className="flex items-start">
                <Navigation size={20} className="mt-1 shrink-0 text-primary" />
                <div className="ml-3">
                  <h4 className="font-bold text-text">Live Projects</h4>
                  <p className="mt-1 text-sm text-slate-600">Develop real-world applications with modern tools.</p>
                </div>
              </li>
              <li className="flex items-start">
                <Navigation size={20} className="mt-1 shrink-0 text-primary" />
                <div className="ml-3">
                  <h4 className="font-bold text-text">Hands-on Training</h4>
                  <p className="mt-1 text-sm text-slate-600">Guided practical sessions by industry experts.</p>
                </div>
              </li>
            </ul>
          </section>

          <section className="relative overflow-hidden rounded-4xl bg-linear-to-br from-primary to-[#0d4f7a] p-6 text-white shadow-[0_18px_40px_rgba(31,111,169,0.24)] sm:p-8">
            <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl"></div>
            <h3 className="mb-6 text-xl font-bold">Key Benefits</h3>
            <ul className="space-y-4">
              {courseBenefits.map((benefit, idx) => (
                <li key={idx} className="flex items-center">
                  <CheckCircle size={20} className="mr-3 shrink-0 text-green-400" />
                  <span className="font-bold text-white/90">{benefit}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </section>

      {relatedCourses.length > 0 && (
        <section className="section-shell pb-24">
          <div className="overflow-hidden rounded-4xl p-6 sm:p-8">
            <h2 className="mb-6 text-2xl font-bold text-text">Related Courses</h2>
            
            {/* Mobile: horizontal scroll in single row with smooth scrolling */}
            <div className="flex overflow-x-auto gap-4 pb-4 scrollbar-hide scroll-smooth snap-x snap-mandatory">
              {relatedCourses.map((relatedCourse) => {
                const relatedTitle = relatedCourse.title || relatedCourse.name || 'Course';
                const relatedImage = relatedCourse.image_url || (relatedCourse.image ? getImageUrl(relatedCourse.image) : '/src/assets/hero.png');
                const relatedDuration = relatedCourse.duration || 'N/A';
                const relatedFees = relatedCourse.fees || relatedCourse.price || '0';

                return (
                  <Link
                    key={relatedCourse.id}
                    to={`/course/${relatedCourse.id}`}
                    className="snap-start flex-shrink-0 w-[250px] sm:w-[280px] md:w-[300px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white transition hover:border-primary/20 hover:shadow-md"
                  >
                    <div className="overflow-hidden bg-white p-2">
                      <img 
                        src={relatedImage} 
                        alt={relatedTitle} 
                        className="w-full h-[180px] object-contain transition duration-500 hover:scale-105" 
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="line-clamp-2 font-bold text-text">{relatedTitle}</h3>
                      <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
                        <span>{relatedDuration}</span>
                        <span>₹{relatedFees}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default CourseDetails;
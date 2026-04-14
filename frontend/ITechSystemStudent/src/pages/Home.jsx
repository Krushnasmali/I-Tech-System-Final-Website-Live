import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Briefcase, GraduationCap, Sparkles } from 'lucide-react';
import { getCourses } from '../services/api';
import CourseCard from '../components/CourseCard';
import TopHiringPartners from '../components/TopHiringPartners';
import HeroSlider from '../components/HeroSlider';
import Gallery from '../components/Gallery';
import LifeAtItech from '../components/LifeAtItech';
import '../styles/home.css';

const featureHighlights = [
  {
    icon: <Briefcase size={30} />,
    title: 'Placement support',
    desc: 'Dedicated placement guidance with resume reviews, mock interviews, and hiring drive support.',
  },
  {
    icon: <BookOpen size={30} />,
    title: 'Live projects',
    desc: 'Work on practical assignments and real-world project scenarios throughout your training.',
  },
  {
    icon: <GraduationCap size={30} />,
    title: 'Mentor-led batches',
    desc: 'Small batches with experienced mentors for personal attention and doubt-solving.',
  },
  {
    icon: <Sparkles size={30} />,
    title: 'Career-oriented curriculum',
    desc: 'Industry-relevant syllabus designed to build strong fundamentals and job-ready skills.',
  },
];

const Home = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const coursesData = await getCourses();
        setCourses(coursesData);
      } catch {
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="font-sans text-text">
      <Helmet>
        <title>I-Tech System - Professional IT Training & Courses</title>
        <meta
          name="description"
          content="I-Tech System offers practical IT training with live projects, mentor-led batches, and placement-focused learning in Nashik."
        />
        <meta
          name="keywords"
          content="IT training, programming courses, data science, full stack development, placement support, Nashik"
        />
        <meta property="og:title" content="I-Tech System - Professional IT Training & Courses" />
        <meta property="og:description" content="Practical IT training with live projects, mentor-led batches, and placement support." />
        <meta property="og:type" content="website" />
        <meta name="author" content="I-Tech System" />
      </Helmet>

      <HeroSlider />

      <section className="section-shell -mt-12 relative z-20">
        <div className="grid gap-4 rounded-4xl border border-white/40 bg-white/82 p-4 shadow-[0_20px_60px_rgba(16,34,53,0.08)] backdrop-blur-xl md:grid-cols-2 xl:grid-cols-4">
          {[
            ['Practical labs', 'Hands-on sessions with guided exercises and assessments'],
            ['Placement support', 'Career guidance from resume building to interview preparation'],
            ['Mentor-led batches', 'Smaller groups for focused attention and faster progress'],
            ['Industry syllabus', 'Updated curriculum aligned with current job market needs'],
          ].map(([title, text]) => (
            <div key={title} className="rounded-[1.4rem] border border-slate-200/70 bg-white px-5 py-4">
              <div className="text-sm font-extrabold uppercase tracking-[0.24em] text-primary">{title}</div>
              <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section-shell py-20 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="section-eyebrow">Why choose us</span>
          <h2 className="section-title mt-4">Why students choose I-Tech System</h2>
          <p className="section-copy mx-auto mt-5">
            Learn with a practical, career-focused approach that combines expert mentorship, project-based learning, and placement guidance.
          </p>
        </div>

        <div className="section-card-grid mt-12">
          {featureHighlights.map((feature) => (
            <div
              key={feature.title}
              className="feature-card"
            >
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <TopHiringPartners />

      <section className="section-shell py-20 lg:py-24">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="section-eyebrow">Programs</span>
            <h2 className="section-title mt-4">Featured courses</h2>
            <p className="section-copy mt-4">
              Explore our most in-demand programs designed for beginners, students, and working professionals.
            </p>
          </div>

          <Link
            to="/courses"
            className="inline-flex items-center justify-center gap-2 self-start rounded-full bg-primary px-5 py-3 font-bold text-white shadow-[0_16px_30px_rgba(31,111,169,0.24)] transition hover:bg-primary-hover"
          >
            View all programs
            <ArrowRight size={18} />
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="overflow-hidden rounded-[1.6rem] border border-slate-200/70 bg-white/80">
                <div className="h-48 animate-pulse bg-slate-200/80" />
                <div className="space-y-3 p-5">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200/80" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-200/80" />
                  <div className="h-10 w-2/3 animate-pulse rounded-full bg-slate-200/80" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {courses.slice(0, 8).map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      <section className="section-shell py-16">
        <div className="cta-strip grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="section-eyebrow">About the institute</span>
            <h2 className="section-title mt-4">Building IT careers with practical training</h2>
            <p className="section-copy mt-4">
              Since 2007, I-Tech System has trained students and professionals through practical sessions, project work, and career-focused mentorship.
            </p>

            <div className="mt-6 flex flex-wrap gap-3 text-sm text-slate-700">
              {['MSME registered', 'ISO 9001:2015', 'Industry projects', 'Placement guidance'].map((item) => (
                <span key={item} className="rounded-full border border-slate-200/80 bg-white px-4 py-2 font-semibold">
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['2007', 'Established in Nashik'],
              ['Hands-on', 'Project-based learning model'],
              ['Mentor-led', 'Personal guidance in every batch'],
              ['Placement', 'Interview and career preparation support'],
            ].map(([value, label]) => (
              <div key={value} className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm">
                <div className="text-2xl font-black text-text">{value}</div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Gallery />
      <LifeAtItech />

      <section className="section-shell pb-24 pt-8">
        <div className="cta-strip flex flex-col gap-5 text-center lg:flex-row lg:items-center lg:justify-between lg:text-left">
          <div>
            <span className="section-eyebrow">Get started</span>
            <h2 className="section-title mt-4 text-2xl md:text-3xl lg:text-4xl">Need help choosing the right course?</h2>
            <p className="section-copy mt-4 max-w-2xl">
              Tell us your background and career goal, and our team will recommend the right course and batch for you.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 lg:justify-end">
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-bold text-white transition hover:bg-primary-hover">
              Contact us
              <ArrowRight size={18} />
            </Link>
            <Link to="/about" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 font-bold text-slate-700 transition hover:border-primary/20 hover:text-primary">
              Learn more
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

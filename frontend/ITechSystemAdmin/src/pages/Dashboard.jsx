import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  BookOpen,
  GraduationCap,
  ListTree,
  Image,
  CreditCard,
  ChevronRight,
  Activity,
} from 'lucide-react';
import { dashboardService } from '../services/backendApi';
import '../styles/dashboard.css';

export const Dashboard = () => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    enrolledStudents: 0,
    notEnrolledStudents: 0,
    totalCourses: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        console.log("📊 Fetching dashboard stats...");
        const data = await dashboardService.getStats();
        console.log("📊 Dashboard stats fetched:", data);
        
        setStats({
          totalStudents: data.totalStudents || data.total_students || 0,
          enrolledStudents: data.enrolledStudents || data.enrolled_students || 0,
          notEnrolledStudents: data.notEnrolledStudents || data.not_enrolled_students || 0,
          totalCourses: data.totalCourses || data.total_courses || 0
        });
      } catch (error) {
        console.error("❌ Error fetching dashboard stats:", error);
        // Keep default zero values
      }
    };
    fetchStats();
  }, []);

  const totalStudents = Number(stats.totalStudents ?? 0);
  const enrolledStudents = Number(stats.enrolledStudents ?? 0);
  const notEnrolledStudents = Number(stats.notEnrolledStudents ?? 0);
  const totalCourses = Number(stats.totalCourses ?? 0);

  const enrollmentRate = totalStudents > 0
    ? Math.round((enrolledStudents / totalStudents) * 100)
    : 0;

  const notEnrolledRate = totalStudents > 0
    ? Math.round((notEnrolledStudents / totalStudents) * 100)
    : 0;

  const statCards = [
    {
      title: 'Total Students',
      value: totalStudents,
      subtitle: 'All registered students',
      icon: Users,
      toneClass: 'tone-blue',
    },
    {
      title: 'Enrolled Students',
      value: enrolledStudents,
      subtitle: `${enrollmentRate}% of all students`,
      icon: UserCheck,
      toneClass: 'tone-green',
    },
    {
      title: 'Not Enrolled',
      value: notEnrolledStudents,
      subtitle: `${notEnrolledRate}% pending enrollment`,
      icon: UserX,
      toneClass: 'tone-amber',
    },
    {
      title: 'Total Courses',
      value: totalCourses,
      subtitle: 'Published in catalog',
      icon: BookOpen,
      toneClass: 'tone-violet',
    },
  ];

  const quickActions = [
    {
      to: '/admin/students',
      label: 'Manage Students',
      description: 'Review profiles and enrollment status',
      icon: GraduationCap,
    },
    {
      to: '/admin/courses',
      label: 'Manage Courses',
      description: 'Update course catalog and pricing',
      icon: BookOpen,
    },
    {
      to: '/admin/course-topics',
      label: 'Manage Course Topics',
      description: 'Organize syllabus topics by order',
      icon: ListTree,
    },
    {
      to: '/admin/payments',
      label: 'View Payments',
      description: 'Track pending and completed payments',
      icon: CreditCard,
    },
    {
      to: '/admin/banners',
      label: 'Manage Banners',
      description: 'Update website highlights and promos',
      icon: Image,
    },
  ];

  const summaryItems = [
    {
      label: 'Enrolled Students',
      count: enrolledStudents,
      percent: enrollmentRate,
      fillClass: 'fill-enrolled',
    },
    {
      label: 'Not Enrolled Students',
      count: notEnrolledStudents,
      percent: notEnrolledRate,
      fillClass: 'fill-pending',
    },
  ];

  const clampPercent = (value) => {
    const numberValue = Number(value);
    if (!Number.isFinite(numberValue)) {
      return 0;
    }
    return Math.max(0, Math.min(100, numberValue));
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <div className="dashboard-title-block">
          <h1>Dashboard Overview</h1>
          <p>Monitor students, courses, and enrollment progress from one place.</p>
        </div>
      </div>

      <div className="stats-container">
        {statCards.map((card) => (
          <StatCard
            key={card.title}
            title={card.title}
            value={card.value}
            subtitle={card.subtitle}
            Icon={card.icon}
            toneClass={card.toneClass}
          />
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <h2>Quick Actions</h2>
            <span className="panel-chip">Admin tools</span>
          </div>

          <div className="action-list">
            {quickActions.map((action) => {
              const Icon = action.icon;

              return (
                <Link key={action.to} to={action.to} className="action-item">
                  <span className="action-icon"><Icon size={18} /></span>
                  <span className="action-body">
                    <span className="action-title">{action.label}</span>
                    <span className="action-desc">{action.description}</span>
                  </span>
                  <ChevronRight size={16} className="action-arrow" />
                </Link>
              );
            })}
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <h2>Enrollment Summary</h2>
            <span className="panel-chip panel-chip-muted">Live metrics</span>
          </div>

          <div className="summary-list">
            {summaryItems.map((item) => (
              <div className="summary-row" key={item.label}>
                <div className="summary-row-header">
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </div>
                <div className="summary-track">
                  <div
                    className={`summary-fill ${item.fillClass}`}
                    style={{ width: `${clampPercent(item.percent)}%` }}
                  ></div>
                </div>
                <div className="summary-percent">{clampPercent(item.percent)}%</div>
              </div>
            ))}
          </div>

          <div className="mini-metric">
            <BookOpen size={16} />
            <span>Total courses available</span>
            <strong>{totalCourses}</strong>
          </div>

          <div className="dashboard-note">
            <Activity size={14} />
            <span>Stats refresh automatically whenever this dashboard loads.</span>
          </div>
        </section>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, subtitle, Icon, toneClass }) => {
  return (
    <div className={`stat-card ${toneClass}`}>
      <div className="stat-icon">
        <Icon size={20} />
      </div>
      <div className="stat-content">
        <p className="stat-title">{title}</p>
        <p className="stat-value">{value}</p>
        <p className="stat-subtitle">{subtitle}</p>
      </div>
    </div>
  );
};

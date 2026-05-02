import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMeetings } from '../services/meetingService';
import MeetingCard from '../components/MeetingCard';
import {
  HiCalendar, HiClock, HiCheckCircle, HiPlus, HiTrendingUp, HiUserGroup
} from 'react-icons/hi';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMeetings = async () => {
      try {
        const res = await getMeetings();
        setMeetings(res.data.meetings || []);
      } catch {
        setMeetings([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMeetings();
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const upcoming = meetings.filter(
    (m) => m.date >= today && m.status !== 'cancelled' && m.status !== 'completed'
  );
  const completed = meetings.filter((m) => m.status === 'completed');
  const cancelled = meetings.filter((m) => m.status === 'cancelled');
  const todayMeetings = meetings.filter((m) => m.date === today);

  const handleDelete = (id) => setMeetings((prev) => prev.filter((m) => m._id !== id));

  const stats = [
    { label: 'Total Meetings', value: meetings.length, icon: <HiCalendar />, color: 'indigo' },
    { label: "Today's Meetings", value: todayMeetings.length, icon: <HiClock />, color: 'cyan' },
    { label: 'Upcoming', value: upcoming.length, icon: <HiTrendingUp />, color: 'violet' },
    { label: 'Completed', value: completed.length, icon: <HiCheckCircle />, color: 'green' },
  ];

  const getTimeGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="page-wrapper">
      <div className="container">
        {/* Hero greeting */}
        <div className="dashboard-hero fade-in">
          <div>
            <h1>{getTimeGreeting()}, {user?.name?.split(' ')[0]} 👋</h1>
            <p>Here's your meeting overview for today</p>
          </div>
          <button
            className="btn btn-primary btn-lg"
            onClick={() => navigate('/meetings/create')}
            id="create-meeting-hero"
          >
            <HiPlus /> Schedule Meeting
          </button>
        </div>

        {/* Stats Grid */}
        <div className="stats-grid">
          {stats.map((stat, i) => (
            <div className={`stat-card stat-${stat.color} fade-in`} key={stat.label} style={{ animationDelay: `${i * 0.08}s` }}>
              <div className="stat-icon">{stat.icon}</div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Upcoming meetings */}
        <div className="section-header">
          <div>
            <h2 className="section-title">Upcoming Meetings</h2>
            <p className="section-sub">Your next scheduled sessions</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/meetings')} id="view-all-btn">
            View all →
          </button>
        </div>

        {loading ? (
          <div className="spinner-overlay"><div className="spinner"></div></div>
        ) : upcoming.length === 0 ? (
          <div className="empty-state card card-body">
            <div className="empty-state-icon">📅</div>
            <h3>No upcoming meetings</h3>
            <p>Schedule your first meeting to get started</p>
            <button
              className="btn btn-primary mt-2"
              onClick={() => navigate('/meetings/create')}
              id="create-first-meeting-btn"
            >
              <HiPlus /> Schedule Now
            </button>
          </div>
        ) : (
          <div className="meetings-grid">
            {upcoming.slice(0, 6).map((meeting) => (
              <MeetingCard key={meeting._id} meeting={meeting} onDelete={handleDelete} />
            ))}
          </div>
        )}

        {/* Today's meetings */}
        {todayMeetings.length > 0 && (
          <>
            <div className="section-header mt-3">
              <div>
                <h2 className="section-title">Today's Schedule</h2>
                <p className="section-sub">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
              </div>
            </div>
            <div className="today-timeline">
              {todayMeetings.map((meeting) => (
                <div
                  className="timeline-item fade-in"
                  key={meeting._id}
                  onClick={() => navigate(`/meetings/${meeting._id}`)}
                >
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <span className="timeline-time">{meeting.time}</span>
                    <span className="timeline-title">{meeting.title}</span>
                    <span className={`badge ${meeting.status === 'scheduled' ? 'badge-scheduled' : 'badge-ongoing'}`}>{meeting.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;

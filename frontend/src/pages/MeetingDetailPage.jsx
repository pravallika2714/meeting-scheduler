import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMeetingById, deleteMeeting } from '../services/meetingService';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import {
  HiCalendar, HiClock, HiLocationMarker, HiLink, HiUserGroup,
  HiArrowLeft, HiPencil, HiTrash, HiUser
} from 'react-icons/hi';
import ReminderButton from '../components/ReminderButton';
import './MeetingDetailPage.css';

const STATUS_MAP = {
  scheduled: 'badge-scheduled',
  ongoing: 'badge-ongoing',
  completed: 'badge-completed',
  cancelled: 'badge-cancelled',
};

const MeetingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMeetingById(id)
      .then((res) => setMeeting(res.data.meeting))
      .catch(() => {
        toast.error('Meeting not found');
        navigate('/meetings');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${meeting?.title}"? This action cannot be undone.`)) return;
    try {
      await deleteMeeting(id);
      toast.success('Meeting deleted successfully! 🗑️');
      navigate('/meetings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete meeting. Please try again.');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '—';
    const [h, m] = timeStr.split(':');
    const d = new Date();
    d.setHours(+h, +m);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  if (loading) return <div className="spinner-overlay"><div className="spinner"></div></div>;
  if (!meeting) return null;

  const isCreator = meeting.createdBy?._id === user?._id;

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="detail-header">
          <button className="btn btn-outline btn-sm" onClick={() => navigate(-1)} id="back-to-meetings">
            <HiArrowLeft /> Back
          </button>
          <div className="detail-actions">
            {/* Reminder — visible to everyone with access */}
            <ReminderButton meeting={meeting} />

            {isCreator && (
              <>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => navigate(`/meetings/${id}/edit`)}
                  id="edit-detail-btn"
                >
                  <HiPencil /> Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={handleDelete} id="delete-detail-btn">
                  <HiTrash /> Delete
                </button>
              </>
            )}
          </div>
        </div>

        <div className="detail-layout">
          {/* Main Card */}
          <div className="detail-main">
            <div className="detail-card">
              <div className="detail-card-top">
                <span className={`badge ${STATUS_MAP[meeting.status] || 'badge-scheduled'}`}>
                  {meeting.status}
                </span>
                {!isCreator && (
                  <span className="invited-badge">You're invited</span>
                )}
              </div>

              <h1 className="detail-title">{meeting.title}</h1>

              {meeting.description && (
                <p className="detail-description">{meeting.description}</p>
              )}

              <div className="divider"></div>

              <div className="detail-info-grid">
                <div className="detail-info-item">
                  <div className="detail-info-icon"><HiCalendar /></div>
                  <div>
                    <div className="detail-info-label">Date</div>
                    <div className="detail-info-value">{formatDate(meeting.date)}</div>
                  </div>
                </div>

                <div className="detail-info-item">
                  <div className="detail-info-icon"><HiClock /></div>
                  <div>
                    <div className="detail-info-label">Time & Duration</div>
                    <div className="detail-info-value">
                      {formatTime(meeting.time)} · {meeting.duration} min
                    </div>
                  </div>
                </div>

                <div className="detail-info-item">
                  <div className="detail-info-icon"><HiLocationMarker /></div>
                  <div>
                    <div className="detail-info-label">Location</div>
                    <div className="detail-info-value">{meeting.location || 'Online'}</div>
                  </div>
                </div>

                {meeting.meetingLink && (
                  <div className="detail-info-item">
                    <div className="detail-info-icon"><HiLink /></div>
                    <div>
                      <div className="detail-info-label">Meeting Link</div>
                      <a
                        href={meeting.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="meeting-link"
                        id="join-meeting-link"
                      >
                        Join Meeting →
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="detail-sidebar">
            {/* Organizer */}
            <div className="sidebar-card">
              <h3 className="sidebar-card-title"><HiUser /> Organizer</h3>
              <div className="participant-row">
                <div className="participant-avatar-lg">
                  {meeting.createdBy?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="participant-name-lg">
                    {isCreator ? 'You' : meeting.createdBy?.name}
                  </div>
                  <div className="participant-email-sm">{meeting.createdBy?.email}</div>
                </div>
              </div>
            </div>

            {/* Participants */}
            <div className="sidebar-card">
              <h3 className="sidebar-card-title">
                <HiUserGroup /> Participants
                <span className="participants-count-sm">{(meeting.participants?.length || 0) + 1}</span>
              </h3>

              <div className="participants-stack">
                {/* Always show organizer */}
                <div className="participant-row">
                  <div className="participant-avatar-sm">
                    {meeting.createdBy?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="participant-nm">{isCreator ? 'You' : meeting.createdBy?.name}</span>
                    <span className="organizer-tag">Organizer</span>
                  </div>
                </div>

                {meeting.participants?.length === 0 && (
                  <p className="text-muted text-sm mt-1">No additional participants</p>
                )}

                {meeting.participants?.map((p) => (
                  <div key={p._id} className="participant-row">
                    <div className="participant-avatar-sm">
                      {p.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className="participant-nm">
                        {p._id === user?._id ? 'You' : p.name}
                      </span>
                      <span className="participant-email-sm">{p.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Created at */}
            <div className="sidebar-card">
              <p className="text-muted text-xs">
                Created {new Date(meeting.createdAt).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric',
                })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MeetingDetailPage;

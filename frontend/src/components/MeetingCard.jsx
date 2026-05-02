import React from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteMeeting } from '../services/meetingService';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import {
  HiCalendar, HiClock, HiLocationMarker, HiUserGroup,
  HiPencil, HiTrash, HiEye, HiBell, HiExternalLink
} from 'react-icons/hi';
import { getReminderForMeeting } from '../hooks/useReminders';
import './MeetingCard.css';

const STATUS_MAP = {
  scheduled: 'badge-scheduled',
  ongoing: 'badge-ongoing',
  completed: 'badge-completed',
  cancelled: 'badge-cancelled',
};

const MeetingCard = ({ meeting, onDelete }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isCreator = meeting.createdBy?._id === user?._id;
  const reminderMinutes = getReminderForMeeting(meeting._id);

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${meeting.title}"? This action cannot be undone.`)) return;
    try {
      await deleteMeeting(meeting._id);
      toast.success('Meeting deleted successfully! 🗑️');
      onDelete(meeting._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete meeting. Please try again.');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '—';
    const [h, m] = timeStr.split(':');
    const d = new Date();
    d.setHours(+h, +m);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  return (
    <div className="meeting-card fade-in" onClick={() => navigate(`/meetings/${meeting._id}`)}>
      <div className="meeting-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span className={`badge ${STATUS_MAP[meeting.status] || 'badge-scheduled'}`}>
            {meeting.status}
          </span>
          {reminderMinutes && (
            <span className="reminder-indicator" title={`Reminder: ${reminderMinutes} min before`}>
              <HiBell /> {reminderMinutes}m
            </span>
          )}
        </div>
        {isCreator && (
          <div className="meeting-card-actions" onClick={(e) => e.stopPropagation()}>
            <button
              className="icon-btn edit"
              onClick={() => navigate(`/meetings/${meeting._id}/edit`)}
              title="Edit meeting"
              id={`edit-meeting-${meeting._id}`}
            >
              <HiPencil />
            </button>
            <button
              className="icon-btn delete"
              onClick={handleDelete}
              title="Delete meeting"
              id={`delete-meeting-${meeting._id}`}
            >
              <HiTrash />
            </button>
          </div>
        )}
      </div>

      <h3 className="meeting-title">{meeting.title}</h3>
      {meeting.description && (
        <p className="meeting-desc">{meeting.description}</p>
      )}

      <div className="meeting-meta">
        <div className="meta-item">
          <HiCalendar className="meta-icon" />
          <span>{formatDate(meeting.date)}</span>
        </div>
        <div className="meta-item">
          <HiClock className="meta-icon" />
          <span>{formatTime(meeting.time)} · {meeting.duration} min</span>
        </div>
        <div className="meta-item">
          <HiLocationMarker className="meta-icon" />
          <span>{meeting.location || 'Online'}</span>
        </div>
        <div className="meta-item">
          <HiUserGroup className="meta-icon" />
          <span>{(meeting.participants?.length || 0) + 1} attendee{meeting.participants?.length !== 0 ? 's' : ''}</span>
        </div>
      </div>

      <div className="meeting-card-footer">
        <div className="organizer">
          <div className="organizer-avatar">
            {meeting.createdBy?.name?.charAt(0).toUpperCase()}
          </div>
          <span className="organizer-name">
            {isCreator ? 'You' : meeting.createdBy?.name}
          </span>
        </div>

        <div className="card-footer-right">
          {/* Join Meeting button — only shown when a link exists */}
          {meeting.meetingLink && (
            <a
              className="card-join-btn"
              href={meeting.meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              id={`join-meeting-card-${meeting._id}`}
              title="Join Meeting"
            >
              <HiExternalLink /> Join
            </a>
          )}
          <div className="card-view-btn">
            <HiEye /> View
          </div>
        </div>
      </div>
    </div>
  );
};

export default MeetingCard;

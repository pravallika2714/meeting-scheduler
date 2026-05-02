import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { HiBell, HiCheck, HiX, HiChevronDown } from 'react-icons/hi';
import {
  getReminderForMeeting,
  setReminder,
  removeReminder,
  requestNotificationPermission,
  hasBeenDismissed,
} from '../hooks/useReminders';
import './ReminderButton.css';

const REMINDER_OPTIONS = [
  { value: 5,  label: '5 minutes before' },
  { value: 10, label: '10 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
  { value: 60, label: '1 hour before' },
];

/** Check if a meeting is in the future */
const isFutureMeeting = (meeting) => {
  if (!meeting?.date || !meeting?.time) return false;
  const [h, m] = meeting.time.split(':').map(Number);
  const dt = new Date(`${meeting.date}T00:00:00`);
  dt.setHours(h, m, 0, 0);
  return dt > new Date();
};

/** Fire a test notification + toast immediately */
const fireTestNow = (meeting) => {
  const title = '🔔 Test Reminder';
  const body  = `This is how your reminder for "${meeting.title}" will look.`;

  if (Notification.permission === 'granted') {
    try {
      const n = new Notification(title, { body, icon: '/vite.svg', tag: `test-${meeting._id}` });
      setTimeout(() => n.close(), 8000);
    } catch {}
  }

  toast.info(
    <div>
      <strong>{title}</strong>
      <div style={{ fontSize: '0.82rem', marginTop: '3px', opacity: 0.85 }}>{body}</div>
    </div>,
    { autoClose: 6000 }
  );
};

const ReminderButton = ({ meeting }) => {
  const [current, setCurrent] = useState(null);
  const [open, setOpen]       = useState(false);
  const [loading, setLoading] = useState(false);
  const dropRef               = useRef(null);

  // Re-read whenever meeting changes (picks up auto-applied defaults too)
  useEffect(() => {
    if (meeting?._id) {
      setCurrent(getReminderForMeeting(meeting._id));
    }
  }, [meeting?._id]);

  // Close on outside click
  useEffect(() => {
    const close = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const future = isFutureMeeting(meeting);

  const handleSelect = async (minutesBefore) => {
    setLoading(true);
    try {
      const granted = await requestNotificationPermission();
      if (!granted) {
        toast.warning(
          'Notifications are blocked — click the 🔒 lock icon in your browser address bar to allow them.',
          { autoClose: 7000 }
        );
        setOpen(false);
        return;
      }
      setReminder(meeting._id, minutesBefore);
      setCurrent(minutesBefore);
      setOpen(false);
      const label = REMINDER_OPTIONS.find(o => o.value === minutesBefore)?.label;
      toast.success(`🔔 Reminder set: ${label}`, { autoClose: 3000 });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = (e) => {
    e?.stopPropagation?.();
    removeReminder(meeting._id);
    setCurrent(null);
    setOpen(false);
    toast.info('Reminder removed', { autoClose: 2500 });
  };

  const handleTest = async (e) => {
    e.stopPropagation();
    const granted = await requestNotificationPermission();
    if (!granted) {
      toast.warning('Notifications are blocked — click the 🔒 lock icon in your browser address bar.', { autoClose: 6000 });
      return;
    }
    fireTestNow(meeting);
    setOpen(false);
  };

  const activeLabel = REMINDER_OPTIONS.find(o => o.value === current)?.label
    ?? (current ? `${current} min before` : null);

  // ── Render ─────────────────────────────────────────────────────────

  return (
    <div className="reminder-wrap" ref={dropRef}>
      {/* Trigger button */}
      <button
        className={`reminder-trigger ${current ? 'reminder-active' : ''}`}
        onClick={() => future && setOpen(v => !v)}
        id="reminder-trigger-btn"
        title={
          !future
            ? 'Meeting has passed'
            : current
              ? `Reminder: ${activeLabel}`
              : 'Set or change reminder'
        }
        disabled={loading}
        style={!future ? { opacity: 0.6, cursor: 'default' } : {}}
      >
        <HiBell className={`reminder-bell-icon ${!current ? 'muted' : ''}`} />
        <span className="reminder-trigger-label">
          {current
            ? <>🔔 {activeLabel}</>
            : future ? 'Set reminder' : 'No reminder (past)'}
        </span>
        {current && future && (
          <button
            className="reminder-remove-inline"
            onClick={handleRemove}
            title="Remove reminder"
          >
            <HiX />
          </button>
        )}
        {!current && future && (
          <HiChevronDown className={`reminder-chevron ${open ? 'open' : ''}`} />
        )}
      </button>

      {/* Dropdown — only when open and meeting is future */}
      {open && future && (
        <div className="reminder-dropdown fade-in">
          <div className="reminder-dropdown-header">
            <HiBell /> Set Reminder
            {current && (
              <span className="reminder-current-tag">
                Currently: {activeLabel}
              </span>
            )}
          </div>

          {/* Auto-reminder notice */}
          <div className="reminder-auto-notice">
            ✅ 15-min reminder is set automatically for all participants
          </div>

          <div className="reminder-options">
            {REMINDER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                className={`reminder-option ${current === opt.value ? 'selected' : ''}`}
                onClick={() => handleSelect(opt.value)}
                id={`reminder-opt-${opt.value}`}
              >
                {current === opt.value && <HiCheck className="reminder-check" />}
                {opt.label}
              </button>
            ))}
          </div>

          {current && (
            <div className="reminder-dropdown-footer">
              <button className="reminder-remove-btn" onClick={handleRemove} id="remove-reminder-btn">
                <HiX /> Remove reminder
              </button>
            </div>
          )}

          <div className="reminder-test-row">
            <button className="reminder-test-btn" onClick={handleTest} id="test-reminder-btn">
              🔔 Send test notification now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReminderButton;

import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';

const REMINDERS_KEY = 'meetingsync_reminders'; // { [meetingId]: minutesBefore }
const DISMISSED_KEY = 'meetingsync_dismissed';  // Set<meetingId> — user explicitly removed
const FIRED_KEY     = 'meetingsync_fired';       // Set<"id_date_min"> — already fired

/* ─── Storage helpers ─────────────────────────────────────────── */

export const getReminders = () => {
  try { return JSON.parse(localStorage.getItem(REMINDERS_KEY) || '{}'); }
  catch { return {}; }
};

const getDismissed = () => {
  try { return new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]')); }
  catch { return new Set(); }
};

const saveDismissed = (set) =>
  localStorage.setItem(DISMISSED_KEY, JSON.stringify([...set]));

export const getReminderForMeeting = (meetingId) => {
  const map = getReminders();
  return map[meetingId] ?? null;
};

export const hasBeenDismissed = (meetingId) =>
  getDismissed().has(meetingId);

/** Save a manual reminder (also clears dismissed flag) */
export const setReminder = (meetingId, minutesBefore) => {
  const map = getReminders();
  map[meetingId] = minutesBefore;
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(map));

  // Un-dismiss so it can fire again
  const dismissed = getDismissed();
  dismissed.delete(meetingId);
  saveDismissed(dismissed);
};

/** Remove reminder + mark as deliberately dismissed (won't auto-reapply) */
export const removeReminder = (meetingId) => {
  const map = getReminders();
  delete map[meetingId];
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(map));

  const dismissed = getDismissed();
  dismissed.add(meetingId);
  saveDismissed(dismissed);
};

/**
 * Auto-apply a default reminder for a future meeting if:
 *  - it has no reminder yet
 *  - user never manually dismissed it
 */
export const applyDefaultReminder = (meetingId, minutesBefore = 15) => {
  if (hasBeenDismissed(meetingId)) return; // respect user's explicit remove
  const map = getReminders();
  if (map[meetingId] != null) return;       // already has a reminder
  map[meetingId] = minutesBefore;
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(map));
};

/* ─── Notification permission ─────────────────────────────────── */

export const requestNotificationPermission = async () => {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
};

/* ─── Build a stable fire key ──────────────────────────────────── */

const makeFireKey = (meetingId, date, minutesBefore) =>
  `${meetingId}_${date}_${minutesBefore}`;

const loadFired = () => {
  try { return new Set(JSON.parse(localStorage.getItem(FIRED_KEY) || '[]')); }
  catch { return new Set(); }
};

const saveFired = (set) =>
  localStorage.setItem(FIRED_KEY, JSON.stringify([...set].slice(-200)));

/* ─── Fire a reminder ──────────────────────────────────────────── */

const fireReminder = (meeting, minutesBefore) => {
  let timeLabel = meeting.time;
  try {
    const [h, m] = meeting.time.split(':').map(Number);
    const d = new Date(); d.setHours(h, m, 0, 0);
    timeLabel = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch { /* keep raw */ }

  const label = minutesBefore <= 0
    ? 'now'
    : minutesBefore === 1 ? '1 minute' : `${minutesBefore} minutes`;

  const title = minutesBefore <= 0
    ? `🚀 Meeting starting now!`
    : `⏰ Meeting in ${label}`;
  const body = `"${meeting.title}" at ${timeLabel}`;

  // Browser notification
  if (Notification.permission === 'granted') {
    try {
      const n = new Notification(title, {
        body,
        icon: '/vite.svg',
        tag: `reminder-${meeting._id}-${minutesBefore}`,
        requireInteraction: minutesBefore <= 5, // stay until user dismisses if very soon
      });
      if (minutesBefore > 5) setTimeout(() => n.close(), 10_000);
    } catch (e) { console.warn('Notification error:', e); }
  }

  // In-app toast — always shown (plain string, no JSX — this is a .js file)
  toast.info(`${title}\n${body}`, {
    autoClose: minutesBefore <= 5 ? 12000 : 8000,
  });
};

/* ─── useReminders hook ──────────────────────────────────────────
   Polls every 30s and fires reminders.
   Also auto-applies 15-min default for all future meetings.
   ────────────────────────────────────────────────────────────── */

const isFutureMeeting = (meeting) => {
  if (!meeting?.date || !meeting?.time) return false;
  const [h, m] = meeting.time.split(':').map(Number);
  const dt = new Date(`${meeting.date}T00:00:00`);
  dt.setHours(h, m, 0, 0);
  return dt > new Date();
};

const useReminders = (meetings = []) => {
  const firedRef = useRef(loadFired());

  // Auto-apply 15-min default for all future meetings on every load
  useEffect(() => {
    meetings.forEach((m) => {
      if (isFutureMeeting(m)) {
        applyDefaultReminder(m._id, 15); // no-op if already set or dismissed
      }
    });
  }, [meetings]);

  useEffect(() => {
    if (!meetings.length) return;

    const check = () => {
      const reminders = getReminders();
      const now = new Date();

      meetings.forEach((meeting) => {
        const minutesBefore = reminders[meeting._id];
        if (minutesBefore == null) return;
        if (!meeting.date || !meeting.time) return;

        const [h, m] = meeting.time.split(':').map(Number);
        const meetingDt = new Date(`${meeting.date}T00:00:00`);
        meetingDt.setHours(h, m, 0, 0);

        const diffMs  = meetingDt - now;
        const diffMin = diffMs / 60000;

        const fireKey = makeFireKey(meeting._id, meeting.date, minutesBefore);

        // Fire when meeting is within [0, minutesBefore] minutes away
        if (diffMin >= -1 && diffMin <= minutesBefore) {
          if (!firedRef.current.has(fireKey)) {
            firedRef.current.add(fireKey);
            saveFired(firedRef.current);
            fireReminder(meeting, Math.max(0, Math.round(diffMin)));
          }
        }

        // Clear fire key after meeting is >60 min in the past (allow re-fire if rescheduled)
        if (diffMin < -60 && firedRef.current.has(fireKey)) {
          firedRef.current.delete(fireKey);
          saveFired(firedRef.current);
        }
      });
    };

    check();
    const interval = setInterval(check, 30_000);
    return () => clearInterval(interval);
  }, [meetings]);
};

export default useReminders;

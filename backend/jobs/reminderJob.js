const cron    = require('node-cron');
const Meeting = require('../models/Meeting');
const { sendReminderEmail, verifyMailer } = require('../utils/mailer');

/* ─── Tracks sent emails to avoid duplicates ──────────────────── */
const sentReminders = new Set();

/* ─── Helper: build a Date from meeting.date + meeting.time ───── */
const getMeetingDateTime = (dateStr, timeStr) => {
  try {
    const [h, m] = timeStr.split(':').map(Number);
    const dt = new Date(`${dateStr}T00:00:00`);
    dt.setHours(h, m, 0, 0);
    return dt;
  } catch {
    return null;
  }
};

/* ─── Reminder windows (minutes before) ──────────────────────── */
const REMINDER_WINDOWS = [
  { minutesBefore: 60, label: '1 hour'     },
  { minutesBefore: 15, label: '15 minutes' },
];

/* ═══════════════════════════════════════════════════════════════
   AUTO STATUS UPDATER
   Runs every minute. Updates meeting status automatically:
     scheduled  →  ongoing   (when meeting start time is reached)
     ongoing    →  completed (when meeting duration has elapsed)
   ═══════════════════════════════════════════════════════════════ */
const autoUpdateStatuses = async () => {
  try {
    const now = new Date();

    // Fetch all non-cancelled, non-completed meetings
    const meetings = await Meeting.find({
      status: { $in: ['scheduled', 'ongoing'] },
    });

    for (const meeting of meetings) {
      const startDt = getMeetingDateTime(meeting.date, meeting.time);
      if (!startDt) continue;

      const durationMins = meeting.duration || 60;
      const endDt = new Date(startDt.getTime() + durationMins * 60000);

      const diffStartMin = (startDt - now) / 60000; // negative = started already
      const diffEndMin   = (endDt   - now) / 60000; // negative = ended already

      // Meeting has started but not ended → mark ongoing
      if (diffStartMin <= 0 && diffEndMin > 0 && meeting.status === 'scheduled') {
        await Meeting.findByIdAndUpdate(meeting._id, { status: 'ongoing' });
        console.log(`🟢 Auto-marked ONGOING: "${meeting.title}"`);
      }

      // Meeting has fully ended → mark completed
      if (diffEndMin <= 0 && meeting.status !== 'completed') {
        await Meeting.findByIdAndUpdate(meeting._id, { status: 'completed' });
        console.log(`✅ Auto-marked COMPLETED: "${meeting.title}"`);
      }
    }
  } catch (err) {
    console.error('❌ Auto-status update error:', err.message);
  }
};

/* ═══════════════════════════════════════════════════════════════
   EMAIL REMINDER SENDER
   ═══════════════════════════════════════════════════════════════ */
const checkAndSendReminders = async () => {
  try {
    const now = new Date();

    const meetings = await Meeting.find({
      status: { $in: ['scheduled', 'ongoing'] },
    })
      .populate('createdBy', 'name email')
      .populate('participants', 'name email');

    for (const meeting of meetings) {
      const meetingDt = getMeetingDateTime(meeting.date, meeting.time);
      if (!meetingDt) continue;

      const diffMin = (meetingDt - now) / 60000;

      for (const { minutesBefore, label } of REMINDER_WINDOWS) {
        if (diffMin >= minutesBefore - 1 && diffMin <= minutesBefore + 1) {
          const key = `${meeting._id}_${minutesBefore}`;
          if (sentReminders.has(key)) continue;
          sentReminders.add(key);

          const organizer = meeting.createdBy;
          if (organizer?.email) {
            try {
              await sendReminderEmail(
                organizer.email,
                organizer.name || 'there',
                meeting,
                minutesBefore
              );
              console.log(`📧 Reminder (${label}) sent to host ${organizer.email} for "${meeting.title}"`);
            } catch (emailErr) {
              console.error(`❌ Email failed for host "${meeting.title}":`, emailErr.message);
              // Do not delete key here, otherwise it might retry constantly and spam participants
            }
          }

          if (meeting.participants && meeting.participants.length > 0) {
            for (const participant of meeting.participants) {
              if (participant.email) {
                try {
                  await sendReminderEmail(
                    participant.email,
                    participant.name || 'participant',
                    meeting,
                    minutesBefore
                  );
                  console.log(`📧 Reminder (${label}) sent to participant ${participant.email} for "${meeting.title}"`);
                } catch (emailErr) {
                  console.error(`❌ Email failed for participant ${participant.email} "${meeting.title}":`, emailErr.message);
                }
              }
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('❌ Reminder job error:', err.message);
  }
};

/* ═══════════════════════════════════════════════════════════════
   START JOBS
   Status auto-update always runs.
   Email reminders only run if email is configured.
   ═══════════════════════════════════════════════════════════════ */
const startReminderJob = async () => {

  // ── 1. Auto-status cron (always active, every minute) ────────
  cron.schedule('* * * * *', () => {
    autoUpdateStatuses();
  });
  console.log('🔄 Auto-status updater started (scheduled → ongoing → completed)');

  // Run once immediately on startup to catch any missed updates
  autoUpdateStatuses();

  // ── 2. Email reminders (only if Gmail is configured) ─────────
  const emailReady = await verifyMailer();
  if (!emailReady) {
    console.warn('⚠️  Email reminders disabled (add EMAIL_USER + EMAIL_PASS to .env)');
    return;
  }

  cron.schedule('* * * * *', () => {
    checkAndSendReminders();
  });
  console.log('🕐 Email reminder cron job started (checks every minute)');

  // Reset sent-reminders set daily at midnight
  cron.schedule('0 0 * * *', () => {
    sentReminders.clear();
    console.log('🔄 Reminder tracking reset for new day');
  });
};

module.exports = { startReminderJob };

const nodemailer = require('nodemailer');

/* ─── Lazy transporter — created on first use so .env is always loaded ── */
let _transporter = null;
const getTransporter = () => {
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
  return _transporter;
};

/* ─── Format helpers ───────────────────────────────────────────── */
const formatTime = (timeStr) => {
  try {
    const [h, m] = timeStr.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch {
    return timeStr;
  }
};

const formatDate = (dateStr) => {
  try {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

const formatDuration = (mins) => {
  if (!mins) return '60 minutes';
  if (mins < 60) return `${mins} minutes`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h} hour${h > 1 ? 's' : ''}`;
};

/* ─── HTML Email Template ──────────────────────────────────────── */
const buildEmailHTML = (meeting, minutesBefore) => {
  const timeLabel = formatTime(meeting.time);
  const dateLabel = formatDate(meeting.date);
  const duration  = formatDuration(meeting.duration);
  const location  = meeting.location || 'Online';
  const link      = meeting.meetingLink || '';

  const urgencyText = minutesBefore <= 5
    ? '🚨 Starting very soon!'
    : minutesBefore <= 15
    ? '⏰ Starting in 15 minutes'
    : `⏰ Starting in ${minutesBefore} minutes`;

  const urgencyColor = minutesBefore <= 5 ? '#ef4444' : '#6366f1';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Meeting Reminder — MeetSync</title>
</head>
<body style="margin:0;padding:0;background:#0a0a1a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a1a;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);border-radius:16px 16px 0 0;padding:32px 40px;text-align:center;">
              <div style="font-size:36px;margin-bottom:8px;">📅</div>
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:-0.5px;">MeetSync</h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.8);font-size:14px;">Meeting Reminder</p>
            </td>
          </tr>

          <!-- Urgency Banner -->
          <tr>
            <td style="background:${urgencyColor};padding:12px 40px;text-align:center;">
              <p style="margin:0;color:#ffffff;font-size:15px;font-weight:600;">${urgencyText}</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:#12122a;padding:36px 40px;border-radius:0 0 16px 16px;">

              <!-- Meeting Title -->
              <h2 style="margin:0 0 24px;color:#f1f5f9;font-size:22px;font-weight:700;border-bottom:1px solid rgba(255,255,255,0.08);padding-bottom:16px;">
                ${meeting.title}
              </h2>

              <!-- Details Grid -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                    <span style="color:#6366f1;font-size:18px;">🗓️</span>
                    <span style="color:#94a3b8;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-left:10px;">Date</span>
                    <br/>
                    <span style="color:#f1f5f9;font-size:15px;margin-left:28px;">${dateLabel}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                    <span style="color:#06b6d4;font-size:18px;">🕐</span>
                    <span style="color:#94a3b8;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-left:10px;">Time</span>
                    <br/>
                    <span style="color:#f1f5f9;font-size:15px;margin-left:28px;">${timeLabel}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                    <span style="color:#10b981;font-size:18px;">⏱️</span>
                    <span style="color:#94a3b8;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-left:10px;">Duration</span>
                    <br/>
                    <span style="color:#f1f5f9;font-size:15px;margin-left:28px;">${duration}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 0;${link ? 'border-bottom:1px solid rgba(255,255,255,0.06);' : ''}">
                    <span style="color:#f59e0b;font-size:18px;">📍</span>
                    <span style="color:#94a3b8;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-left:10px;">Location</span>
                    <br/>
                    <span style="color:#f1f5f9;font-size:15px;margin-left:28px;">${location}</span>
                  </td>
                </tr>
                ${meeting.description ? `
                <tr>
                  <td style="padding:10px 0;">
                    <span style="color:#8b5cf6;font-size:18px;">📝</span>
                    <span style="color:#94a3b8;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-left:10px;">Description</span>
                    <br/>
                    <span style="color:#cbd5e1;font-size:14px;margin-left:28px;line-height:1.5;">${meeting.description}</span>
                  </td>
                </tr>` : ''}
              </table>

              <!-- Join Button -->
              ${link ? `
              <div style="text-align:center;margin-top:28px;">
                <a href="${link}" target="_blank"
                   style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:10px;font-size:15px;font-weight:600;letter-spacing:0.3px;">
                  🔗 Join Meeting
                </a>
              </div>` : ''}

              <!-- Footer -->
              <div style="margin-top:32px;padding-top:24px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
                <p style="margin:0;color:#475569;font-size:12px;">
                  This reminder was sent by <strong style="color:#6366f1;">MeetSync</strong> — your smart meeting scheduler.
                </p>
              </div>

            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

/* ─── Send reminder email ──────────────────────────────────────── */
const sendReminderEmail = async (toEmail, toName, meeting, minutesBefore = 15) => {
  const timeLabel    = formatTime(meeting.time);
  const urgencyText  = minutesBefore <= 5 ? 'Starting very soon' : `Starting in ${minutesBefore} minutes`;

  const mailOptions = {
    from: `"MeetSync 📅" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `⏰ Reminder: "${meeting.title}" — ${urgencyText}`,
    html: buildEmailHTML(meeting, minutesBefore),
    text: `Hi ${toName},\n\nReminder: Your meeting "${meeting.title}" is ${urgencyText}.\n\nDate: ${formatDate(meeting.date)}\nTime: ${timeLabel}\nDuration: ${formatDuration(meeting.duration)}\nLocation: ${meeting.location || 'Online'}\n${meeting.meetingLink ? `\nJoin: ${meeting.meetingLink}` : ''}\n\n— MeetSync`,
  };

  await getTransporter().sendMail(mailOptions);
};

/* ─── Verify transporter on startup ───────────────────────────── */
const verifyMailer = async () => {
  // Debug: print what was loaded from .env
  console.log('📧 EMAIL_USER:', process.env.EMAIL_USER || '(not set)');
  console.log('📧 EMAIL_PASS:', process.env.EMAIL_PASS ? `(set, ${process.env.EMAIL_PASS.length} chars)` : '(not set)');

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('⚠️  Email reminders disabled: EMAIL_USER or EMAIL_PASS not set in .env');
    return false;
  }
  try {
    await getTransporter().verify();
    console.log('✅ Email transporter connected — reminders active');
    return true;
  } catch (err) {
    console.error('❌ Email transporter failed:', err.message);
    _transporter = null; // reset so next restart tries fresh
    return false;
  }
};

/* ─── Send scheduled confirmation email ──────────────────────────── */
const sendMeetingScheduledEmail = async (toEmail, toName, meeting) => {
  const timeLabel = formatTime(meeting.time);
  
  const mailOptions = {
    from: `"MeetSync 📅" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `✅ Scheduled: "${meeting.title}"`,
    html: `
      <h2>Meeting Scheduled Successfully! 🎉</h2>
      <p>Hi ${toName},</p>
      <p>Your meeting <strong>${meeting.title}</strong> has been scheduled successfully.</p>
      <ul>
        <li><strong>Date:</strong> ${formatDate(meeting.date)}</li>
        <li><strong>Time:</strong> ${timeLabel}</li>
        <li><strong>Duration:</strong> ${formatDuration(meeting.duration)}</li>
        <li><strong>Location:</strong> ${meeting.location || 'Online'}</li>
        ${meeting.meetingLink ? `<li><strong>Link:</strong> <a href="${meeting.meetingLink}">Join Meeting</a></li>` : ''}
      </ul>
      <p>We'll send you reminders before the meeting starts!</p>
      <p>— MeetSync</p>
    `,
    text: `Hi ${toName},\n\nYour meeting "${meeting.title}" has been scheduled successfully!\n\nDate: ${formatDate(meeting.date)}\nTime: ${timeLabel}\nDuration: ${formatDuration(meeting.duration)}\nLocation: ${meeting.location || 'Online'}\n${meeting.meetingLink ? `\nJoin: ${meeting.meetingLink}` : ''}\n\n— MeetSync`,
  };

  await getTransporter().sendMail(mailOptions);
  console.log(`📧 Meeting Scheduled Email sent to ${toEmail} for "${meeting.title}"`);
};

module.exports = { sendReminderEmail, sendMeetingScheduledEmail, verifyMailer };

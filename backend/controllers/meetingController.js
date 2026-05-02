const Meeting = require('../models/Meeting');
const { sendMeetingScheduledEmail } = require('../utils/mailer');

// @desc  Get all meetings for logged-in user (created by or participant)
// @route GET /api/meetings
// @access Private
const getMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find({
      $or: [{ createdBy: req.user._id }, { participants: req.user._id }],
    })
      .populate('createdBy', 'name email')
      .populate('participants', 'name email')
      .sort({ date: 1, time: 1 });

    res.json({ success: true, count: meetings.length, meetings });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc  Create a new meeting
// @route POST /api/meetings
// @access Private
const createMeeting = async (req, res) => {
  try {
    const { title, description, date, time, duration, location, meetingLink, participants, status } = req.body;

    if (!title || !date || !time) {
      return res.status(400).json({ message: 'Title, date and time are required' });
    }

    const meeting = await Meeting.create({
      title,
      description,
      date,
      time,
      duration: duration || 60,
      location: location || 'Online',
      meetingLink: meetingLink || '',
      participants: participants || [],
      createdBy: req.user._id,
      status: status || 'scheduled',
    });

    const populated = await Meeting.findById(meeting._id)
      .populate('createdBy', 'name email')
      .populate('participants', 'name email');

    // Send confirmation email to host
    if (populated.createdBy && populated.createdBy.email) {
      try {
        await sendMeetingScheduledEmail(
          populated.createdBy.email,
          populated.createdBy.name || 'there',
          populated
        );
      } catch (emailErr) {
        console.error(`❌ Failed to send scheduled confirmation email to ${populated.createdBy.email}:`, emailErr.message);
      }
    }

    // Send confirmation email to participants
    if (populated.participants && populated.participants.length > 0) {
      for (const participant of populated.participants) {
        if (participant.email) {
          try {
            await sendMeetingScheduledEmail(
              participant.email,
              participant.name || 'participant',
              populated
            );
          } catch (emailErr) {
            console.error(`❌ Failed to send scheduled confirmation email to ${participant.email}:`, emailErr.message);
          }
        }
      }
    }

    res.status(201).json({ success: true, meeting: populated });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc  Get single meeting by ID
// @route GET /api/meetings/:id
// @access Private
const getMeetingById = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('participants', 'name email');

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    // Check if user has access
    const isCreator = meeting.createdBy._id.toString() === req.user._id.toString();
    const isParticipant = meeting.participants.some(
      (p) => p._id.toString() === req.user._id.toString()
    );

    if (!isCreator && !isParticipant) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ success: true, meeting });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc  Update a meeting
// @route PUT /api/meetings/:id
// @access Private
const updateMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    if (meeting.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the meeting creator can update it' });
    }

    const { title, description, date, time, duration, location, meetingLink, participants, status } = req.body;

    meeting.title = title || meeting.title;
    meeting.description = description !== undefined ? description : meeting.description;
    meeting.date = date || meeting.date;
    meeting.time = time || meeting.time;
    meeting.duration = duration || meeting.duration;
    meeting.location = location || meeting.location;
    meeting.meetingLink = meetingLink !== undefined ? meetingLink : meeting.meetingLink;
    meeting.participants = participants !== undefined ? participants : meeting.participants;
    meeting.status = status || meeting.status;

    await meeting.save();

    const updated = await Meeting.findById(meeting._id)
      .populate('createdBy', 'name email')
      .populate('participants', 'name email');

    res.json({ success: true, meeting: updated });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc  Delete a meeting
// @route DELETE /api/meetings/:id
// @access Private
const deleteMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    if (meeting.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the meeting creator can delete it' });
    }

    await meeting.deleteOne();
    res.json({ success: true, message: 'Meeting deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

module.exports = { getMeetings, createMeeting, getMeetingById, updateMeeting, deleteMeeting };

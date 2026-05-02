const express = require('express');
const router = express.Router();
const {
  getMeetings,
  createMeeting,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
} = require('../controllers/meetingController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect); // All meeting routes are protected

router.route('/').get(getMeetings).post(createMeeting);
router.route('/:id').get(getMeetingById).put(updateMeeting).delete(deleteMeeting);

module.exports = router;

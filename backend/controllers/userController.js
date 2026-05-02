const User = require('../models/User');

// @desc  Get all users (for participant selection)
// @route GET /api/users
// @access Private
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select('name email _id');
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc  Get user by ID
// @route GET /api/users/:id
// @access Private
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('name email _id');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

module.exports = { getAllUsers, getUserById };

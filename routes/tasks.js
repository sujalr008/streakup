const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Task = require('../models/task-model');
const User = require('../models/user-model');
const { updateStreak } = require('../utils/streak');

// Middleware to verify token
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// GET today's tasks
router.get('/', auth, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const tasks = await Task.find({ userId: req.user.userId, date: today });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ADD task
router.post('/', auth, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const task = new Task({ ...req.body, userId: req.user.userId, date: today });
    await task.save();
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// COMPLETE task
router.patch('/:id', auth, async (req, res) => {
  try {
    const existingTask = await Task.findById(req.params.id);
if (!existingTask) return res.status(404).json({ error: 'Task not found' });

const wasCompleted = existingTask.completed;
const willBeCompleted = req.body.completed;

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { completed: willBeCompleted },
      { new: true }
    );

    let user = await User.findById(req.user.userId);
    let newRewards = [];

    if (willBeCompleted && !wasCompleted) {
      // Task just got completed: add points + update streak
      user.totalPoints += task.points;

      const rewardsBefore = user.rewards.length;
      user = updateStreak(user);
      newRewards = user.rewards.slice(rewardsBefore);

      await user.save();
    } else if (!willBeCompleted && wasCompleted) {
      // Task just got un-completed: remove points
      user.totalPoints = Math.max(0, user.totalPoints - task.points);
      await user.save();
    }

    res.json({ task, streak: user.streak, totalPoints: user.totalPoints, newRewards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;
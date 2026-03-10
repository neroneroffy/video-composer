import express from 'express';
import { tasksRepo } from '../db/repository.js';

const router = express.Router();

// Get task status
router.get('/:id/status', (req, res) => {
  try {
    const task = tasksRepo.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get tasks by project
router.get('/project/:projectId', (req, res) => {
  try {
    const tasks = tasksRepo.findByProjectId(req.params.projectId);
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

import express from 'express';
import fs from 'fs';
import { recordsRepo, logsRepo, videosRepo } from '../db/repository.js';

const router = express.Router();

// Get all records
router.get('/', (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const offset = (page - 1) * pageSize;
    const records = recordsRepo.findAll(parseInt(pageSize), parseInt(offset));
    const total = recordsRepo.count();

    res.json({
      data: records,
      pagination: {
        current: parseInt(page),
        pageSize: parseInt(pageSize),
        total
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get record by ID
router.get('/:id', (req, res) => {
  try {
    const record = recordsRepo.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Get associated video
    if (record.video_id) {
      record.video = videosRepo.findById(record.video_id);
    }

    // Get logs
    record.logs = logsRepo.findByRecordId(req.params.id);

    // Parse config
    if (record.config) {
      try {
        record.config = JSON.parse(record.config);
      } catch {
        record.config = {};
      }
    }

    res.json(record);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete record
router.delete('/:id', (req, res) => {
  try {
    const record = recordsRepo.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // Delete associated video file
    if (record.video_id) {
      const video = videosRepo.findById(record.video_id);
      if (video && video.file_path) {
        try {
          if (fs.existsSync(video.file_path)) {
            fs.unlinkSync(video.file_path);
          }
        } catch (e) {
          console.error('Error deleting video file:', e);
        }
      }
      videosRepo.delete(record.video_id);
    }

    recordsRepo.delete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get record logs
router.get('/:id/logs', (req, res) => {
  try {
    const logs = logsRepo.findByRecordId(req.params.id);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rerun generation
router.post('/:id/rerun', (req, res) => {
  try {
    const record = recordsRepo.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }

    // TODO: Implement rerun logic
    // This would create a new generation with the same parameters

    res.status(501).json({ error: 'Not implemented yet' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

import express from 'express';
import { videosRepo } from '../db/repository.js';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Get video by ID
router.get('/:id', (req, res) => {
  try {
    const video = videosRepo.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json(video);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Download video
router.get('/:id/download', (req, res) => {
  try {
    const video = videosRepo.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!fs.existsSync(video.file_path)) {
      return res.status(404).json({ error: 'Video file not found' });
    }

    const filename = path.basename(video.file_path);
    res.download(video.file_path, filename);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Stream video
router.get('/:id/stream', (req, res) => {
  try {
    const video = videosRepo.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    if (!fs.existsSync(video.file_path)) {
      return res.status(404).json({ error: 'Video file not found' });
    }

    const stat = fs.statSync(video.file_path);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;
      const file = fs.createReadStream(video.file_path, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4'
      });

      file.pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4'
      });

      fs.createReadStream(video.file_path).pipe(res);
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

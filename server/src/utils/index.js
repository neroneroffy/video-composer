import fs from 'fs';
import path from 'path';

// Ensure directory exists
export function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Format file size
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Format duration
export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Parse config JSON safely
export function parseConfig(configStr) {
  if (!configStr) return {};
  try {
    return JSON.parse(configStr);
  } catch {
    return {};
  }
}

// Generate unique filename
export function generateFilename(ext = 'mp4') {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${timestamp}_${random}.${ext}`;
}

// Get file extension
export function getExt(filename) {
  return path.extname(filename).toLowerCase().slice(1);
}

// Check if valid image
export function isValidImage(filename) {
  const validExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
  return validExts.includes(getExt(filename));
}

// Delete file if exists
export function deleteFileIfExists(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
  } catch (error) {
    console.error('Error deleting file:', error);
  }
  return false;
}

// Sleep utility
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export default {
  ensureDir,
  formatFileSize,
  formatDuration,
  parseConfig,
  generateFilename,
  getExt,
  isValidImage,
  deleteFileIfExists,
  sleep
};

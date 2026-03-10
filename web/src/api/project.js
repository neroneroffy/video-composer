import request from '../utils/request';

const BASE_URL = '/projects';
const TASKS_URL = '/tasks';

export const projectApi = {
  // Get all projects
  getAll: () => request.get(BASE_URL),

  // Get project by ID
  getById: (id) => request.get(`${BASE_URL}/${id}`),

  // Create project
  create: (data) => request.post(BASE_URL, data),

  // Update project
  update: (id, data) => request.put(`${BASE_URL}/${id}`, data),

  // Delete project
  delete: (id) => request.delete(`${BASE_URL}/${id}`),

  // Parse markdown
  parse: (id) => request.post(`${BASE_URL}/${id}/parse`),

  // Generate TTS
  generateTTS: (id) => request.post(`${BASE_URL}/${id}/generate-tts`),

  // Render video (async, returns task_id)
  render: (id) => request.post(`${BASE_URL}/${id}/render`),

  // Get task status
  getTaskStatus: (taskId) => request.get(`${TASKS_URL}/${taskId}/status`)
};

export default projectApi;

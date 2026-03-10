import request from '../utils/request';

const BASE_URL = '/records';

export const recordApi = {
  // Get all records
  getAll: (page = 1, pageSize = 10) =>
    request.get(BASE_URL, { params: { page, pageSize } }),

  // Get record by ID
  getById: (id) => request.get(`${BASE_URL}/${id}`),

  // Delete record
  delete: (id) => request.delete(`${BASE_URL}/${id}`),

  // Get record logs
  getLogs: (id) => request.get(`${BASE_URL}/${id}/logs`),

  // Rerun generation
  rerun: (id) => request.post(`${BASE_URL}/${id}/rerun`)
};

export default recordApi;

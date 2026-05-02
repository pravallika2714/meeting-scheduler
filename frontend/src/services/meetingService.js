import api from './api';

export const getMeetings = () => api.get('/meetings');
export const getMeetingById = (id) => api.get(`/meetings/${id}`);
export const createMeeting = (data) => api.post('/meetings', data);
export const updateMeeting = (id, data) => api.put(`/meetings/${id}`, data);
export const deleteMeeting = (id) => api.delete(`/meetings/${id}`);
export const getAllUsers = () => api.get('/users');

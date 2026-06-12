const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

const request = async (method, path, body = null, token = null) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const config = { method, headers };
  if (body) config.body = JSON.stringify(body);

  const res = await fetch(`${API_URL}${path}`, config);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
};

const getToken = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('cp_token');
};

export const authApi = {
  register: (name, email, password) =>
    request('POST', '/auth/register', { name, email, password }),

  login: (email, password) =>
    request('POST', '/auth/login', { email, password }),

  getProfile: () =>
    request('GET', '/auth/profile', null, getToken()),

  updateProfile: (name) =>
    request('PUT', '/auth/profile', { name }, getToken()),
};

export const appsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request('GET', `/applications${qs ? '?' + qs : ''}`, null, getToken());
  },

  get: (id) =>
    request('GET', `/applications/${id}`, null, getToken()),

  create: (data) =>
    request('POST', '/applications', data, getToken()),

  update: (id, data) =>
    request('PUT', `/applications/${id}`, data, getToken()),

  delete: (id) =>
    request('DELETE', `/applications/${id}`, null, getToken()),
};

export const resumeApi = {
  getUploadUrl: (fileName, fileType) =>
    request('POST', '/resume/upload-url', { fileName, fileType }, getToken()),

  upload: async (file) => {
    
    const { uploadUrl, key, publicUrl } = await resumeApi.getUploadUrl(file.name, file.type);

    
    const uploadRes = await fetch(uploadUrl, {
      method: 'PUT',
      body: file,
      headers: { 'Content-Type': 'application/pdf' },
    });

    if (!uploadRes.ok) throw new Error('Failed to upload file to storage.');

    
    return resumeApi.confirm(key);
  },

  confirm: (key) =>
    request('POST', '/resume/confirm', { key }, getToken()),

  getUrl: () =>
    request('GET', '/resume', null, getToken()),

  delete: () =>
    request('DELETE', '/resume', null, getToken()),
};

export const aiApi = {
  analyze: (resumeText, jobDescription) =>
    request('POST', '/ai/analyze', { resumeText, jobDescription }, getToken()),
};

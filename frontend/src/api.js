async function request(method, url, body, isForm = false) {
  const opts = { method, credentials: 'same-origin', headers: {} };
  if (body !== undefined) {
    if (isForm) opts.body = body;
    else {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch(url, opts);
  if (res.status === 401 && !url.startsWith('/api/auth/')) {
    window.dispatchEvent(new Event('mt-unauthorized'));
  }
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).message || msg; } catch { /* no body */ }
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export const imageUrl = (id) => `/api/images/${id}/raw`;

export const api = {
  me: () => request('GET', '/api/auth/me'),
  login: (username, password) => request('POST', '/api/auth/login', { username, password }),
  register: (username, password) => request('POST', '/api/auth/register', { username, password }),
  logout: () => request('POST', '/api/auth/logout'),

  dates: () => request('GET', '/api/days'),
  getDay: (date) => request('GET', `/api/days/${date}`),
  putDay: (date, day) => request('PUT', `/api/days/${date}`, day),
  summary: (year, month) => request('GET', `/api/days/summary?year=${year}&month=${month}`),

  dayImages: (date) => request('GET', `/api/images?date=${date}`),
  notebookImages: () => request('GET', '/api/images/notebook'),
  uploadImages: (files, { date, folderId, notebook } = {}) => {
    const form = new FormData();
    [...files].forEach((f) => form.append('files', f));
    if (date) form.append('date', date);
    if (folderId != null) form.append('folderId', folderId);
    if (notebook) form.append('notebook', 'true');
    return request('POST', '/api/images', form, true);
  },
  moveImage: (id, folderId) => request('PUT', `/api/images/${id}/move`, { folderId }),
  deleteImage: (id) => request('DELETE', `/api/images/${id}`),

  nodes: () => request('GET', '/api/nodes'),
  getNode: (id) => request('GET', `/api/nodes/${id}`),
  createNode: (parentId, type, name) => request('POST', '/api/nodes', { parentId, type, name }),
  updateNode: (id, patch) => request('PUT', `/api/nodes/${id}`, patch),
  deleteNode: (id) => request('DELETE', `/api/nodes/${id}`),
};

// обертка REST API
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

export const boardsApi = {
  async getState(id) {
    const res = await fetch(`${API_BASE}/v1/boards/${id}/state`);
    if (!res.ok) throw new Error(`getState ${res.status}`);
    return res.json();
  },
  async patchCells(id, body) {
    const res = await fetch(`${API_BASE}/v1/boards/${id}/cells`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`patchCells ${res.status}`);
    return res.json();
  },
  async start(id) { return postCmd(id, 'start'); },
  async pause(id) { return postCmd(id, 'pause'); },
  async step(id) { return postCmd(id, 'step'); },
  async reset(id) { return postCmd(id, 'reset'); },
};

async function postCmd(id, cmd) {
  const res = await fetch(`${API_BASE}/v1/boards/${id}/${cmd}`, { method: 'POST' });
  if (!res.ok) throw new Error(`${cmd} failed ${res.status}`);
  return res.json();
}

/**
 * API helper for the Smart Job Application Assistant
 */

const API_BASE = '/api';

/**
 * Analyze resume + job description (text input)
 */
export const analyzeApplication = async ({ resumeText, jobDescription }, token) => {
  const response = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ resumeText, jobDescription })
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Analysis failed');
  return data;
};

/**
 * Analyze resume from PDF upload
 */
export const analyzeFromPDF = async ({ pdfFile, jobDescription }, token) => {
  const formData = new FormData();
  formData.append('resume', pdfFile);
  formData.append('jobDescription', jobDescription);

  const response = await fetch(`${API_BASE}/analyze/pdf`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'PDF analysis failed');
  return data;
};

/**
 * Health check
 */
export const checkHealth = async () => {
  const response = await fetch(`${API_BASE}/health`); // Health remains public
  return response.json();
};

/* ─────────────────────────────────────────────────────────────
   APPLICATION TRACKER — PostgreSQL-backed
───────────────────────────────────────────────────────────── */

export const fetchApplications = async (token) => {
  const res = await fetch(`${API_BASE}/tracker`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Failed to fetch applications');
  return res.json();
};

export const addApplication = async ({ company, role, status, date }, token) => {
  const res = await fetch(`${API_BASE}/tracker`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ company, role, status, date })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to add application');
  return data;
};

export const updateApplicationStatus = async (id, status, token) => {
  const res = await fetch(`${API_BASE}/tracker/${id}`, {
    method: 'PATCH',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update status');
  return data;
};

export const deleteApplication = async (id, token) => {
  const res = await fetch(`${API_BASE}/tracker/${id}`, { 
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Failed to delete application');
  return res.json();
};

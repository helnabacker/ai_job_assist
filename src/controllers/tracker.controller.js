const db = require('../db');

/* ── GET /api/tracker ─────────────────────────────── */
const getAll = async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM job_applications WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('[Tracker] getAll error:', err.message);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
};

/* ── POST /api/tracker ────────────────────────────── */
const create = async (req, res) => {
  const { company, role, status = 'applied', date } = req.body;

  if (!company?.trim() || !role?.trim() || !date) {
    return res.status(400).json({ error: 'company, role, and date are required' });
  }

  try {
    const { rows } = await db.query(
      `INSERT INTO job_applications (user_id, company, role, status, date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.user.id, company.trim(), role.trim(), status, date]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[Tracker] create error:', err.message);
    res.status(500).json({ error: 'Failed to create application' });
  }
};

/* ── PATCH /api/tracker/:id ───────────────────────── */
const updateStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const valid = ['saved', 'applied', 'interview', 'offer', 'rejected'];
  if (!status || !valid.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${valid.join(', ')}` });
  }

  try {
    const { rows } = await db.query(
      `UPDATE job_applications SET status = $1 WHERE id = $2 AND user_id = $3 RETURNING *`,
      [status, id, req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Application not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('[Tracker] updateStatus error:', err.message);
    res.status(500).json({ error: 'Failed to update status' });
  }
};

/* ── DELETE /api/tracker/:id ──────────────────────── */
const remove = async (req, res) => {
  const { id } = req.params;
  try {
    const { rowCount } = await db.query(
      'DELETE FROM job_applications WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Application not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('[Tracker] remove error:', err.message);
    res.status(500).json({ error: 'Failed to delete application' });
  }
};

module.exports = { getAll, create, updateStatus, remove };

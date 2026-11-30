const router = require('express').Router();
const requireAdmin = require('../middleware/auth');

// GET /api/animals
router.get('/animals', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { page = 1, limit = 20, category, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let sql = 'SELECT * FROM animals WHERE 1=1';
    const params = [];
    if (category) { sql += ' AND category = ?'; params.push(category); }
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [animals] = await db.query(sql, params);
    res.json({ success: true, data: animals });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/stats
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [[counts]] = await db.query(`
      SELECT
        COUNT(*) as totalAnimals,
        SUM(status='available') as available,
        SUM(status='reserved') as reserved,
        SUM(status='sold') as sold,
        SUM(acquisition_cost + feed_cost + vet_cost) as totalPurchases
      FROM animals
    `);
    const [[sales]] = await db.query(`
      SELECT COALESCE(SUM(sale_price),0) as totalSales, COALESCE(SUM(net_profit),0) as netProfit
      FROM transactions
    `);
    res.json({ success: true, data: { ...counts, ...sales, pendingInquiries: 14 } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/animals/:id/status
router.put('/animals/:id/status', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { status } = req.body;
    if (!['available', 'reserved', 'sold'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }
    await db.query('UPDATE animals SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/animals
router.post('/animals', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const {
      tag_id, name, category, breed, breed_ur, status, price,
      weight_kg, age_years, teeth, milk_yield_liters, lactation_stage,
      location, image_url, description, acquisition_cost, feed_cost, vet_cost
    } = req.body;

    const [result] = await db.query(`
      INSERT INTO animals (tag_id, name, category, breed, breed_ur, status, price,
        weight_kg, age_years, teeth, milk_yield_liters, lactation_stage,
        location, image_url, description, acquisition_cost, feed_cost, vet_cost)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `, [tag_id, name, category, breed, breed_ur, status || 'available', price,
        weight_kg, age_years, teeth, milk_yield_liters, lactation_stage,
        location, image_url, description, acquisition_cost || 0, feed_cost || 0, vet_cost || 0]);

    res.json({ success: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/animals/:id
router.delete('/animals/:id', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    await db.query('DELETE FROM animals WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;

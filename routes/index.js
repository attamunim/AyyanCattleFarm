const router = require('express').Router();

// Homepage / listings
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { category, maxPrice, breed, status } = req.query;

    let sql = 'SELECT * FROM animals WHERE 1=1';
    const params = [];

    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (breed && breed !== 'all') {
      sql += ' AND breed LIKE ?';
      params.push(`%${breed}%`);
    }
    if (maxPrice && maxPrice !== 'any') {
      const priceMap = { '300k': 300000, '600k': 600000, '1m': 1000000 };
      if (priceMap[maxPrice]) {
        sql += ' AND price <= ?';
        params.push(priceMap[maxPrice]);
      }
    }
    if (status && status !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY created_at DESC LIMIT 12';
    const [animals] = await db.query(sql, params);

    // Total count for display
    const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM animals');

    res.render('index', { animals, query: req.query, totalAnimals: total });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database error: ' + err.message);
  }
});

// All animals (same as home with no limit)
router.get('/animals', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { category, maxPrice, breed, status } = req.query;

    let sql = 'SELECT * FROM animals WHERE 1=1';
    const params = [];

    if (category && category !== 'all') { sql += ' AND category = ?'; params.push(category); }
    if (breed && breed !== 'all') { sql += ' AND breed LIKE ?'; params.push(`%${breed}%`); }
    if (maxPrice && maxPrice !== 'any') {
      const priceMap = { '300k': 300000, '600k': 600000, '1m': 1000000 };
      if (priceMap[maxPrice]) { sql += ' AND price <= ?'; params.push(priceMap[maxPrice]); }
    }
    if (status && status !== 'all') { sql += ' AND status = ?'; params.push(status); }

    sql += ' ORDER BY created_at DESC';
    const [animals] = await db.query(sql, params);
    const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM animals');

    res.render('index', { animals, query: req.query, totalAnimals: total });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database error: ' + err.message);
  }
});

// Animal detail page
router.get('/animals/:tag_id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [rows] = await db.query('SELECT * FROM animals WHERE tag_id = ?', [req.params.tag_id]);
    if (!rows.length) return res.status(404).send('<h1>Animal not found</h1><a href="/">← Back</a>');
    const animal = rows[0];
    res.render('animal-detail', { animal });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database error: ' + err.message);
  }
});

module.exports = router;

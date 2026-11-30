const router = require('express').Router();
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const requireAdmin = require('../middleware/auth');
const multer = require('multer');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    cb(null, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)),
});
const uploadPhoto = (req, res, next) =>
  upload.single('image')(req, res, (err) => {
    if (err) {
      req.flash('error', err.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 5 MB or smaller.' : 'Photo upload failed.');
      return res.redirect('/admin/dashboard');
    }
    next();
  });

// Store the uploaded photo in MySQL (Railway disks are ephemeral) and return its public path
async function savePhoto(db, animalId, file) {
  await db.query(
    `INSERT INTO animal_images (animal_id, mime, data) VALUES (?,?,?)
     ON DUPLICATE KEY UPDATE mime = VALUES(mime), data = VALUES(data)`,
    [animalId, file.mimetype, file.buffer]
  );
  const path = `/animal-image/${animalId}?v=${Date.now()}`;
  await db.query('UPDATE animals SET image_url = ? WHERE id = ?', [path, animalId]);
}

// Business Translations (English & Normal Business Urdu)
const t = {
  en: {
    title: "Ayyan Cattle Farm - Admin Dashboard",
    adminTitle: "Ayyan Farm Admin",
    location: "Shorkot, Jhang",
    dashboard: "Dashboard",
    livestock: "Livestock Lots",
    expenses: "Expense Tracker",
    sales: "Sales & P&L",
    directLinks: "Direct Links",
    publicSite: "View Public Site",
    signOut: "Sign Out",
    totalHead: "Total Head",
    activeHerd: "Active Herd",
    available: "Available",
    forSale: "For Sale",
    reserved: "Reserved",
    onHold: "On Hold",
    soldTotal: "Sold (Total)",
    dispatched: "Dispatched",
    purchases: "Purchases",
    acquisition: "Farm Acquisition",
    grossSales: "Sales (Gross)",
    turnover: "Turnover",
    netProfit: "Net Profit",
    netMargin: "Margin",
    expenseTracker: "Farm Expense Tracker & Reports",
    expenseDesc: "Track feed, veterinary, labor, utilities, maintenance, and transport expenses.",
    weeklyTotal: "Weekly Total",
    monthlyTotal: "Monthly Total",
    recordExpense: "Record New Farm Expense",
    expenseTitle: "Expense Title *",
    category: "Category *",
    amount: "Amount (PKR) *",
    date: "Date *",
    saveExpense: "Save Expense",
    dateCol: "Date",
    titleCol: "Title / Description",
    catCol: "Category",
    amountCol: "Amount (PKR)",
    actionCol: "Action",
    inventoryControl: "Inventory Control",
    livestockMgmt: "Livestock Lots Management",
    inventoryDesc: "Add, update, or remove cattle, buffaloes, and goats.",
    addAnimal: "Add New Animal",
    tagId: "Tag ID",
    animalBreed: "Animal / Breed",
    pricePkr: "Price (PKR)",
    status: "Status",
    actions: "Actions",
    revenueRealization: "Revenue Realization",
    salesLedger: "Recent Sales & Net Profit Ledger",
    salesDesc: "Audit of sold animal lots, acquisition cost, and net realized profit.",
    saleId: "Sale ID / Tag",
    animalDetails: "Animal Details",
    buyer: "Buyer",
    costBasis: "Cost Basis",
    salePrice: "Sale Price",
    settlement: "Settlement"
  },
  ur: {
    title: "ایان کیٹل فارم - انتظامی ڈیش بورڈ",
    adminTitle: "ایان فارم ایڈمن",
    location: "شورکوٹ، جھنگ",
    dashboard: "ڈیش بورڈ",
    livestock: "جانوروں کی فہرست",
    expenses: "اخراجات کا ریکارڈ",
    sales: "فروخت اور منافع",
    directLinks: "روابط",
    publicSite: "عوامی ویب سائٹ دیکھیں",
    signOut: "لاگ آؤٹ",
    totalHead: "کل جانور",
    activeHerd: "موجودہ ریوڑ",
    available: "دستیاب",
    forSale: "برائے فروخت",
    reserved: "بک شدہ",
    onHold: "بیعانہ موصول",
    soldTotal: "فروخت شدہ",
    dispatched: "ڈیلیورڈ",
    purchases: "خرید لاگت",
    acquisition: "خریداری قیمت",
    grossSales: "کل فروخت",
    turnover: "آمدنی",
    netProfit: "خالص منافع",
    netMargin: "منافع مارجن",
    expenseTracker: "فارم کے اخراجات کا ریکارڈ (ہفتہ وار / ماہانہ)",
    expenseDesc: "خوراک، ڈاکٹر، مزدوری، بجلی، اور دیگر فارم کے روزمرہ اخراجات کا حساب۔",
    weeklyTotal: "ہفتہ وار کل",
    monthlyTotal: "ماہانہ کل",
    recordExpense: "نیا خرچ درج کریں",
    expenseTitle: "عنوان / تفصیل *",
    category: "قسم *",
    amount: "رقم (روپے) *",
    date: "تاریخ *",
    saveExpense: "خرچ محفوظ کریں",
    dateCol: "تاریخ",
    titleCol: "عنوان / تفصیل",
    catCol: "قسم",
    amountCol: "رقم (روپے)",
    actionCol: "حذف",
    inventoryControl: "جانوروں کا سٹاک",
    livestockMgmt: "جانوروں کی فہرست اور انتظام",
    inventoryDesc: "گائے، بھینس، بکرے اور دیگر جانور شامل کریں یا تبدیل کریں۔",
    addAnimal: "نیا جانور شامل کریں",
    tagId: "ٹیگ نمبر",
    animalBreed: "جانور / نسل",
    pricePkr: "قیمت (روپے)",
    status: "حیثیت",
    actions: "اقدامات",
    revenueRealization: "آمدنی اور نفع",
    salesLedger: "حالیہ فروخت اور منافع کا کھاتہ",
    salesDesc: "فروخت شدہ جانوروں، خریداری لاگت اور خالص منافع کا تفصیلی ریکارڈ۔",
    saleId: "رسید / ٹیگ",
    animalDetails: "جانور کی تفصیل",
    buyer: "خریدار",
    costBasis: "لاگت",
    salePrice: "فروخت قیمت",
    settlement: "ادائیگی طریقہ"
  }
};

// Brute-force protection: Max 10 attempts per 15 minutes per IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts from this IP, please try again after 15 minutes.',
  handler: (req, res, next, options) => {
    req.flash('error', options.message);
    res.status(429).redirect('/admin/login');
  },
});

// GET /admin → redirect to dashboard or login
router.get('/', (req, res) => {
  if (req.session && req.session.adminId) return res.redirect('/admin/dashboard');
  res.redirect('/admin/login');
});

// GET /admin/login
router.get('/login', (req, res) => {
  if (req.session && req.session.adminId) return res.redirect('/admin/dashboard');
  res.render('login', {
    error: req.flash('error'),
    csrfToken: req.csrfToken ? req.csrfToken() : '',
  });
});

// POST /admin/login (with rate limiting)
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { username, password } = req.body;

    if (!username || !password) {
      req.flash('error', 'Please provide username and password.');
      return res.redirect('/admin/login');
    }

    const [rows] = await db.query('SELECT * FROM admin_users WHERE username = ?', [String(username).trim()]);
    if (!rows.length) {
      req.flash('error', 'Invalid username or password.');
      return res.redirect('/admin/login');
    }
    const user = rows[0];
    const match = await bcrypt.compare(String(password), user.password_hash);
    if (!match) {
      req.flash('error', 'Invalid username or password.');
      return res.redirect('/admin/login');
    }
    req.session.adminId = user.id;
    req.session.adminName = user.name;
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error('Login error:', err);
    req.flash('error', 'Login Error: ' + err.message);
    res.redirect('/admin/login');
  }
});

// GET /admin/logout
router.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

// GET /admin/dashboard
router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;

    if (req.query.lang && ['en', 'ur'].includes(req.query.lang)) {
      req.session.lang = req.query.lang;
    }
    const lang = req.session.lang || 'en';
    const tr = t[lang] || t.en;

    // KPI stats (Safe query execution)
    const [countsRows] = await db.query(`
      SELECT
        COUNT(*) as totalAnimals,
        COALESCE(SUM(status='available'), 0) as available,
        COALESCE(SUM(status='reserved'), 0) as reserved,
        COALESCE(SUM(status='sold'), 0) as sold,
        COALESCE(SUM(acquisition_cost + feed_cost + vet_cost), 0) as totalPurchases
      FROM animals
    `).catch(() => [[{ totalAnimals: 0, available: 0, reserved: 0, sold: 0, totalPurchases: 0 }]]);
    const counts = countsRows[0] || {};

    const [salesRows] = await db.query(`
      SELECT
        COALESCE(SUM(sale_price), 0) as totalSales,
        COALESCE(SUM(net_profit), 0) as netProfit
      FROM transactions
    `).catch(() => [[{ totalSales: 0, netProfit: 0 }]]);
    const sales = salesRows[0] || {};

    // Expense stats & reports (Total, Weekly, Monthly)
    const [expenseRows] = await db.query(`
      SELECT
        COALESCE(SUM(amount), 0) as totalExpenses,
        COALESCE(SUM(CASE WHEN expense_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN amount ELSE 0 END), 0) as weeklyExpenses,
        COALESCE(SUM(CASE WHEN expense_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN amount ELSE 0 END), 0) as monthlyExpenses
      FROM expenses
    `).catch(() => [[{ totalExpenses: 0, weeklyExpenses: 0, monthlyExpenses: 0 }]]);
    const expenseStats = expenseRows[0] || {};

    const [expenseCategoryBreakdown] = await db.query(`
      SELECT category, COALESCE(SUM(amount), 0) as total
      FROM expenses
      GROUP BY category
    `).catch(() => [[]]);

    const [expensesList] = await db.query(`
      SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC LIMIT 50
    `).catch(() => [[]]);

    const stats = {
      totalAnimals: Number(counts.totalAnimals || 0),
      available: Number(counts.available || 0),
      reserved: Number(counts.reserved || 0),
      sold: Number(counts.sold || 0),
      totalPurchases: Number(counts.totalPurchases || 0),
      totalSales: Number(sales.totalSales || 0),
      netProfit: Number(sales.netProfit || 0),
      totalExpenses: Number(expenseStats.totalExpenses || 0),
      weeklyExpenses: Number(expenseStats.weeklyExpenses || 0),
      monthlyExpenses: Number(expenseStats.monthlyExpenses || 0),
      pendingInquiries: 14,
    };

    // Alerts
    const [alerts] = await db.query(
      'SELECT * FROM alerts WHERE resolved = 0 ORDER BY FIELD(priority,"high","medium","low") LIMIT 3'
    ).catch(() => [[]]);

    // Recent transactions
    const [transactions] = await db.query(`
      SELECT t.*, a.name as animal_name, a.tag_id, a.category, a.breed, a.weight_kg
      FROM transactions t
      LEFT JOIN animals a ON t.animal_id = a.id
      ORDER BY t.sold_at DESC LIMIT 10
    `).catch(() => [[]]);

    // All animals for the lots table
    const [animals] = await db.query('SELECT * FROM animals ORDER BY created_at DESC').catch(() => [[]]);

    res.render('admin', {
      stats,
      alerts: alerts || [],
      transactions: transactions || [],
      animals: animals || [],
      expensesList: expensesList || [],
      expenseCategoryBreakdown: expenseCategoryBreakdown || [],
      adminName: req.session.adminName || 'Admin',
      csrfToken: req.csrfToken ? req.csrfToken() : '',
      lang,
      tr
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).send('<h1>Dashboard Error</h1><p>' + err.message + '</p><a href="/admin/dashboard">Retry</a>');
  }
});

// Helper for image URL sanitization
function sanitizeUrl(url) {
  if (!url) return null;
  const str = String(url).trim();
  if (str.startsWith('http://') || str.startsWith('https://')) {
    return str;
  }
  return null;
}

// POST /admin/animals - Add new animal
router.post('/animals', requireAdmin, uploadPhoto, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const {
      tag_id, name, category, breed, breed_ur, status, price,
      weight_kg, age_years, teeth, milk_yield_liters, lactation_stage,
      location, description, acquisition_cost, feed_cost, vet_cost
    } = req.body;

    if (!tag_id || !category || !breed || !price) {
      req.flash('error', 'Tag ID, Category, Breed, and Price are required.');
      return res.redirect('/admin/dashboard');
    }

    const cleanPrice = Math.max(0, parseFloat(price) || 0);
    const cleanAcquisition = Math.max(0, parseFloat(acquisition_cost) || 0);
    const cleanFeed = Math.max(0, parseFloat(feed_cost) || 0);
    const cleanVet = Math.max(0, parseFloat(vet_cost) || 0);

    const [insertResult] = await db.query(`
      INSERT INTO animals (tag_id, name, category, breed, breed_ur, status, price,
        weight_kg, age_years, teeth, milk_yield_liters, lactation_stage,
        location, description, acquisition_cost, feed_cost, vet_cost)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `, [
      String(tag_id).trim(),
      name ? String(name).trim() : null,
      category,
      String(breed).trim(),
      breed_ur ? String(breed_ur).trim() : null,
      ['available', 'reserved', 'sold'].includes(status) ? status : 'available',
      cleanPrice,
      weight_kg ? parseFloat(weight_kg) : null,
      age_years ? parseFloat(age_years) : null,
      teeth ? String(teeth).trim() : null,
      milk_yield_liters ? parseFloat(milk_yield_liters) : null,
      lactation_stage ? String(lactation_stage).trim() : null,
      location ? String(location).trim() : 'Toba Road, Shorkot, Jhang',
      description ? String(description).trim() : null,
      cleanAcquisition,
      cleanFeed,
      cleanVet
    ]);
    if (req.file) await savePhoto(db, insertResult.insertId, req.file);

    req.flash('success', 'Animal lot added successfully!');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error('Error adding animal:', err);
    req.flash('error', 'Failed to add animal lot. Please check if Tag ID is unique.');
    res.redirect('/admin/dashboard');
  }
});

// POST /admin/animals/:id/update - Update animal
router.post('/animals/:id/update', requireAdmin, uploadPhoto, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const animalId = parseInt(req.params.id);
    const {
      tag_id, name, category, breed, breed_ur, status, price,
      weight_kg, age_years, teeth, milk_yield_liters, lactation_stage,
      location, description, acquisition_cost, feed_cost, vet_cost
    } = req.body;

    if (!tag_id || !category || !breed || !price) {
      req.flash('error', 'Tag ID, Category, Breed, and Price are required.');
      return res.redirect('/admin/dashboard');
    }

    const cleanPrice = Math.max(0, parseFloat(price) || 0);
    const cleanAcquisition = Math.max(0, parseFloat(acquisition_cost) || 0);
    const cleanFeed = Math.max(0, parseFloat(feed_cost) || 0);
    const cleanVet = Math.max(0, parseFloat(vet_cost) || 0);

    await db.query(`
      UPDATE animals SET
        tag_id = ?, name = ?, category = ?, breed = ?, breed_ur = ?, status = ?, price = ?,
        weight_kg = ?, age_years = ?, teeth = ?, milk_yield_liters = ?, lactation_stage = ?,
        location = ?, description = ?, acquisition_cost = ?, feed_cost = ?, vet_cost = ?
      WHERE id = ?
    `, [
      String(tag_id).trim(),
      name ? String(name).trim() : null,
      category,
      String(breed).trim(),
      breed_ur ? String(breed_ur).trim() : null,
      ['available', 'reserved', 'sold'].includes(status) ? status : 'available',
      cleanPrice,
      weight_kg ? parseFloat(weight_kg) : null,
      age_years ? parseFloat(age_years) : null,
      teeth ? String(teeth).trim() : null,
      milk_yield_liters ? parseFloat(milk_yield_liters) : null,
      lactation_stage ? String(lactation_stage).trim() : null,
      location ? String(location).trim() : 'Toba Road, Shorkot, Jhang',
      description ? String(description).trim() : null,
      cleanAcquisition,
      cleanFeed,
      cleanVet,
      animalId
    ]);
    if (req.file) await savePhoto(db, animalId, req.file);

    req.flash('success', 'Animal lot updated successfully!');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error('Error updating animal:', err);
    req.flash('error', 'Failed to update animal lot.');
    res.redirect('/admin/dashboard');
  }
});

// POST /admin/animals/:id/status - Update status
router.post('/animals/:id/status', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { status } = req.body;
    if (!['available', 'reserved', 'sold'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }
    await db.query('UPDATE animals SET status = ? WHERE id = ?', [status, parseInt(req.params.id)]);
    res.json({ success: true });
  } catch (err) {
    console.error('Error updating status:', err);
    res.status(500).json({ success: false, error: 'Database update failed.' });
  }
});

// POST /admin/animals/:id/delete
router.post('/admin/animals/:id/delete', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    await db.query('DELETE FROM animals WHERE id = ?', [parseInt(req.params.id)]);
    req.flash('success', 'Animal lot removed.');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error('Delete error:', err);
    req.flash('error', 'Failed to delete animal lot.');
    res.redirect('/admin/dashboard');
  }
});

// POST /admin/expenses - Add Expense
router.post('/expenses', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { title, category, amount, expense_date, notes } = req.body;

    if (!title || !amount || !expense_date) {
      req.flash('error', 'Title, amount, and date are required for expenses.');
      return res.redirect('/admin/dashboard');
    }

    const cleanAmount = Math.max(0, parseFloat(amount) || 0);

    await db.query(`
      INSERT INTO expenses (title, category, amount, expense_date, notes)
      VALUES (?,?,?,?,?)
    `, [
      String(title).trim(),
      ['feed', 'veterinary', 'labor', 'utilities', 'maintenance', 'transport', 'other'].includes(category) ? category : 'feed',
      cleanAmount,
      expense_date,
      notes ? String(notes).trim() : null
    ]);

    req.flash('success', 'Expense recorded successfully!');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error('Error adding expense:', err);
    req.flash('error', 'Failed to record expense.');
    res.redirect('/admin/dashboard');
  }
});

// POST /admin/expenses/:id/delete - Delete Expense
router.post('/expenses/:id/delete', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    await db.query('DELETE FROM expenses WHERE id = ?', [parseInt(req.params.id)]);
    req.flash('success', 'Expense record deleted.');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error('Delete expense error:', err);
    req.flash('error', 'Failed to delete expense record.');
    res.redirect('/admin/dashboard');
  }
});

// POST /admin/transactions - Record a sale
router.post('/transactions', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const {
      animal_id, sale_id, buyer_name, buyer_whatsapp,
      acquisition_cost, feed_vet_cost, sale_price, settlement_method
    } = req.body;

    const parsedSale = Math.max(0, parseFloat(sale_price) || 0);
    const parsedAcq = Math.max(0, parseFloat(acquisition_cost) || 0);
    const parsedFeedVet = Math.max(0, parseFloat(feed_vet_cost) || 0);
    const net_profit = parsedSale - parsedAcq - parsedFeedVet;

    await db.query(`
      INSERT INTO transactions (sale_id, animal_id, buyer_name, buyer_whatsapp,
        acquisition_cost, feed_vet_cost, sale_price, net_profit, settlement_method)
      VALUES (?,?,?,?,?,?,?,?,?)
    `, [
      sale_id ? String(sale_id).trim() : `SL-${Date.now()}`,
      parseInt(animal_id),
      buyer_name ? String(buyer_name).trim() : 'Anonymous',
      buyer_whatsapp ? String(buyer_whatsapp).trim() : null,
      parsedAcq,
      parsedFeedVet,
      parsedSale,
      net_profit,
      ['cash', 'bank_transfer', 'escrow', 'installment'].includes(settlement_method) ? settlement_method : 'cash'
    ]);

    await db.query(
      'UPDATE animals SET status = ?, buyer_name = ?, buyer_whatsapp = ? WHERE id = ?',
      ['sold', buyer_name ? String(buyer_name).trim() : null, buyer_whatsapp ? String(buyer_whatsapp).trim() : null, parseInt(animal_id)]
    );

    req.flash('success', 'Sale recorded successfully!');
    res.redirect('/admin/dashboard');
  } catch (err) {
    console.error('Error recording sale:', err);
    req.flash('error', 'Failed to record transaction.');
    res.redirect('/admin/dashboard');
  }
});

module.exports = router;

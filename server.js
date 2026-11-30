require('dotenv').config();
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const flash = require('connect-flash');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const helmet = require('helmet');
const csrf = require('csurf');

const app = express();
app.set('trust proxy', 1); // Enable proxy trust for Railway / Render reverse proxy HTTPS cookies
const PORT = process.env.PORT || 3000;

// Security Headers with Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.tailwindcss.com",
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
        ],
        fontSrc: [
          "'self'",
          "https://fonts.gstatic.com",
        ],
        imgSrc: [
          "'self'",
          "data:",
          "https://lh3.googleusercontent.com",
        ],
        connectSrc: ["'self'"],
        scriptSrcAttr: ["'unsafe-inline'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// Robust MySQL connection pool configuration (with Aiven SSL support)
let dbConfig;
const rawUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
const isAiven = (rawUrl && rawUrl.includes('aivencloud.com')) || (process.env.DB_HOST && process.env.DB_HOST.includes('aivencloud.com'));

if (rawUrl && typeof rawUrl === 'string' && rawUrl.trim() !== '' && !rawUrl.includes(':@:/') && rawUrl.startsWith('mysql://')) {
  if (isAiven) {
    dbConfig = {
      uri: rawUrl.trim().replace('?ssl-mode=REQUIRED', '').replace('&ssl-mode=REQUIRED', ''),
      ssl: { rejectUnauthorized: false },
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    };
  } else {
    dbConfig = rawUrl.trim();
  }
} else {
  dbConfig = {
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    port: parseInt(process.env.DB_PORT || process.env.MYSQLPORT) || 3306,
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'mawashi_mandi',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  };
  if (isAiven) {
    dbConfig.ssl = { rejectUnauthorized: false };
  }
}

const pool = mysql.createPool(dbConfig);

// Make pool available to routes
app.locals.db = pool;

// Start server IMMEDIATELY so Railway health check passes instantly
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🐄 Ayyan Cattle Farm running at http://0.0.0.0:${PORT}`);
  console.log(`📊 Admin portal at http://0.0.0.0:${PORT}/admin`);
  console.log(`   Login: admin / admin123\n`);
});

// Test MySQL connection & initialize tables in background
async function initDatabase() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Connected to MySQL database successfully!');

    await connection.query(`
      CREATE TABLE IF NOT EXISTS animals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tag_id VARCHAR(20) NOT NULL UNIQUE,
        name VARCHAR(100),
        category ENUM('cow','buffalo','goat','sheep','camel','feedlot') NOT NULL,
        breed VARCHAR(100),
        breed_ur VARCHAR(200),
        status ENUM('available','reserved','sold') DEFAULT 'available',
        price DECIMAL(12,2) NOT NULL,
        weight_kg DECIMAL(8,2),
        age_years DECIMAL(4,1),
        teeth VARCHAR(100),
        milk_yield_liters DECIMAL(6,2),
        lactation_stage VARCHAR(100),
        location VARCHAR(200) DEFAULT 'Toba Road, Shorkot, Jhang',
        vet_certified BOOLEAN DEFAULT TRUE,
        fmd_vaccinated BOOLEAN DEFAULT TRUE,
        image_url TEXT,
        description TEXT,
        acquisition_cost DECIMAL(12,2),
        feed_cost DECIMAL(10,2) DEFAULT 0,
        vet_cost DECIMAL(10,2) DEFAULT 0,
        buyer_name VARCHAR(200),
        buyer_whatsapp VARCHAR(30),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sale_id VARCHAR(20) UNIQUE,
        animal_id INT,
        buyer_name VARCHAR(200),
        buyer_whatsapp VARCHAR(30),
        acquisition_cost DECIMAL(12,2),
        feed_vet_cost DECIMAL(10,2),
        sale_price DECIMAL(12,2),
        net_profit DECIMAL(12,2),
        settlement_method ENUM('cash','bank_transfer','escrow','installment') DEFAULT 'cash',
        sold_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (animal_id) REFERENCES animals(id) ON DELETE SET NULL
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(200) NOT NULL,
        category ENUM('feed','veterinary','labor','utilities','maintenance','transport','other') DEFAULT 'feed',
        amount DECIMAL(12,2) NOT NULL,
        expense_date DATE NOT NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        animal_tag VARCHAR(20),
        alert_type ENUM('vaccine_due','weight_deficit','hold_expired','health_check') NOT NULL,
        message TEXT,
        priority ENUM('high','medium','low') DEFAULT 'medium',
        resolved BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(100),
        role VARCHAR(50) DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS animal_images (
        animal_id INT PRIMARY KEY,
        mime VARCHAR(50) NOT NULL,
        data MEDIUMBLOB NOT NULL
      );
    `);

    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    await connection.query(`
      INSERT INTO admin_users (username, password_hash, name)
      VALUES ('admin', ?, 'Ayyan Farm Registrar')
      ON DUPLICATE KEY UPDATE password_hash = ?;
    `, [adminPasswordHash, adminPasswordHash]);

    // Check if animals table is empty, if so insert seed data
    const [rows] = await connection.query('SELECT COUNT(*) as cnt FROM animals');
    if (rows[0].cnt === 0) {
      await connection.query(`
        INSERT IGNORE INTO animals (tag_id, name, category, breed, breed_ur, status, price, weight_kg, age_years, teeth, milk_yield_liters, lactation_stage, location, image_url, description, acquisition_cost, feed_cost, vet_cost) VALUES
        ('ACF-101','Chaudhry Rustam','cow','Sahiwal','ساہیوال بیل','available',785000,620,2.5,'2 Teeth (دو دندا)',NULL,NULL,'Ayyan Cattle Farm, Toba Road, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuDDqL2IhDEup9kiAwxkR9ANfSb5Es1sYtXUxA55f6fixN56leBbr9BYGwPj0n-bUttTJTZQgbn9bRFBxJAqbk87RixS3ph9_wWJSm_U1HuDgIyEFmhr_PcOWnktoS_UoJa7BAWEXI_QyeeqNDvauw-hrylmELwq5yfYaG2TsDwXL0ThmGINNPTbm47a8-S1U7vMcT7GXStIgXn5EYuyqqaY9-4VpYx2Csf5LyrioA','Pedigree registered at Shorkot Farm Hub. Clean bloodline, zero anthelmintic resistance.',575000,10000,8000),
        ('ACF-102','Malka-e-Punjab','buffalo','Nili-Ravi','نیلی راوی بھینس','available',620000,680,4,'4 Teeth (چووا)',22,'2nd Calver (سوآ)','Ayyan Cattle Farm, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuAWGjDDTVALWTjzxce3rO3-gkjN6ZMrMtCWAic54PM-l4kt35gAU1R7syoNhMJnPN_X3niMQw6b2w38Rvyt-giEHwlWKC7qLBd7iAg65Rxm1bFLVMQSOvIB88LeGL1RhC7E-npiB28yRS2JOAcQ3vIVOJG9xFeAJX2yC05sUo71M9Wfx4lU9sZ-oiKJrFokYVh8VleQWpT2LwN18NYMNty8qfDZAWmFc1tFjKeOIg','Shorkot yard certified. Microchipped with verified 22-liter daily yield record.',450000,8000,5000),
        ('ACF-103','Sultan','goat','Kamori','کموری بکرا','reserved',240000,85,1.5,'Khira (کھیرا - Milk Teeth)',NULL,NULL,'Ayyan Cattle Farm, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuBs7eKk1xXsYMx0DM1yf7Vq9KHLjrEuceYTrcHrBqamw9fUA__xFVX_Pc2_H3D2EOQ_je4res2zqwXQOCW8rQSiv1yumwjk3RsJ3eCBJLECx9PcCSst1OFSp9s_-CDwf9P3x4p9veI5PmFzWsQRCjeVW-Rs0_FD-QcQUc0JG0Lxa5SiLkohRsHeP0woULG6IkMkT17fnIcVz-HIzMWtSFDBUV5KKf3XOHMbYMzDmQ','Sindh Kamori, 24-inch ear length purebred. Under token reservation.',180000,3000,2500),
        ('ACF-104','Bahadur Khan','cow','Cholistani','چولستانی بیل','available',540000,550,3,'4 Teeth (چووا)',NULL,NULL,'Ayyan Cattle Farm, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuAF7WGcdvPcBKjsQ4uRqKyOjYxsBvTmG5DFAnmM3vydyS39WbgpVEmYmJz4ziBBg2hwcdfXawkaiNNlWn5BuTDhrhNcgeuRCAAOVjjdWf5Dmoe-WAUz3FpSuSSj7psbgTMJxG1BhuA89SNqqmfQ_m6boZD1JjOsLNM_J4rSjKw17p2FLshqWQ6c4H3OdXDXTSsAMNrkBfY3gTB1S00Jtrv8f5GrMLqkUa7q3UzyFg','Cholistani breed, desert-adapted, excellent for Qurbani.',400000,8500,6500);
      `);

      await connection.query(`
        INSERT IGNORE INTO transactions (sale_id, animal_id, buyer_name, buyer_whatsapp, acquisition_cost, feed_vet_cost, sale_price, net_profit, settlement_method) VALUES
        ('SL-101', 1, 'Mian Tariq Mahmood', '+923001234567', 575000, 18000, 785000, 192000, 'bank_transfer'),
        ('SL-102', 2, 'Ch. Rashid Farms', '+923219876543', 450000, 13000, 620000, 157000, 'cash');
      `);

      await connection.query(`
        INSERT IGNORE INTO expenses (title, category, amount, expense_date, notes) VALUES
        ('Silage Feed Purchase (50 bags)', 'feed', 45000, CURDATE(), 'Monthly stock from Jhang Feed Mill'),
        ('FMD & HS Vaccination Drive', 'veterinary', 12000, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'DVM Doctor visit'),
        ('Farm Labor Weekly Wages', 'labor', 25000, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'Shorkot staff wages'),
        ('Electricity Bill (Tube well & Sheds)', 'utilities', 18500, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'WAPDA meter #419');
      `);

      await connection.query(`
        INSERT IGNORE INTO alerts (animal_tag, alert_type, message, priority) VALUES
        ('ACF-102', 'vaccine_due', 'Booster FMD & Black Quarter vaccine cycle due. Vet Dr. Farooq notified.', 'high'),
        ('ACF-104', 'weight_deficit', 'Weight gain lagging (+1.2 kg/wk vs target +2.0 kg). Review silage/feed ratio.', 'medium');
      `);

      console.log('✅ Initial seed data populated successfully!');
    }

    console.log('✅ All database tables verified and initialized successfully!');
    connection.release();
  } catch (err) {
    console.error('\n❌ Database Connection / Init Error:', err.message);
  }
}
initDatabase();

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body & static parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Secure Session Cookie Configuration
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret && process.env.NODE_ENV === 'production') {
  throw new Error('FATAL: SESSION_SECRET must be set in production!');
}

app.use(
  session({
    store: new MySQLStore({ createDatabaseTable: true }, pool),
    secret: sessionSecret || 'mawashi-secret-2025',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    },
  })
);
app.use(flash());

// CSRF Protection middleware
const csrfProtection = csrf({ cookie: false });

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return next();
  }
  csrfProtection(req, res, (err) => {
    if (err) {
      if (err.code === 'EBADCSRFTOKEN') {
        req.flash('error', 'Session expired or invalid form submission. Please try again.');
        return res.status(403).redirect(req.headers.referer || '/admin');
      }
      return next(err);
    }
    next();
  });
});

// Global locals for views
app.use((req, res, next) => {
  res.locals.session = req.session;
  res.locals.messages = req.flash();
  res.locals.csrfToken = req.csrfToken ? req.csrfToken() : '';
  next();
});

// Routes
app.get('/animal-image/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT mime, data FROM animal_images WHERE animal_id = ?', [parseInt(req.params.id)]);
    if (!rows.length) return res.status(404).end();
    res.set('Content-Type', rows[0].mime);
    res.set('Cache-Control', 'public, max-age=86400');
    res.send(rows[0].data);
  } catch (e) {
    res.status(500).end();
  }
});

app.use('/', require('./routes/index'));
app.use('/admin', require('./routes/admin'));
app.use('/api', require('./routes/api'));

// 404
app.use((req, res) => {
  res.status(404).send('<h1>404 - Page not found</h1><a href="/">← Back to Ayyan Cattle Farm</a>');
});

// Generic & Sanitized Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).send('<h1>500 - Server Error</h1><p>An unexpected error occurred. Please contact the administrator.</p>');
});

module.exports = { app, pool };

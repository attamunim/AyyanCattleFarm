require('dotenv').config();
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const path = require('path');
const mysql = require('mysql2/promise');
const helmet = require('helmet');
const csrf = require('csurf');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Headers with Helmet
// Allow CDN scripts and fonts used by Tailwind and Google Fonts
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

// Test MySQL connection & initialize tables on startup
pool.getConnection()
  .then(async (connection) => {
    console.log('✅ Connected to MySQL database successfully!');
    try {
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
        INSERT IGNORE INTO admin_users (username, password_hash, name)
        VALUES ('admin', '$2b$10$XMvScevCsGBCqIDxiLrYl.J1MRI0ibdG4b4rOu/o7vXOPyRHwkFpq', 'Ayyan Farm Registrar');
      `);

      console.log('✅ All database tables verified and initialized successfully!');
    } catch (tblErr) {
      console.error('Table init error:', tblErr.message);
    }
    connection.release();
  })
  .catch(err => {
    console.error('\n❌ Database Connection Error:', err.message);
    console.error('   Please verify your database environment variables (MYSQL_URL or DB_HOST/DB_NAME).');
    console.error('   Details:', err.message, '\n');
  });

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
    secret: sessionSecret || 'mawashi-secret-2025',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true, // Mitigate XSS cookie theft
      sameSite: 'lax', // Mitigate CSRF
      secure: process.env.NODE_ENV === 'production', // true over HTTPS
    },
  })
);
app.use(flash());

// CSRF Protection middleware
const csrfProtection = csrf({ cookie: false });

// Apply CSRF to form/admin routes, exclude stateless /api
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
app.use('/', require('./routes/index'));
app.use('/admin', require('./routes/admin'));
app.use('/api', require('./routes/api'));

// 404
app.use((req, res) => {
  res.status(404).send('<h1>404 - Page not found</h1><a href="/">← Back to Ayyan Cattle Farm</a>');
});

// Generic & Sanitized Error Handler (Prevent Stack Trace & Internal DB Leakage)
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(500).send('<h1>500 - Server Error</h1><p>An unexpected error occurred. Please contact the administrator.</p>');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🐄 Ayyan Cattle Farm running at http://0.0.0.0:${PORT}`);
  console.log(`📊 Admin portal at http://0.0.0.0:${PORT}/admin`);
  console.log(`   Login: admin / admin123\n`);
});

module.exports = { app, pool };

-- Ayyan Cattle Farm Database Schema
CREATE DATABASE IF NOT EXISTS mawashi_mandi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mawashi_mandi;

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

CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  category ENUM('feed','veterinary','labor','utilities','maintenance','transport','other') DEFAULT 'feed',
  amount DECIMAL(12,2) NOT NULL,
  expense_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  animal_tag VARCHAR(20),
  alert_type ENUM('vaccine_due','weight_deficit','hold_expired','health_check') NOT NULL,
  message TEXT,
  priority ENUM('high','medium','low') DEFAULT 'medium',
  resolved BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100),
  role VARCHAR(50) DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

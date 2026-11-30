USE mawashi_mandi;

INSERT IGNORE INTO animals (tag_id, name, category, breed, breed_ur, status, price, weight_kg, age_years, teeth, milk_yield_liters, lactation_stage, location, image_url, description, acquisition_cost, feed_cost, vet_cost) VALUES
('ACF-101','Chaudhry Rustam','cow','Sahiwal','ساہیوال بیل','available',785000,620,2.5,'2 Teeth (دو دندا)',NULL,NULL,'Ayyan Cattle Farm, Toba Road, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuDDqL2IhDEup9kiAwxkR9ANfSb5Es1sYtXUxA55f6fixN56leBbr9BYGwPj0n-bUttTJTZQgbn9bRFBxJAqbk87RixS3ph9_wWJSm_U1HuDgIyEFmhr_PcOWnktoS_UoJa7BAWEXI_QyeeqNDvauw-hrylmELwq5yfYaG2TsDwXL0ThmGINNPTbm47a8-S1U7vMcT7GXStIgXn5EYuyqqaY9-4VpYx2Csf5LyrioA','Pedigree registered at Shorkot Farm Hub. Clean bloodline, zero anthelmintic resistance.',575000,10000,8000),
('ACF-102','Malka-e-Punjab','buffalo','Nili-Ravi','نیلی راوی بھینس','available',620000,680,4,'4 Teeth (چووا)',22,'2nd Calver (سوآ)','Ayyan Cattle Farm, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuAWGjDDTVALWTjzxce3rO3-gkjN6ZMrMtCWAic54PM-l4kt35gAU1R7syoNhMJnPN_X3niMQw6b2w38Rvyt-giEHwlWKC7qLBd7iAg65Rxm1bFLVMQSOvIB88LeGL1RhC7E-npiB28yRS2JOAcQ3vIVOJG9xFeAJX2yC05sUo71M9Wfx4lU9sZ-oiKJrFokYVh8VleQWpT2LwN18NYMNty8qfDZAWmFc1tFjKeOIg','Shorkot yard certified. Microchipped with verified 22-liter daily yield record.',450000,8000,5000),
('ACF-103','Sultan','goat','Kamori','کموری بکرا','reserved',240000,85,1.5,'Khira (کھیرا - Milk Teeth)',NULL,NULL,'Ayyan Cattle Farm, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuBs7eKk1xXsYMx0DM1yf7Vq9KHLjrEuceYTrcHrBqamw9fUA__xFVX_Pc2_H3D2EOQ_je4res2zqwXQOCW8rQSiv1yumwjk3RsJ3eCBJLECx9PcCSst1OFSp9s_-CDwf9P3x4p9veI5PmFzWsQRCjeVW-Rs0_FD-QcQUc0JG0Lxa5SiLkohRsHeP0woULG6IkMkT17fnIcVz-HIzMWtSFDBUV5KKf3XOHMbYMzDmQ','Sindh Kamori, 24-inch ear length purebred. Under token reservation.',180000,3000,2500),
('ACF-104','Bahadur Khan','cow','Cholistani','چولستانی بیل','available',540000,550,3,'4 Teeth (چووا)',NULL,NULL,'Ayyan Cattle Farm, Shorkot','https://lh3.googleusercontent.com/aida-public/AB6AXuAF7WGcdvPcBKjsQ4uRqKyOjYxsBvTmG5DFAnmM3vydyS39WbgpVEmYmJz4ziBBg2hwcdfXawkaiNNlWn5BuTDhrhNcgeuRCAAOVjjdWf5Dmoe-WAUz3FpSuSSj7psbgTMJxG1BhuA89SNqqmfQ_m6boZD1JjOsLNM_J4rSjKw17p2FLshqWQ6c4H3OdXDXTSsAMNrkBfY3gTB1S00Jtrv8f5GrMLqkUa7q3UzyFg','Cholistani breed, desert-adapted, excellent for Qurbani.',400000,8500,6500);

INSERT IGNORE INTO transactions (sale_id, animal_id, buyer_name, buyer_whatsapp, acquisition_cost, feed_vet_cost, sale_price, net_profit, settlement_method) VALUES
('SL-101', 1, 'Mian Tariq Mahmood', '+923001234567', 575000, 18000, 785000, 192000, 'bank_transfer'),
('SL-102', 2, 'Ch. Rashid Farms', '+923219876543', 450000, 13000, 620000, 157000, 'cash');

INSERT IGNORE INTO expenses (title, category, amount, expense_date, notes) VALUES
('Silage Feed Purchase (50 bags)', 'feed', 45000, CURDATE(), 'Monthly stock from Jhang Feed Mill'),
('FMD & HS Vaccination Drive', 'veterinary', 12000, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'DVM Doctor visit'),
('Farm Labor Weekly Wages', 'labor', 25000, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'Shorkot staff wages'),
('Electricity Bill (Tube well & Sheds)', 'utilities', 18500, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'WAPDA meter #419');

INSERT IGNORE INTO alerts (animal_tag, alert_type, message, priority) VALUES
('ACF-102', 'vaccine_due', 'Booster FMD & Black Quarter vaccine cycle due. Vet Dr. Farooq notified.', 'high'),
('ACF-104', 'weight_deficit', 'Weight gain lagging (+1.2 kg/wk vs target +2.0 kg). Review silage/feed ratio.', 'medium');

-- Insert admin user (password: admin123, bcrypt hashed)
INSERT IGNORE INTO admin_users (username, password_hash, name) VALUES
('admin', '$2b$10$XMvScevCsGBCqIDxiLrYl.J1MRI0ibdG4b4rOu/o7vXOPyRHwkFpq', 'Ayyan Farm Registrar');

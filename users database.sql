DROP DATABASE IF EXISTS pet_db;
CREATE DATABASE pet_db;
USE pet_db;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE,
    password VARCHAR(100),
    role ENUM('customer', 'admin') DEFAULT 'customer'
);

CREATE TABLE pets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    species VARCHAR(50),
    breed VARCHAR(50),
    price DECIMAL(10, 2),
    vaccination_status VARCHAR(50),
    image LONGTEXT  
);
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    pet_id INT,
    customer_name VARCHAR(100),
    address TEXT,
    status ENUM('pending', 'approved', 'cancelled') DEFAULT 'pending',
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (pet_id) REFERENCES pets(id)
);

-- Verify tables
SHOW TABLES;
DESCRIBE pets;
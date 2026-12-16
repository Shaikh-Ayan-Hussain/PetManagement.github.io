const express = require('express');
const mysql = require('mysql2');
const path = require('path');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'shaikhayan786',
    database: 'pet_db'
});

db.connect(err => {
    if (err) {
        console.error("❌ DB Error:", err.message);
        process.exit(1);
    }
    console.log("✅ MySQL Connected");
});

// PETS
app.get('/api/pets', (req, res) => {
    console.log("📥 GET /api/pets");
    db.query('SELECT * FROM pets ORDER BY id DESC', (err, results) => {
        if (err) return res.json({ success: false, error: err.message });
        console.log("✅ Returning", results.length, "pets");
        return res.json({ success: true, pets: results });
    });
});

app.post('/api/pets', (req, res) => {
    const { name, species, breed, price, vaccination_status, image } = req.body;
    console.log("📝 Adding pet:", name);
    console.log("📸 Image length:", image ? image.length : 0);
    
    // CORRECT: Using 'image' column
    db.query('INSERT INTO pets (name, species, breed, price, vaccination_status, image) VALUES (?, ?, ?, ?, ?, ?)',
        [name, species, breed, price, vaccination_status, image], (err, result) => {
        if (err) {
            console.error("❌ Error:", err.message);
            return res.json({ success: false, error: err.message });
        }
        console.log("✅ Pet added! ID:", result.insertId);
        return res.json({ success: true, petId: result.insertId });
    });
});

app.patch('/api/pets/:id', (req, res) => {
    const { name, species, breed, price, vaccination_status } = req.body;
    const petId = req.params.id;
    
    console.log("🔄 PATCH /api/pets/" + petId);
    console.log("Body:", req.body);
    
    if (!name || !species || !price || !vaccination_status) {
        return res.json({ success: false, error: "Missing required fields" });
    }
    
    db.query('UPDATE pets SET name=?, species=?, breed=?, price=?, vaccination_status=? WHERE id=?',
        [name, species, breed || '', price, vaccination_status, petId], 
        (err, result) => {
            if (err) {
                console.error("❌ DB Error:", err);
                return res.json({ success: false, error: err.message });
            }
            if (result.affectedRows === 0) {
                return res.json({ success: false, error: "Pet not found" });
            }
            console.log("✅ Pet updated successfully!");
            return res.json({ success: true, message: "Pet updated!" });
        }
    );
});

app.delete('/api/pets/:id', (req, res) => {
    console.log("🗑️ DELETE /api/pets/" + req.params.id);
    db.query('DELETE FROM pets WHERE id=?', [req.params.id], (err, result) => {
        if (err) return res.json({ success: false, error: err.message });
        if (result.affectedRows === 0) return res.json({ success: false, error: "Pet not found" });
        console.log("✅ Deleted!");
        return res.json({ success: true, message: "Pet deleted!" });
    });
});

// AUTH
app.post('/api/signup', (req, res) => {
    const { name, email, password, role } = req.body;
    db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, password, role], (err) => {
        if (err) return res.json({ success: false, message: "Email already exists" });
        return res.json({ success: true, message: "Account created!" });
    });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.query('SELECT * FROM users WHERE email=? AND password=?', [email, password], (err, results) => {
        if (err || results.length === 0) return res.json({ success: false, message: "Invalid credentials" });
        return res.json({ success: true, user: results[0] });
    });
});

// ORDERS
app.get('/api/admin/orders', (req, res) => {
    db.query('SELECT orders.*, pets.name as pet_name, pets.price FROM orders JOIN pets ON orders.pet_id = pets.id ORDER BY orders.id DESC',
        (err, results) => {
        if (err) return res.json({ success: false, error: err.message });
        return res.json({ success: true, orders: results });
    });
});

app.get('/api/customer/orders/:userId', (req, res) => {
    db.query('SELECT orders.*, pets.name as pet_name, pets.price FROM orders JOIN pets ON orders.pet_id = pets.id WHERE orders.user_id=? ORDER BY orders.id DESC',
        [req.params.userId], (err, results) => {
        if (err) return res.json({ success: false, error: err.message });
        return res.json({ success: true, orders: results });
    });
});

app.post('/api/orders', (req, res) => {
    const { userId, petId, custName, address } = req.body;
    
    // Check karein koi data missing toh nahi
    if (!userId || !petId || !custName || !address) {
        return res.json({ success: false, message: "Missing required fields!" });
    }

    db.query('INSERT INTO orders (user_id, pet_id, customer_name, address, status) VALUES (?, ?, ?, ?, "pending")',
        [userId, petId, custName, address], (err) => {
        if (err) {
            console.error("❌ DB Order Error:", err.message);
            // Yahan message bhej rahe hain taaki frontend ko mile
            return res.json({ success: false, message: "Database Error: " + err.message });
        }
        return res.json({ success: true, message: "Order placed!" });
    });
});

app.post('/api/orders/cancel/:id', (req, res) => {
    const orderId = req.params.id;
    console.log("Attempting to cancel order:", orderId); // Debugging ke liye

    db.query('UPDATE orders SET status="cancelled" WHERE id=?', [orderId], (err, result) => {
        if (err) {
            console.error("Database Error:", err);
            return res.json({ success: false, error: err.message });
        }
        res.json({ success: true, message: "Order Cancelled Successfully" });
    });
});

app.patch('/api/orders/:id', (req, res) => {
    db.query('UPDATE orders SET status=? WHERE id=?', [req.body.status, req.params.id], (err, result) => {
        if (err) return res.json({ success: false, error: err.message });
        if (result.affectedRows === 0) return res.json({ success: false, error: "Order not found" });
        return res.json({ success: true, message: "Order status updated!" });
    });
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(3000, () => {
    console.log("🚀 Server: http://localhost:3000");
});
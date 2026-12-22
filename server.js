require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const mysql = require('mysql2/promise');
const path = require('path');
const cors = require('cors');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'nexus_sjc_bvoc_secret_2026';
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'nexus@2026';

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Password hashing helper using built-in crypto
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
}

// Database setup: MySQL if DB_NAME is set, otherwise SQLite
const useMySQL = Boolean(process.env.DB_NAME);
let mysqlPool = null;
let sqliteDb = null;

async function initDB() {
    if (useMySQL) {
        mysqlPool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER,
            password: process.env.DB_PASS,
            database: process.env.DB_NAME,
            waitForConnections: true,
            connectionLimit: 10
        });
        await mysqlPool.query(`
            CREATE TABLE IF NOT EXISTS participants (
                id INT AUTO_INCREMENT PRIMARY KEY,
                pass_id VARCHAR(50) UNIQUE,
                full_name VARCHAR(150) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                phone VARCHAR(50) NOT NULL,
                college VARCHAR(255) NOT NULL,
                department VARCHAR(150) NOT NULL,
                year_of_study VARCHAR(50) NOT NULL,
                meal_preference ENUM('Veg', 'Non Veg') DEFAULT NULL,
                events TEXT NOT NULL,
                team_name VARCHAR(150),
                team_members TEXT,
                status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
                admin_notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        const [cols] = await mysqlPool.query("SHOW COLUMNS FROM participants LIKE 'meal_preference'");
        if (cols.length === 0) {
            await mysqlPool.query("ALTER TABLE participants ADD COLUMN meal_preference ENUM('Veg', 'Non Veg') DEFAULT NULL AFTER year_of_study");
        }
        console.log(`Connected to MySQL database: ${process.env.DB_NAME}`);
    } else {
        const dbPath = path.join(__dirname, 'nexus.db');
        sqliteDb = new sqlite3.Database(dbPath);
        await new Promise((resolve, reject) => {
            sqliteDb.run(`
                CREATE TABLE IF NOT EXISTS participants (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    pass_id TEXT UNIQUE,
                    full_name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password TEXT NOT NULL,
                    phone TEXT NOT NULL,
                    college TEXT NOT NULL,
                    department TEXT NOT NULL,
                    year_of_study TEXT NOT NULL,
                    meal_preference TEXT,
                    events TEXT NOT NULL,
                    team_name TEXT,
                    team_members TEXT,
                    status TEXT DEFAULT 'pending',
                    admin_notes TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `, (err) => (err ? reject(err) : resolve()));
        });
        const sqliteCols = await dbAll('PRAGMA table_info(participants)');
        if (!sqliteCols.some(c => c.name === 'meal_preference')) {
            await dbRun('ALTER TABLE participants ADD COLUMN meal_preference TEXT');
        }
        console.log('Connected to SQLite database: nexus.db');
    }
}

async function dbAll(sql, params = []) {
    if (useMySQL) {
        const [rows] = await mysqlPool.execute(sql, params);
        return rows;
    }
    return new Promise((resolve, reject) => {
        sqliteDb.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
    });
}

async function dbGet(sql, params = []) {
    const rows = await dbAll(sql, params);
    return rows[0] || null;
}

async function dbRun(sql, params = []) {
    if (useMySQL) {
        const [result] = await mysqlPool.execute(sql, params);
        return { lastID: result.insertId, changes: result.affectedRows };
    }
    return new Promise((resolve, reject) => {
        sqliteDb.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
}

// Middleware: Authenticate Participant
function authenticateUser(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }
    try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        if (decoded.role !== 'participant') return res.status(403).json({ error: 'Forbidden' });
        req.user = decoded;
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

// Middleware: Authenticate Admin
function authenticateAdmin(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized: Missing admin token' });
    }
    try {
        const decoded = jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        if (decoded.role !== 'admin') return res.status(403).json({ error: 'Forbidden: Admin access required' });
        req.admin = decoded;
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired admin token' });
    }
}

// POST /api/register - Register a new participant
app.post('/api/register', async (req, res) => {
    try {
        const {
            full_name, email, password, phone, college,
            department, year_of_study, meal_preference, events, team_name, team_members
        } = req.body;

        if (!full_name || !email || !password || !phone || !college || !department || !year_of_study || !meal_preference) {
            return res.status(400).json({ error: 'All required fields must be filled.' });
        }
        const normalizedMeal = meal_preference.trim();
        if (!['Veg', 'Non Veg'].includes(normalizedMeal)) {
            return res.status(400).json({ error: 'Please select a valid lunch meal preference (Veg or Non Veg).' });
        }
        if (!Array.isArray(events) || events.length === 0) {
            return res.status(400).json({ error: 'Please select at least 1 event.' });
        }
        if (events.length > 3) {
            return res.status(400).json({ error: 'Each student is permitted to participate in a maximum of THREE (3) events only.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await dbGet('SELECT id FROM participants WHERE email = ?', [normalizedEmail]);
        if (existing) {
            return res.status(409).json({ error: 'An account with this email is already registered.' });
        }

        const hashedPassword = hashPassword(password);
        const result = await dbRun(
            `INSERT INTO participants (full_name, email, password, phone, college, department, year_of_study, meal_preference, events, team_name, team_members)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                full_name.trim(),
                normalizedEmail,
                hashedPassword,
                phone.trim(),
                college.trim(),
                department.trim(),
                year_of_study.trim(),
                normalizedMeal,
                JSON.stringify(events),
                team_name ? team_name.trim() : null,
                team_members ? team_members.trim() : null
            ]
        );

        const passId = `NEXUS-${1000 + result.lastID}`;
        await dbRun('UPDATE participants SET pass_id = ? WHERE id = ?', [passId, result.lastID]);
        res.status(201).json({ message: 'Registration successful!', pass_id: passId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error.' });
    }
});

// POST /api/login - Participant Login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }
        const user = await dbGet('SELECT * FROM participants WHERE email = ?', [email.trim().toLowerCase()]);
        if (!user || !verifyPassword(password, user.password)) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: 'participant' },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                pass_id: user.pass_id,
                full_name: user.full_name,
                email: user.email,
                status: user.status
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error.' });
    }
});

// GET /api/me - Get logged-in participant profile
app.get('/api/me', authenticateUser, async (req, res) => {
    try {
        const user = await dbGet(
            'SELECT id, pass_id, full_name, email, phone, college, department, year_of_study, meal_preference, events, team_name, team_members, status, admin_notes, created_at FROM participants WHERE id = ?',
            [req.user.id]
        );
        if (!user) return res.status(404).json({ error: 'Participant not found.' });
        user.events = JSON.parse(user.events || '[]');
        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error.' });
    }
});

// POST /api/admin/login - Admin Login
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (username === ADMIN_USER && password === ADMIN_PASS) {
        const token = jwt.sign({ username, role: 'admin' }, JWT_SECRET, { expiresIn: '12h' });
        return res.json({ token, username });
    }
    return res.status(401).json({ error: 'Invalid admin credentials.' });
});

// GET /api/admin/participants - List all participants for admin
app.get('/api/admin/participants', authenticateAdmin, async (req, res) => {
    try {
        const rows = await dbAll(
            'SELECT id, pass_id, full_name, email, phone, college, department, year_of_study, meal_preference, events, team_name, team_members, status, admin_notes, created_at FROM participants ORDER BY created_at DESC'
        );
        res.json(rows.map(r => ({ ...r, events: JSON.parse(r.events || '[]') })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error.' });
    }
});

// PATCH /api/admin/participants/:id/status - Approve or Reject participant
app.patch('/api/admin/participants/:id/status', authenticateAdmin, async (req, res) => {
    try {
        const { status, admin_notes } = req.body;
        if (!['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value.' });
        }
        const result = await dbRun(
            'UPDATE participants SET status = ?, admin_notes = ? WHERE id = ?',
            [status, admin_notes || null, req.params.id]
        );
        if (result.changes === 0) return res.status(404).json({ error: 'Participant not found.' });
        res.json({ message: `Participant status updated to ${status}.` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error.' });
    }
});

// DELETE /api/admin/participants/:id - Delete participant
app.delete('/api/admin/participants/:id', authenticateAdmin, async (req, res) => {
    try {
        const result = await dbRun('DELETE FROM participants WHERE id = ?', [req.params.id]);
        if (result.changes === 0) return res.status(404).json({ error: 'Participant not found.' });
        res.json({ message: 'Participant deleted.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error.' });
    }
});

initDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`NEXUS Symposium server running at http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Failed to initialize database:', err);
        process.exit(1);
    });

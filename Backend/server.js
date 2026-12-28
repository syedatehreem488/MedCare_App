// server.js - the MedCare backend (Node.js + Express).
const express = require('express');
const cors = require('cors');
require('dotenv').config({ quiet: true });
const pool = require('./db');
const bcrypt = require('bcrypt');     // turns a password into a hash

const app = express();
app.use(cors());         // lets the mobile app call this server
app.use(express.json()); // lets us read the JSON sent by the app
app.use('/api', require('./routes/reminders'));
require('./missedDoses').startMissedDoseJob();

// 1) Health check: open http://localhost:5000/api/health in a browser
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'MedCare API is running smoothly.' });
});

// 2) Welcome: count patients, caregivers and medicines in MySQL
app.get('/api/welcome', async (req, res) => {
  try {
    const [[{ patients }]]   = await pool.query('SELECT COUNT(*) AS patients FROM patient');
    const [[{ caregivers }]] = await pool.query('SELECT COUNT(*) AS caregivers FROM caregiver');
    const [[{ medicines }]]  = await pool.query('SELECT COUNT(*) AS medicines FROM medicine');
    res.json({
      appName: 'MEDCARE',
      tagline: 'Never miss a dose. Keep your family in the loop. \n Designed with Love and Care for the Sick',
      dbConnected: true,
      stats: { patients, caregivers, medicines },
    });
  } catch (error) {
    console.error('Database error:', error.message);
    res.status(500).json({ dbConnected: false, error: 'Failed to fetch database stats' });
  }
});

// 3) Register: create a new patient OR caregiver account
app.post('/api/register', async (req, res) => {
  try {
    const { full_name, phone, email, password, date_of_birth, role } = req.body;
    const isCaregiver = role === 'caregiver';

    // Check that nothing important is empty
    if (!full_name || !phone || !email || !password) {
      return res.status(400).json({ error: 'Please fill in name, phone, email and password.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Turn the password into a hash (we never save the real password)
    const password_hash = await bcrypt.hash(password, 10);

    // Save in the caregiver table or the patient table, depending on the role
    let result;
    if (isCaregiver) {
      [result] = await pool.query(
        'INSERT INTO caregiver (full_name, phone, email, password_hash) VALUES (?, ?, ?, ?)',
        [full_name, phone, email, password_hash]
      );
    } else {
      [result] = await pool.query(
        'INSERT INTO patient (full_name, phone, email, password_hash, date_of_birth) VALUES (?, ?, ?, ?, ?)',
        [full_name, phone, email, password_hash, date_of_birth || null]
      );
    }

    res.status(201).json({
      message: 'Account created',
      id: result.insertId,
      role: isCaregiver ? 'caregiver' : 'patient',
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'This phone or email is already registered.' });
    }
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Could not create account.' });
  }
});

// 4) Login: check email and password (patient or caregiver)
app.post('/api/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    const isCaregiver = role === 'caregiver';
    const roleName = isCaregiver ? 'caregiver' : 'patient';

    if (!email) {
      return res.status(400).json({ error: 'Please enter your email.' });
    }
    if (!password) {
      return res.status(400).json({ error: 'Please enter your password.' });
    }

    // Look in the right table. "AS id" gives both tables the same column name.
    let rows;
    if (isCaregiver) {
      [rows] = await pool.query(
        'SELECT caregiver_id AS id, full_name, email, password_hash FROM caregiver WHERE email = ?',
        [email]
      );
    } else {
      [rows] = await pool.query(
        'SELECT patient_id AS id, full_name, email, password_hash FROM patient WHERE email = ?',
        [email]
      );
    }

    if (rows.length === 0) {
      return res.status(401).json({ error: `No ${roleName} account found with this email.` });
    }

    const user = rows[0];

    // backend is creating a token for the user
  const token = tokenMaker.sign(
    { id: user.id, role: roleName },   // what the token says: who this is
    process.env.SECRET_WORD,           // signed with your secret word
    { expiresIn: '30d' }               // works for 30 days
  );

  res.json({
    message: 'Login successful',
    user: { id: user.id, full_name: user.full_name, email: user.email, role: roleName },
    token: token,                      // NEW: the app saves this on the phone
  });

    // Compare the typed password with the saved hash
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Wrong password.' });
    }

    // Send back basic info (never send the hash)
    res.json({
        message: 'Login successful',        
        user: { id: user.id, full_name: user.full_name, email: user.email, role: roleName },
    });
    } catch (err) {
      console.error('Login error:', err.message);
      res.status(500).json({ error: 'Could not log in.' });
    }
});

app.get('/api/me', requireLogin, (req, res) => {
  res.json({ user: req.user });
});

const PORT = process.env.PORT || 5000;
// '0.0.0.0' means: accept requests from other devices on the same Wi-Fi (your phone)
app.listen(PORT, '0.0.0.0', async () => {
  console.log(`MedCare server running on port ${PORT}`);
  try {
    await pool.query('SELECT 1'); // test the database connection
    console.log('Connected to MySQL database:', process.env.DB_NAME);
  } catch (error) {
    console.error('Database connection failed:', error.message);
  }
});

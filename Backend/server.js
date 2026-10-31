const express = require('express');   //get express for server
const cors = require('cors');
// to get password from .env
require('dotenv').config({ quiet: true });
const pool = require('./db');   //run db.js
const bcrypt = require('bcrypt');   // turns a password into a hash

const app = express();
app.use(cors());          
app.use(express.json());  


// receive req from app.js
app.get('/api/welcome', async (req, res) => {
  try {
    // data 
    const [[{ patients }]]   = await pool.query('SELECT COUNT(*) AS patients FROM patient');
    const [[{ caregivers }]] = await pool.query('SELECT COUNT(*) AS caregivers FROM caregiver');
    const [[{ medicines }]]  = await pool.query('SELECT COUNT(*) AS medicines FROM medicine');
    // returning data to app in json (text format)
    res.json({
      appName: 'MedCare',
      tagline: 'Never miss a dose. Keep your family in the loop.',
      dbConnected: true,
      stats: { patients, caregivers, medicines },
    });
  } 
  catch (err) {
    console.error('Database error:', err.message);
    res.status(500).json({ dbConnected: false, error: 'Could not connect to the database' });
  }
});

// Register: create a new patient OR caregiver account
app.post('/api/register', async (req, res) => {
  try {
    const { full_name, phone, email, password, date_of_birth, role } = req.body;
    const isCaregiver = role === 'caregiver';

    if (!full_name || !phone || !email || !password) {
      return res.status(400).json({ error: 'Please fill in name, phone, email and password.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Turn the password into a hash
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

// Login: check email and password (patient or caregiver)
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

    // Compare the typed password with the saved hash
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Wrong password.' });
    }

    res.json({
      message: 'Login successful',
      user: { id: user.id, full_name: user.full_name, email: user.email, role: roleName },
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Could not log in.' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', async () => {
  console.log(`MedCare server running on port ${PORT}`);
  try {
    await pool.query('SELECT 1');
    console.log('Connected to MySQL database:', process.env.DB_NAME);
  } catch (err) {
    console.error('Could NOT connect to MySQL:', err.message);
  }
});
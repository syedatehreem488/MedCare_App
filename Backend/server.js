const express = require('express'); 
const cors = require('cors');    //allows requests from frontend app to communicate with the backend
require('dotenv').config({ quiet: true });  // Loads environment variables from the .env file
const pool = require('./db');   //Imports the db connection pool from db.js file
const bcrypt = require('bcrypt');   // turns a password into a hash

const tokenMaker = require('jsonwebtoken');

const requireLogin = require('./requireLogin');

const app = express();   //Creates our Express application(backend server application)
app.use(cors());           
app.use(express.json());  //Allows Express to read JSON data sent by the frontend (JSON text → object)

app.use('/api/care', require('./routes/careTeam'));
app.use('/api/alerts', require('./routes/alerts'));
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'MedCare API is running smoothly' });
});
app.get('/api/me', requireLogin, (req, res) => {
  res.json({ user: req.user });
});

// receive req from app.js
app.get('/api/welcome', async (req, res) => {
  try {
    // data 
    const [[{ patients }]]   = await pool.query('SELECT COUNT(*) AS patients FROM patient');
    const [[{ caregivers }]] = await pool.query('SELECT COUNT(*) AS caregivers FROM caregiver');
    const [[{ medicines }]]  = await pool.query('SELECT COUNT(*) AS medicines FROM medicine');
    // returning data to app in json (text format)
    res.json({   //sends a JSON response
      appName: 'MedCare',
      tagline: 'Never miss a dose. Keep your family in the loop.',
      dbConnected: true,
      stats: { patients, caregivers, medicines },  //stat sends the three counts as patients: 5
    });
  } 
  catch (err) {
    console.error('Database error:', err.message); //Sends an error response to the backend terminal
    res.status(500).json({ dbConnected: false, error: 'Could not connect to the database' });  //Sends an error response to the frontend
  }
});

// Creating the registration route
app.post('/api/register', async (req, res) => {   //creates a POST route because we are sending new information
  try {
    const { full_name, phone, email, password, date_of_birth, role } = req.body;
    const isCaregiver = role === 'caregiver';

    if (!full_name || !phone || !email || !password) {
      return res.status(400).json({ error: 'Please fill in name, phone, email and password.' });
      //status(400) = Bad Request (the request has invalid or missing information)
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Turn the password into a hash
    const password_hash = await bcrypt.hash(password, 10);

    // Save in the caregiver table or the patient table, depending on the role

    let result;  //store the result returned by MySQL after inserting the new account
    if (isCaregiver) {
      [result] = await pool.query(
        'INSERT INTO caregiver (full_name, phone, email, password_hash) VALUES (?, ?, ?, ?)',
        [full_name, phone, email, password_hash]
      );
    } 
    else {
      [result] = await pool.query(
        'INSERT INTO patient (full_name, phone, email, password_hash, date_of_birth) VALUES (?, ?, ?, ?, ?)',
        [full_name, phone, email, password_hash, date_of_birth || null]
      );
    }

//Sends success or error response to the frontend
    res.status(201).json({
      message: 'Account created',
      id: result.insertId,
      role: isCaregiver ? 'caregiver' : 'patient',
    });
  } 
  catch (err) {
    if (err.code === 'ER_DUP_ENTRY') // if phone or email is already registered
    {
      return res.status(409).json({ error: 'This phone or email is already registered.' });
    }
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Could not create account.' });
  }
});

// Creating login route
app.post('/api/login', async (req, res) => {  //Creates a POST route called /api/login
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

    let rows;  //store the database query results
    if (isCaregiver) {
      [rows] = await pool.query(
        'SELECT caregiver_id AS id, full_name, email, password_hash FROM caregiver WHERE email = ?',
        [email]
      );
    } 
    else {
      [rows] = await pool.query(
        'SELECT patient_id AS id, full_name, email, password_hash FROM patient WHERE email = ?',
        [email]
      );
    }

    if (rows.length === 0) { //if number of matching records is none
      return res.status(401).json({ error: `No ${roleName} account found with this email.` });
    }

    const user = rows[0];  //Stores the first matching database record in the user variable

    // Compare the typed password with the saved hash
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Wrong password.' });
    }
    //backend is createing a token for the user
    const token = tokenMaker.sign(       //function to create a digitally signed token
      { id: user.id, role: roleName },
      process.env.SECRET_WORD,
      { expiresIn: '30d' }
    );
    //Sending the token to frontend
    res.json({
      message: 'Login successful',
      user: { id: user.id, full_name: user.full_name, email: user.email, role: roleName },
      token: token,   
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Could not log in.' });
  }
});

//starting the backend server
const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', async () => {  //Starting the server(tells Express to start listening for incoming requests)
  console.log(`MedCare server running on port ${PORT}`);  //Prints a message in the terminal
  try {
    await pool.query('SELECT 1');  //simple test query to check whether MySQL responds
    console.log('Connected to MySQL database:', process.env.DB_NAME); //If successful: prints the database name
  } 
  catch (err) {
    console.error('Could NOT connect to MySQL:', err.message);
  }
});
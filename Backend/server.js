//creates the backend server.
const express = require('express');   //get express for server
//allows the frontend to communicate with the backend across origins.
const cors = require('cors');
// to get password from .env
require('dotenv').config({ quiet: true });
//gives the server access to the MySQL connection pool.
const pool = require('./db');   //run db.js
const bcrypt = require('bcrypt');   // turns a password into a hash
const tokenMaker = require('jsonwebtoken');
const requireLogin = require('./requireLogin');
const canAccessPatient = require('./canAccessPatient');

const app = express();
app.use(cors());          
app.use(express.json());  

app.use('/api/care', require('./routes/careTeam'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api', require('./routes/reminders'));
require('./missedDoses').startMissedDoseJob();

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'MedCare API is running smoothly' });
});

app.get('/api/me', requireLogin, (req, res) => {
  res.json({ user: req.user });
});

//Returns app information and database statistics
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

// Get today's scheduled medicines for a patient
app.get('/api/medicines/today', requireLogin, async (req, res) => {
  try {
    const { patient_id } = req.query;
    const patientId = Number(patient_id);

    if (!patient_id || !Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Please provide a valid patient_id.' });
    }

    if (!(await canAccessPatient(req.user, patientId))) {
      return res.status(403).json({ error: 'You are not allowed to access this patient.' });
    }

    await pool.query(
      `INSERT INTO dose_log (schedule_id, due_datetime)
       SELECT dose_schedule.schedule_id,
              TIMESTAMP(CURDATE(), dose_schedule.dose_time)
       FROM dose_schedule
       JOIN medicine ON medicine.medicine_id = dose_schedule.medicine_id
       WHERE medicine.patient_id = ?
         AND medicine.start_date <= CURDATE()
         AND (medicine.end_date IS NULL OR medicine.end_date >= CURDATE())
         AND FIND_IN_SET(DATE_FORMAT(CURDATE(), '%a'), dose_schedule.days) > 0
         AND NOT EXISTS (
           SELECT 1
           FROM dose_log
           WHERE dose_log.schedule_id = dose_schedule.schedule_id
             AND dose_log.due_datetime = TIMESTAMP(CURDATE(), dose_schedule.dose_time)
         )`,
      [patientId]
    );

    const [schedule] = await pool.query(
      `SELECT medicine.medicine_name, medicine.dosage,
              dose_schedule.dose_time, dose_schedule.schedule_id,
              dose_log.log_id, dose_log.due_datetime, dose_log.status, dose_log.delay_count
       FROM medicine
       JOIN dose_schedule ON dose_schedule.medicine_id = medicine.medicine_id
       LEFT JOIN dose_log
         ON dose_log.schedule_id = dose_schedule.schedule_id
        AND dose_log.due_datetime = TIMESTAMP(CURDATE(), dose_schedule.dose_time)
       WHERE medicine.patient_id = ?
         AND medicine.start_date <= CURDATE()
         AND (medicine.end_date IS NULL OR medicine.end_date >= CURDATE())
         AND FIND_IN_SET(DATE_FORMAT(CURDATE(), '%a'), dose_schedule.days) > 0
       ORDER BY dose_schedule.dose_time`,
      [patientId]
    );

    res.json({ schedule });
  } catch (err) {
    console.error("Get today's medicine schedule error:", err.message);
    res.status(500).json({ error: "Could not get today's medicine schedule." });
  }
});

// Get previous dose history for a patient
app.get('/api/medicines/history', requireLogin, async (req, res) => {
  try {
    const { patient_id } = req.query;
    const patientId = Number(patient_id);

    if (!patient_id || !Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Please provide a valid patient_id.' });
    }

    if (!(await canAccessPatient(req.user, patientId))) {
      return res.status(403).json({ error: 'You are not allowed to access this patient.' });
    }

    const [history] = await pool.query(
      `SELECT dose_log.log_id, medicine.medicine_name, medicine.dosage,
              DATE_FORMAT(dose_log.due_datetime, '%Y-%m-%d') AS due_date,
              DATE_FORMAT(dose_log.due_datetime, '%H:%i:%s') AS due_time,
              dose_log.status
       FROM dose_log
       JOIN dose_schedule ON dose_schedule.schedule_id = dose_log.schedule_id
       JOIN medicine ON medicine.medicine_id = dose_schedule.medicine_id
       WHERE medicine.patient_id = ? AND dose_log.due_datetime < NOW()
       ORDER BY dose_log.due_datetime DESC`,
      [patientId]
    );

    res.json({ history });
  } catch (err) {
    console.error('Get medicine history error:', err.message);
    res.status(500).json({ error: 'Could not get the medicine history.' });
  }
});

// Get this week's dose totals for a patient
app.get('/api/medicines/weekly-adherence', requireLogin, async (req, res) => {
  try {
    const { patient_id } = req.query;
    const patientId = Number(patient_id);

    if (!patient_id || !Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Please provide a valid patient_id.' });
    }

    if (!(await canAccessPatient(req.user, patientId))) {
      return res.status(403).json({ error: 'You are not allowed to access this patient.' });
    }

    const [rows] = await pool.query(
      `SELECT COUNT(*) AS totalScheduledDoses,
              COALESCE(SUM(CASE WHEN dose_log.status = 'Taken' THEN 1 ELSE 0 END), 0) AS takenDoses,
              COALESCE(SUM(CASE WHEN dose_log.status = 'Missed' THEN 1 ELSE 0 END), 0) AS missedDoses,
              ROUND(
                100.0 * COALESCE(SUM(CASE WHEN dose_log.status = 'Taken' THEN 1 ELSE 0 END), 0)
                / NULLIF(COUNT(*), 0),
                1
              ) AS adherencePercentage
       FROM dose_log
       JOIN dose_schedule ON dose_schedule.schedule_id = dose_log.schedule_id
       JOIN medicine ON medicine.medicine_id = dose_schedule.medicine_id
       WHERE medicine.patient_id = ?
         AND YEARWEEK(dose_log.due_datetime, 1) = YEARWEEK(CURDATE(), 1)`,
      [patientId]
    );

    const weeklySummary = rows[0];
    if (Number(weeklySummary.totalScheduledDoses) === 0) {
      return res.json({ weeklySummary: null });
    }

    res.json({ weeklySummary });
  } catch (err) {
    console.error('Get weekly adherence error:', err.message);
    res.status(500).json({ error: 'Could not get weekly adherence.' });
  }
});

// Get medicines belonging to a patient
app.get('/api/medicines', requireLogin, async (req, res) => {
  try {
    const { patient_id } = req.query;
    const patientId = Number(patient_id);

    if (!patient_id || !Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({ error: 'Please provide a valid patient_id.' });
    }

    if (!(await canAccessPatient(req.user, patientId))) {
      return res.status(403).json({ error: 'You are not allowed to access this patient.' });
    }

    const [medicines] = await pool.query(
      'SELECT * FROM medicine WHERE patient_id = ?',
      [patientId]
    );

    res.json({ medicines });
  } catch (err) {
    console.error('Get medicines error:', err.message);
    res.status(500).json({ error: 'Could not get the medicines.' });
  }
});

// Add a medicine for an existing patient
app.post('/api/medicines', requireLogin, async (req, res) => {
  try {
    const { patient_id, medicine_name, dosage, instructions, start_date, end_date, dose_time } = req.body || {};
    const patientId = Number(patient_id);
    const doseTime = typeof dose_time === 'string' ? dose_time.trim() : '';

    if (
      !Number.isInteger(patientId) ||
      patientId <= 0 ||
      typeof medicine_name !== 'string' ||
      !medicine_name.trim() ||
      typeof dosage !== 'string' ||
      !dosage.trim() ||
      typeof start_date !== 'string' ||
      !start_date.trim() ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(doseTime)
    ) {
      return res.status(400).json({
        error: 'Please provide valid medicine details and a dose_time in HH:mm format.',
      });
    }

    if (!(await canAccessPatient(req.user, patientId))) {
      return res.status(403).json({ error: 'You are not allowed to access this patient.' });
    }

    const [patients] = await pool.query(
      'SELECT patient_id FROM patient WHERE patient_id = ?',
      [patientId]
    );
    if (patients.length === 0) {
      return res.status(404).json({ error: 'Patient not found.' });
    }

    const connection = await pool.getConnection();
    let result;
    let transactionStarted = false;
    try {
      await connection.beginTransaction();
      transactionStarted = true;

      [result] = await connection.query(
        `INSERT INTO medicine (patient_id, medicine_name, dosage, instructions, start_date, end_date)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [patientId, medicine_name.trim(), dosage.trim(), instructions || null, start_date, end_date || null]
      );

      await connection.query(
        'INSERT INTO dose_schedule (medicine_id, dose_time) VALUES (?, ?)',
        [result.insertId, doseTime]
      );

      await connection.commit();
      transactionStarted = false;
    } catch (err) {
      if (transactionStarted) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error('Add medicine transaction rollback error:', rollbackError.message);
        }
      }
      throw err;
    } finally {
      connection.release();
    }

    res.status(201).json({
      message: 'Medicine added successfully.',
      medicine_id: result.insertId,
      patient_id: patientId,
    });
  } catch (err) {
    console.error('Add medicine error:', err.message);
    res.status(500).json({ error: 'Could not add the medicine.' });
  }
});

// Update an existing medicine
app.put('/api/medicines/:id', requireLogin, async (req, res) => {
  try {
    const medicineId = Number(req.params.id);
    const { medicine_name, dosage, instructions, start_date, end_date } = req.body || {};

    if (
      !Number.isInteger(medicineId) ||
      medicineId <= 0 ||
      typeof medicine_name !== 'string' ||
      !medicine_name.trim() ||
      typeof dosage !== 'string' ||
      !dosage.trim() ||
      typeof start_date !== 'string' ||
      !start_date.trim() ||
      (instructions !== undefined && instructions !== null && typeof instructions !== 'string') ||
      (end_date !== undefined && end_date !== null && typeof end_date !== 'string')
    ) {
      return res.status(400).json({ error: 'Please provide valid medicine details.' });
    }

    const [medicines] = await pool.query(
      'SELECT medicine_id, patient_id FROM medicine WHERE medicine_id = ?',
      [medicineId]
    );
    if (medicines.length === 0) {
      return res.status(404).json({ error: 'Medicine not found.' });
    }

    if (!(await canAccessPatient(req.user, medicines[0].patient_id))) {
      return res.status(403).json({ error: 'You are not allowed to access this patient.' });
    }

    await pool.query(
      `UPDATE medicine
       SET medicine_name = ?, dosage = ?, instructions = ?, start_date = ?, end_date = ?
       WHERE medicine_id = ?`,
      [
        medicine_name.trim(),
        dosage.trim(),
        instructions || null,
        start_date,
        end_date || null,
        medicineId,
      ]
    );

    res.json({ message: 'Medicine updated successfully.' });
  } catch (err) {
    console.error('Update medicine error:', err.message);
    res.status(500).json({ error: 'Could not update the medicine.' });
  }
});

// Delete an existing medicine
app.delete('/api/medicines/:id', requireLogin, async (req, res) => {
  try {
    const medicineId = Number(req.params.id);

    if (!Number.isInteger(medicineId) || medicineId <= 0) {
      return res.status(400).json({ error: 'Please provide a valid medicine ID.' });
    }

    const [medicines] = await pool.query(
      'SELECT medicine_id, patient_id FROM medicine WHERE medicine_id = ?',
      [medicineId]
    );
    if (medicines.length === 0) {
      return res.status(404).json({ error: 'Medicine not found.' });
    }

    if (!(await canAccessPatient(req.user, medicines[0].patient_id))) {
      return res.status(403).json({ error: 'You are not allowed to access this patient.' });
    }

    await pool.query(
      'DELETE FROM medicine WHERE medicine_id = ?',
      [medicineId]
    );

    res.json({ message: 'Medicine deleted successfully.' });
  } catch (err) {
    console.error('Delete medicine error:', err.message);
    res.status(500).json({ error: 'Could not delete the medicine.' });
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

    const token = tokenMaker.sign(
      { id: user.id, role: roleName },
      process.env.SECRET_WORD,
      { expiresIn: '30d' }
    );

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
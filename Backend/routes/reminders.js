const express = require('express');
const router = express.Router();
const db = require('../db');
const checkLogin = require('../requireLogin');
const { addAlerts } = require('../doseTools');

// Patient: Taken / Skip / Delay
router.post('/doses/:id/respond', checkLogin, async (req, res) => {
  try {
    const { action } = req.body;
    if (!['Taken', 'Skip', 'Delay'].includes(action)) {
      return res.status(400).json({ error: 'Action must be Taken, Skip or Delay.' });
    }

    const [[dose]] = await db.query(
      `SELECT l.status, l.delay_count, m.patient_id,
              DATE_FORMAT(l.response_time, '%h:%i %p') AS taken_at
       FROM dose_log l
       JOIN dose_schedule s ON s.schedule_id = l.schedule_id
       JOIN medicine m ON m.medicine_id = s.medicine_id
       WHERE l.log_id = ?`,
      [req.params.id]
    );
    // Only the patient who owns this dose can answer it
    if (!dose || req.user.role !== 'patient' || dose.patient_id !== req.user.id) {
      return res.status(404).json({ error: 'Dose not found.' });
    }
    if (dose.status === 'Taken') {
      return res.status(409).json({ error: `You already took this dose at ${dose.taken_at}.` });
    }
    if (dose.status === 'Missed' || dose.status === 'Skipped') {
      return res.status(409).json({ error: `This dose is already marked ${dose.status}.` });
    }

    if (action === 'Taken') {
      await db.query(
        'UPDATE dose_log SET status = "Taken", response_time = NOW() WHERE log_id = ?',
        [req.params.id]
      );
      return res.json({ message: 'Dose marked as taken.' });
    }

    if (action === 'Skip') {
      await db.query(
        'UPDATE dose_log SET status = "Skipped", response_time = NOW() WHERE log_id = ?',
        [req.params.id]
      );
      await addAlerts(req.params.id, 'Skipped');
      return res.json({ message: 'Dose skipped. Your caregivers will be told.' });
    }

    // Delay: keep due_datetime as it is (Haleema's route matches on it)
    if (dose.delay_count >= 2) {
      return res.status(400).json({ error: 'You can delay a dose only 2 times.' });
    }
    await db.query(
      'UPDATE dose_log SET status = "Delayed", delay_count = delay_count + 1 WHERE log_id = ?',
      [req.params.id]
    );
    res.json({ message: 'Reminder moved 15 minutes later.' });
  } catch (err) {
    console.error('Respond error:', err.message);
    res.status(500).json({ error: 'Could not save your answer.' });
  }
});

// Patient: see grace period
router.get('/grace-period', checkLogin, async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ error: 'Only a patient has a grace period.' });
    }
    const [[patient]] = await db.query(
      'SELECT grace_period FROM patient WHERE patient_id = ?', [req.user.id]
    );
    res.json({ grace_period: patient.grace_period });
  } catch (err) {
    console.error('Get grace period error:', err.message);
    res.status(500).json({ error: 'Could not get the grace period.' });
  }
});

// Patient: change grace period (15 to 60 minutes)
router.put('/grace-period', checkLogin, async (req, res) => {
  try {
    const minutes = Number(req.body.minutes);
    if (req.user.role !== 'patient') {
      return res.status(403).json({ error: 'Only a patient can change this.' });
    }
    if (!Number.isInteger(minutes) || minutes < 15 || minutes > 60) {
      return res.status(400).json({ error: 'Grace period must be 15 to 60 minutes.' });
    }
    await db.query('UPDATE patient SET grace_period = ? WHERE patient_id = ?', [minutes, req.user.id]);
    res.json({ message: 'Grace period saved.' });
  } catch (err) {
    console.error('Grace period error:', err.message);
    res.status(500).json({ error: 'Could not save the grace period.' });
  }
});

module.exports = router;
const express = require('express');
const router = express.Router();
const db = require('../db');
const checkLogin = require('../requireLogin');

// Caregiver sees their alerts
router.get('/', checkLogin, async (req, res) => {
  try {
    // Only a caregiver can see alerts
    if (req.user.role !== 'caregiver') {
      return res.status(403).json({ error: 'Only a caregiver can see alerts.' });
    }

    const [alerts] = await db.query(
      `SELECT alert.alert_id AS id, alert.alert_type, alert.sent_at, alert.is_seen,
              patient.full_name AS patient_name, patient.phone AS patient_phone,
              medicine.medicine_name, dose_log.due_datetime
       FROM alert
       JOIN dose_log ON dose_log.log_id = alert.log_id
       JOIN dose_schedule ON dose_schedule.schedule_id = dose_log.schedule_id
       JOIN medicine ON medicine.medicine_id = dose_schedule.medicine_id
       JOIN patient ON patient.patient_id = medicine.patient_id
       JOIN care_link ON care_link.patient_id = patient.patient_id
                     AND care_link.caregiver_id = alert.caregiver_id
                     AND care_link.link_status = 'Active'
       WHERE alert.caregiver_id = ?
       ORDER BY alert.sent_at DESC`,
      [req.user.id]
    );

    res.json({ alerts: alerts });
  } catch (err) {
    console.error('Get alerts error:', err.message);
    res.status(500).json({ error: 'Could not get the alerts.' });
  }
});

// Mark all alerts of this caregiver as seen
router.post('/mark-seen', checkLogin, async (req, res) => {
  try {
    if (req.user.role !== 'caregiver') {
      return res.status(403).json({ error: 'Only a caregiver can do this.' });
    }
    await db.query('UPDATE alert SET is_seen = 1 WHERE caregiver_id = ?', [req.user.id]);    //Marks alerts as seen
    res.json({ message: 'Alerts marked as seen' });
  } catch (err) {
    console.error('Mark seen error:', err.message);
    res.status(500).json({ error: 'Could not mark alerts as seen.' });
  }
});

module.exports = router;
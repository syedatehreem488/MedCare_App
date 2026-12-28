const db = require('./db');

// Make today's dose_log rows (Pending) for every patient. Safe to run many times.
async function createTodayRows() {
  await db.query(
    `INSERT INTO dose_log (schedule_id, due_datetime)
     SELECT s.schedule_id, TIMESTAMP(CURDATE(), s.dose_time)
     FROM dose_schedule s
     JOIN medicine m ON m.medicine_id = s.medicine_id
     WHERE m.start_date <= CURDATE()
       AND (m.end_date IS NULL OR m.end_date >= CURDATE())
       AND FIND_IN_SET(DATE_FORMAT(CURDATE(), '%a'), s.days)
       AND NOT EXISTS (SELECT 1 FROM dose_log l
                       WHERE l.schedule_id = s.schedule_id
                         AND DATE(l.due_datetime) = CURDATE())`
  );
}

// One alert row for every Active caregiver of this dose's patient
async function addAlerts(logId, type) {
  await db.query(
    `INSERT INTO alert (log_id, caregiver_id, alert_type)
     SELECT l.log_id, cl.caregiver_id, ?
     FROM dose_log l
     JOIN dose_schedule s ON s.schedule_id = l.schedule_id
     JOIN medicine m ON m.medicine_id = s.medicine_id
     JOIN care_link cl ON cl.patient_id = m.patient_id AND cl.link_status = 'Active'
     WHERE l.log_id = ?`,
    [type, logId]
  );
}

module.exports = { createTodayRows, addAlerts };
const db = require('./db');
const { createTodayRows, addAlerts } = require('./doseTools');

async function checkMissedDoses() {
  try {
    await createTodayRows();   // so doses exist even if the patient never opened the app

    // Pending or Delayed doses whose time + delays + grace period has passed
    const [late] = await db.query(
      `SELECT l.log_id
       FROM dose_log l
       JOIN dose_schedule s ON s.schedule_id = l.schedule_id
       JOIN medicine m ON m.medicine_id = s.medicine_id
       JOIN patient p ON p.patient_id = m.patient_id
       WHERE l.status IN ('Pending', 'Delayed')
         AND NOW() > DATE_ADD(l.due_datetime,
                     INTERVAL (15 * l.delay_count + p.grace_period) MINUTE)`
    );

    for (const dose of late) {
      await db.query('UPDATE dose_log SET status = "Missed" WHERE log_id = ?', [dose.log_id]);
      await addAlerts(dose.log_id, 'Missed');
    }
    if (late.length > 0) console.log(`Marked ${late.length} dose(s) as Missed`);
  } catch (err) {
    console.error('Missed dose check error:', err.message);
  }
}

// shortcut: runs inside the server, so no checks while the server is off (fine for our demo)
function startMissedDoseJob() {
  checkMissedDoses();                       // once at start
  setInterval(checkMissedDoses, 60 * 1000); // then every minute
}

module.exports = { startMissedDoseJob };
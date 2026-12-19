const db = require('./db');

async function canAccessPatient(user, patientId) {
  // Patient can only see their own data
  if (user.role === 'patient') {
    return user.id === Number(patientId);
  }

  // Caregiver can only see a linked patient
  const [links] = await db.query(
    'SELECT * FROM care_link WHERE patient_id = ? AND caregiver_id = ? AND link_status = "Active"',
    [patientId, user.id]
  );
  return links.length > 0;
}

module.exports = canAccessPatient;
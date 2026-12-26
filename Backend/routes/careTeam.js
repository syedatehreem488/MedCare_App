const express = require('express');
const router = express.Router();
const db = require('../db');
const checkLogin = require('../requireLogin');
const canAccessPatient = require('../canAccessPatient');

// Patient creates an invite code
router.post('/make-code', checkLogin,async (req, res) => {   //when patient presses the Make Invite Code button,the frontend sends a request to this route
  try {
    // Check if the user is a patient
    if (req.user.role !== 'patient') {
      return res.status(403).json({ error: 'Only a patient can make a code.' });
    }

    // Generate a random 6-digit code
    const inviteCode = String(Math.floor(100000 + Math.random() * 900000));

    // Save the code in database with 24 hours expiry
    await db.query(
      'UPDATE patient SET invite_code = ?, code_expires = DATE_ADD(NOW(), INTERVAL 24 HOUR) WHERE patient_id = ?',
      [inviteCode, req.user.id]
    );
    res.json({ message: 'Code is ready', code: inviteCode });
  } 
  catch (err) {
    console.error('Make code error:', err.message);
    res.status(500).json({ error: 'Could not make a code.' });
  }
});

 // Caregiver uses a code to link with a patient
router.post('/use-code', checkLogin, async (req, res) => {
  try {
    // Check if the logged-in user is a caregiver
    if (req.user.role !== 'caregiver') {
      return res.status(403).json({ error: 'Only a caregiver can use a code.' });
    }
    const { code, relation } = req.body;
    // Check if the code was entered
    if (!code) {
      return res.status(400).json({ error: 'Please enter the code.' });
    }
    // Find the patient with this code and check if it is still valid
    const [patient] = await db.query(
      'SELECT patient_id FROM patient WHERE invite_code = ? AND code_expires > NOW()',
      [code]
    );
    //if no patient found
    if (patient.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired code' });
    }
    //found the patient
    const patientId = patient[0].patient_id;
    const caregiverId = req.user.id;

    // Check if the caregiver is already linked with this patient
    const [oldLink] = await db.query(
      'SELECT link_status FROM care_link WHERE patient_id = ? AND caregiver_id = ?',
      [patientId, caregiverId]
    );

    if (oldLink.length > 0 && oldLink[0].link_status === 'Active') {
      return res.status(409).json({ error: 'You are already linked with this patient.' });
    }
    //if old relation exists
    if (oldLink.length > 0) {
      // Activate the old link again
      await db.query(
        'UPDATE care_link SET link_status = "Active", linked_on = NOW(), relation = ? WHERE patient_id = ? AND caregiver_id = ?',
        [relation || 'Caregiver', patientId, caregiverId]
      );
    } 
    else {
      //If no previous connection exists
      await db.query(
        'INSERT INTO care_link (patient_id, caregiver_id, relation, linked_on, link_status) VALUES (?, ?, ?, NOW(), "Active")',
        [patientId, caregiverId, relation || 'Caregiver']
      );
    }
    res.json({ message: 'Linked successfully' });
  } 
  catch (err) {
    console.error('Use code error:', err.message);
    res.status(500).json({ error: 'Could not link.' });
  }
});

 // Patient can see their caregivers list
router.get('/my-caregivers', checkLogin, async (req, res) => {
  try {
    // Check if the logged in user is a patient
    if (req.user.role !== 'patient') {
      return res.status(403).json({ error: 'Only a patient can see this list.' });
    }

    const [caregivers] = await db.query(
      `SELECT caregiver.caregiver_id AS id, caregiver.full_name, caregiver.phone, care_link.relation
       FROM care_link
       JOIN caregiver ON caregiver.caregiver_id = care_link.caregiver_id
       WHERE care_link.patient_id = ? AND care_link.link_status = 'Active'`,
      [req.user.id]
    );

    res.json({ caregivers: caregivers });
  } 
  catch (err) {
    console.error('My caregivers error:', err.message);
    res.status(500).json({ error: 'Could not get the list.' });
  }
});

 // Patient removes a caregiver from their care team
router.post('/remove-caregiver', checkLogin, async (req, res) => {
  try {
    // Check if the logged-in user is a patient
    if (req.user.role !== 'patient') {
      return res.status(403).json({ error: 'Only a patient can remove a caregiver.' });
    }
    const { caregiverId } = req.body;
    // Check if a caregiver was selected
    if (!caregiverId) {
      return res.status(400).json({ error: 'Please choose a caregiver.' });
    }
    const [result] = await db.query(
      'UPDATE care_link SET link_status = "Removed" WHERE patient_id = ? AND caregiver_id = ? AND link_status = "Active"',
      [req.user.id, caregiverId]
    );
    // Check if any caregiver link was removed
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'This caregiver is not in your care team.' });
    }

    res.json({ message: 'Caregiver removed' });
  } catch (err) {
    console.error('Remove caregiver error:', err.message);
    res.status(500).json({ error: 'Could not remove the caregiver.' });
  }
});

 // Caregiver can see their patients list
router.get('/my-patients', checkLogin, async (req, res) => {
  try {
    // Check if the logged-in user is a caregiver
    if (req.user.role !== 'caregiver') {
      return res.status(403).json({ error: 'Only a caregiver can see this list.' });
    }

    const [patients] = await db.query(
      `SELECT patient.patient_id AS id, patient.full_name, patient.phone, care_link.relation
       FROM care_link
       JOIN patient ON patient.patient_id = care_link.patient_id
       WHERE care_link.caregiver_id = ? AND care_link.link_status = 'Active'`,
      [req.user.id]
    );

    res.json({ patients: patients });
  } catch (err) {
    console.error('My patients error:', err.message);
    res.status(500).json({ error: 'Could not get the list.' });
  }
});

// Test route: Check if this user can view this patient
router.get('/check/:patientId', checkLogin, async (req, res) => {
  try {
    const allowed = await canAccessPatient(req.user, req.params.patientId);
    res.json({ allowed: allowed });
  } catch (err) {
    console.error('Check error:', err.message);
    res.status(500).json({ error: 'Could not check.' });
  }
});

module.exports = router;

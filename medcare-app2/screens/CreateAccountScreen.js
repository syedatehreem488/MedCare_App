// screens/CreateAccountScreen.js - sign up form for a new patient or caregiver
// When the button is pressed, it sends the form data to the backend (POST /api/register).
import { useState } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { API_URL } from '../config';

// Returns true only if the text looks like something@gmail.com
const isValidEmail = (text) => /^[^\s@]+@gmail\.com$/i.test(text);

// True if the text is a real date written as YYYY-MM-DD, and not in the future
const isValidDate = (text) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(text);
  if (isNaN(d.getTime())) return false;
  if (d.toISOString().slice(0, 10) !== text) return false; // catches fake dates like 2026-02-31
  return d <= new Date();
};

export default function CreateAccountScreen({ navigation }) {
  const [role, setRole] = useState('patient'); // 'patient' or 'caregiver'
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const createAccount = async () => {
    setError('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email.trim())) {
      setError('Please enter a valid email, like you@gmail.com.');
      return;
    }
    if (!/^\d{11}$/.test(phone)) {
      setError('Phone number must be exactly 11 digits, like 03001234567.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (role === 'patient' && !isValidDate(dob.trim())) {
      setError('Date of birth must look like YYYY-MM-DD.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: role,
          full_name: fullName,
          phone: phone,
          email: email,
          password: password,
          date_of_birth: role === 'patient' ? (dob.trim() || null) : null,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || 'Something went wrong.');
        return;
      }
      Alert.alert('Account created', 'You can now log in.', [
        { text: 'OK', onPress: () => navigation.navigate('Login') },
      ]);
    } catch (err) {
      setError('Could not reach the server. ' +
        'Make sure the backend is running and the IP in config.js is correct.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Create your account</Text>

      <Text style={styles.label}>I am a</Text>
      <View style={styles.roleRow}>
        <TouchableOpacity
          style={[styles.roleButton, role === 'patient' && styles.roleButtonActive]}
          onPress={() => setRole('patient')}
        >
          <Text style={[styles.roleText, role === 'patient' && styles.roleTextActive]}>Patient</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.roleButton, role === 'caregiver' && styles.roleButtonActive]}
          onPress={() => setRole('caregiver')}
        >
          <Text style={[styles.roleText, role === 'caregiver' && styles.roleTextActive]}>Caregiver</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Full name</Text>
      <TextInput style={styles.input} value={fullName} onChangeText={setFullName}
        placeholder="e.g. Ahmed Raza" />

      {role === 'patient' && (
        <>
          <Text style={styles.label}>Date of birth</Text>
          <TextInput
            style={styles.input}
            value={dob}
            onChangeText={setDob}
            placeholder="1990-05-23"
            keyboardType="numbers-and-punctuation"
          />
        </>
      )}

      <Text style={styles.label}>Phone</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone}
        placeholder="03001234567" keyboardType="phone-pad" />

      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail}
        placeholder="you@gmail.com" keyboardType="email-address" autoCapitalize="none" />

      <Text style={styles.label}>Password</Text>
      <TextInput style={styles.input} value={password} onChangeText={setPassword}
        placeholder="At least 6 characters" secureTextEntry autoCapitalize="none" />

      <Text style={styles.label}>Confirm password</Text>      <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword}
        placeholder="Type the password again" secureTextEntry autoCapitalize="none" />

      {error !== '' && <Text style={styles.errorText}>{error}</Text>}

      <TouchableOpacity style={styles.button} onPress={createAccount} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>I already have an account</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  label: { fontSize: 15, color: '#4A6670', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#CFE0E2',
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16,
  },
  roleRow: { flexDirection: 'row' },
  roleButton: {
    flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 2, borderColor: '#1F6F78',
    alignItems: 'center', marginRight: 8, backgroundColor: '#fff',
  },
  roleButtonActive: { backgroundColor: '#1F6F78' },
  roleText: { color: '#1F6F78', fontSize: 16, fontWeight: '600' },
  roleTextActive: { color: '#fff' },
  errorText: { color: '#B23A48', fontSize: 15, marginTop: 14 },
  button: {
    backgroundColor: '#1F6F78', paddingVertical: 16, borderRadius: 12,
    alignItems: 'center', marginTop: 24,
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  link: { color: '#1F6F78', fontSize: 16, fontWeight: '600', textAlign: 'center', marginTop: 20 },
});

// screens/CreateAccountScreen.js - sign up form for a new patient or caregiver.
// It sends the form to the backend (POST /api/register). The server checks every box
// and sends back a clear error, so the app only checks what the server never sees.
import { useState } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { API_URL } from '../config';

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
    // The confirm box is never sent, so this is the one check the app must do itself
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          full_name: fullName,
          phone: phone.trim(),
          email: email.trim(),
          password,
          date_of_birth: dob.trim(),
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error); // the server's message, e.g. "Phone number must be exactly 11 digits"
        return;
      }
      Alert.alert('Account created', 'You can now log in.', [
        { text: 'OK', onPress: () => navigation.navigate('Login') },
      ]);
    } catch (err) {
      setError('Could not reach the server. Make sure the backend is running and the IP in config.js is correct.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Create your account</Text>

      <RolePicker role={role} setRole={setRole} />

      <Text style={styles.label}>Full name</Text>
      <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="e.g. Ahmed Raza" />

      {role === 'patient' && (
        <>
          <Text style={styles.label}>Date of birth</Text>
          <TextInput style={styles.input} value={dob} onChangeText={setDob}
            placeholder="1990-05-23" keyboardType="numbers-and-punctuation" />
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

      <Text style={styles.label}>Confirm password</Text>
      <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword}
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

// The Patient / Caregiver buttons. LoginScreen uses this too.
export function RolePicker({ role, setRole }) {
  return (
    <>
      <Text style={styles.label}>I am a</Text>
      <View style={styles.roleRow}>
        {['patient', 'caregiver'].map((r) => (
          <TouchableOpacity key={r} style={[styles.roleButton, role === r && styles.roleButtonActive]}
            onPress={() => setRole(r)}>
            <Text style={[styles.roleText, role === r && styles.roleTextActive]}>
              {r === 'patient' ? 'Patient' : 'Caregiver'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </>
  );
}

// Form styles. LoginScreen uses these too.
export const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  label: { fontSize: 15, color: '#4A6670', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#CFE0E2',
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16,
  },
  roleRow: { flexDirection: 'row', gap: 8 },
  roleButton: {
    flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 2, borderColor: '#1F6F78',
    alignItems: 'center', backgroundColor: '#fff',
  },
  roleButtonActive: { backgroundColor: '#1F6F78' },
  roleText: { color: '#1F6F78', fontSize: 16, fontWeight: '600' },
  roleTextActive: { color: '#fff' },
  errorText: { color: '#B23A48', fontSize: 15, marginTop: 14 },
  button: { backgroundColor: '#1F6F78', paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  link: { color: '#1F6F78', fontSize: 16, fontWeight: '600', textAlign: 'center', marginTop: 20 },
});
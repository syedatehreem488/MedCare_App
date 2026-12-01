// screens/LoginScreen.js - login form for an existing patient or caregiver.
// It sends role + email + password to the backend (POST /api/login).
import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { API_URL } from '../config';
import { RolePicker, styles } from './CreateAccountScreen'; // same buttons and look as sign up

export default function LoginScreen({ navigation }) {
  const [role, setRole] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const logIn = async () => {
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, email: email.trim(), password }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error); // e.g. "Wrong password."
        return;
      }
      // replace = Login is swapped for Home, so Back from Home goes to Welcome, not the form
      navigation.replace('Home', { user: json.user });
    } catch (err) {
      setError('Could not reach the server. Make sure the backend is running and the IP in config.js is correct.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Welcome back</Text>

      <RolePicker role={role} setRole={setRole} />

      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail}
        placeholder="you@gmail.com" keyboardType="email-address" autoCapitalize="none" />

      <Text style={styles.label}>Password</Text>
      <TextInput style={styles.input} value={password} onChangeText={setPassword}
        placeholder="Your password" secureTextEntry autoCapitalize="none" />

      {error !== '' && <Text style={styles.errorText}>{error}</Text>}

      <TouchableOpacity style={styles.button} onPress={logIn} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Log In</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('CreateAccount')}>
        <Text style={styles.link}>Create a new account</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
import { useState } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { API_URL } from '../config';           //tells the frontend where the backend is running
import { saveToken } from '../tokenStorage';   //function that saves the login token on the device

export default function LoginScreen({ navigation }) {
  const [role, setRole] = useState('patient');   // 'patient' or 'caregiver'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const logIn = async () => {   //runs when the user presses the Log In button
    setError('');
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/login`, {    //frontend sends a request to the backend's login route
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },  //tells the backend that we are sending data in JSON format
        body: JSON.stringify({ role: role, email: email.trim(), password: password }),  //converts JavaScript object into a JSON string
      });
      const json = await response.json();   //The backend checks the login details and sends a response

      if (!response.ok) {
        setError(json.error || 'Something went wrong.');
        return;
      }

      await saveToken(json.token);   //save token(created by backend) on the device
      console.log('Token saved:', json.token);
      
      // Login worked: open the Home screen and pass the user's info (patient or caregiver) to it
      navigation.navigate('Home', { user: json.user });
    } 
    catch (err) {
      setError('Could not reach the server. Make sure the backend is running and the IP in config.js is correct.');
    } 
    finally {
      setLoading(false);   //spiner stops ,login process finished
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Welcome back</Text>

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

      <Text style={styles.label}>Email</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="you@gmail.com" keyboardType="email-address" autoCapitalize="none" />

      <Text style={styles.label}>Password</Text>
      <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Your password" secureTextEntry autoCapitalize="none" />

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
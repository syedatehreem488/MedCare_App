// screens/CreateAccountScreen.js - sign up form
// When the button is pressed, it sends the form data to the backend (POST /api/register).
import { useState } from 'react';
import {
 StyleSheet, Text, TextInput, TouchableOpacity,
 ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { API_URL } from '../config';
export default function CreateAccountScreen({ navigation }) {
 const [fullName, setFullName] = useState('');
 const [phone, setPhone] = useState('');
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState('');
 const createAccount = async () => {
 setError('');
 setLoading(true);
 try {
 const response = await fetch(`${API_URL}/api/register`, {
 method: 'POST',
 headers: { 'Content-Type': 'application/json' },
 body: JSON.stringify({
 full_name: fullName,
 phone: phone,
 email: email,
 password: password,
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
MedCare Create Account and Login – Step-by-Step Build Guide
Page 13 of 32
 <Text style={styles.label}>Full name</Text>
 <TextInput style={styles.input} value={fullName} onChangeText={setFullName}
 placeholder="e.g. Ahmed Raza" />
 <Text style={styles.label}>Phone</Text>
 <TextInput style={styles.input} value={phone} onChangeText={setPhone}
 placeholder="03001234567" keyboardType="phone-pad" />
 <Text style={styles.label}>Email</Text>
 <TextInput style={styles.input} value={email} onChangeText={setEmail}
 placeholder="you@gmail.com" keyboardType="email-address" autoCapitalize="none" />
 <Text style={styles.label}>Password</Text>
 <TextInput style={styles.input} value={password} onChangeText={setPassword}
 placeholder="At least 6 characters" secureTextEntry autoCapitalize="none" />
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
 errorText: { color: '#B23A48', fontSize: 15, marginTop: 14 },
 button: {
 backgroundColor: '#1F6F78', paddingVertical: 16, borderRadius: 12,
 alignItems: 'center', marginTop: 24,
 },
 buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
 link: { color: '#1F6F78', fontSize: 16, fontWeight: '600', textAlign: 'center', marginTop: 20 },
});

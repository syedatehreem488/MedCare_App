import { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function MyCaregiversScreen() {
  const [caregivers, setCaregivers] = useState([]);
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  // Get the caregivers list from the server
  const getCaregivers = async () => {
    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/api/care/my-caregivers`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || 'Something went wrong.');
        return;
      }

      setCaregivers(data.caregivers);
    } catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  // Load caregivers when the screen opens
  useEffect(() => {
    getCaregivers();
  }, []);

  // Generate a new invite code
  const makeCode = async () => {
    setMessage('');
    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/api/care/make-code`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || 'Something went wrong.');
        return;
      }

      setCode(data.code);   //save the code in the code state
    } 
    catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  // Remove a caregiver from the list
  const removeCaregiver = async (caregiverId) => {
    setMessage('');
    try {
      const token = await getToken();
      const response = await fetch(`${API_URL}/api/care/remove-caregiver`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ caregiverId: caregiverId }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || 'Something went wrong.');
        return;
      }
      // Refresh the list after removing a caregiver
      getCaregivers();
    } 
    catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>My Care Team</Text>

      <TouchableOpacity style={styles.button} onPress={makeCode}>
        <Text style={styles.buttonText}>Make Invite Code</Text>
      </TouchableOpacity>

      {code !== '' && (
        <Text style={styles.codeText}>
          Your code: {code} (valid for 24 hours)
        </Text>
      )}

      {message !== '' && <Text style={styles.message}>{message}</Text>}

      <Text style={styles.subtitle}>My Caregivers</Text>

      {caregivers.length === 0 && (
        <Text style={styles.emptyText}>No caregivers linked yet.</Text>
      )}

      {caregivers.map((caregiver) => (
        <View key={caregiver.id} style={styles.card}>
          <Text style={styles.name}>{caregiver.full_name}</Text>
          <Text style={styles.detail}>{caregiver.relation}</Text>
          <Text style={styles.detail}>{caregiver.phone}</Text>

          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => removeCaregiver(caregiver.id)}
          >
            <Text style={styles.removeText}>Remove</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  subtitle: { fontSize: 20, fontWeight: 'bold', color: '#12343B', marginTop: 28, marginBottom: 10 },
  button: { backgroundColor: '#1F6F78', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  codeText: { fontSize: 18, color: '#1F6F78', fontWeight: 'bold', marginTop: 16 },
  message: { color: '#B23A48', fontSize: 15, marginTop: 14 },
  emptyText: { fontSize: 16, color: '#4A6670' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#CFE0E2' },
  name: { fontSize: 18, fontWeight: 'bold', color: '#12343B' },
  detail: { fontSize: 15, color: '#4A6670', marginTop: 4 },
  removeButton: { marginTop: 12, borderWidth: 2, borderColor: '#B23A48', borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  removeText: { color: '#B23A48', fontSize: 16, fontWeight: '600' },
});

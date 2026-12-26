import { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function MyPatientsScreen() {
  const [patients, setPatients] = useState([]);
  const [message, setMessage] = useState('');

  // Get the patients list from the server
  const getPatients = async () => {
    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/api/care/my-patients`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || 'Something went wrong.');
        return;
      }

      setPatients(data.patients);
    } 
    catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  // Load the patients when the screen opens
  useEffect(() => {
    getPatients();
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>My Patients</Text>

      {message !== '' && <Text style={styles.message}>{message}</Text>}

      {patients.length === 0 && (
        <Text style={styles.emptyText}>No patients linked yet.</Text>
      )}

      {patients.map((patient) => (
        <View key={patient.id} style={styles.card}>
          <Text style={styles.name}>{patient.full_name}</Text>
          <Text style={styles.detail}>{patient.phone}</Text>
          <Text style={styles.detail}>You are their {patient.relation}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  message: { color: '#B23A48', fontSize: 15, marginBottom: 14 },
  emptyText: { fontSize: 16, color: '#4A6670' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#CFE0E2' },
  name: { fontSize: 18, fontWeight: 'bold', color: '#12343B' },
  detail: { fontSize: 15, color: '#4A6670', marginTop: 4 },
});
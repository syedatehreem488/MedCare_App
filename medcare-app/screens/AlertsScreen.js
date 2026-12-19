import { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState([]);
  const [message, setMessage] = useState('');

  // Get the alerts from the server
  const getAlerts = async () => {
    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/api/alerts`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || 'Something went wrong.');
        return;
      }

      setAlerts(data.alerts);

      // The alerts are on the screen now, so mark them as seen
      await fetch(`${API_URL}/api/alerts/mark-seen`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  // Load the alerts when the screen opens
  useEffect(() => {
    getAlerts();
  }, []);

  // Open the phone dialer
  const callPatient = (phone) => {
    Linking.openURL(`tel:${phone}`);
  };

  // Show a nice name for each alert type
  const typeName = (type) => {
    if (type === 'Missed') return 'Missed dose';
    if (type === 'Skipped') return 'Skipped dose';
    return 'No response';
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Alerts</Text>

      {message !== '' && <Text style={styles.message}>{message}</Text>}

      {alerts.length === 0 && (
        <Text style={styles.emptyText}>No alerts yet.</Text>
      )}

      {alerts.map((oneAlert) => (
        <View key={oneAlert.id} style={styles.card}>
          {!oneAlert.is_seen && <Text style={styles.newTag}>NEW</Text>}

          <Text style={styles.type}>{typeName(oneAlert.alert_type)}</Text>
          <Text style={styles.name}>{oneAlert.patient_name}</Text>
          <Text style={styles.detail}>Medicine: {oneAlert.medicine_name}</Text>
          <Text style={styles.detail}>
            Time: {new Date(oneAlert.due_datetime).toLocaleString()}
          </Text>

          <TouchableOpacity
            style={styles.callButton}
            onPress={() => callPatient(oneAlert.patient_phone)}
          >
            <Text style={styles.callText}>Call Patient</Text>
          </TouchableOpacity>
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
  newTag: { color: '#B23A48', fontSize: 13, fontWeight: 'bold', marginBottom: 4 },
  type: { fontSize: 15, fontWeight: 'bold', color: '#B23A48' },
  name: { fontSize: 18, fontWeight: 'bold', color: '#12343B', marginTop: 4 },
  detail: { fontSize: 15, color: '#4A6670', marginTop: 4 },
  callButton: { marginTop: 12, backgroundColor: '#1F6F78', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  callText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
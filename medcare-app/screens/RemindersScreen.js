import { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import * as Notifications from 'expo-notifications';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

// Show the notification even when the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});

// Real time of a dose: due time + 15 minutes for every Delay
const doseTime = (dose) => new Date(new Date(dose.due_datetime).getTime() + dose.delay_count * 15 * 60 * 1000);
const isOpen = (dose) => dose.status === 'Pending' || dose.status === 'Delayed';

// Set one phone notification for every open dose that is still in the future
async function scheduleReminders(doses) {
  await Notifications.requestPermissionsAsync();
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Reminders', importance: Notifications.AndroidImportance.HIGH,
  });
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const dose of doses) {
    if (isOpen(dose) && doseTime(dose) > new Date()) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Time for your medicine', body: `${dose.medicine_name} (${dose.dosage})` },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: doseTime(dose), channelId: 'default' },
      });
    }
  }
}

export default function RemindersScreen({ route }) {
  const { user } = route.params;
  const [doses, setDoses] = useState([]);
  const [grace, setGrace] = useState('');
  const [message, setMessage] = useState('');

  const loadDoses = async () => {
    try {
      const token = await getToken();
      const headers = { Authorization: `Bearer ${token}` };

      // Haleema's route: today's doses with log_id, due_datetime, status, delay_count
      const response = await fetch(`${API_URL}/api/medicines/today?patient_id=${user.id}`, { headers });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || 'Something went wrong.');
        return;
      }
      setDoses(data.schedule);
      await scheduleReminders(data.schedule);

      const graceResponse = await fetch(`${API_URL}/api/grace-period`, { headers });
      const graceData = await graceResponse.json();
      if (graceResponse.ok) setGrace(String(graceData.grace_period));
    } catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  useEffect(() => {
    loadDoses();
  }, []);

  // Taken / Skip / Delay
  const respond = async (logId, action) => {
    try {
      const token = await getToken();
      const response = await fetch(`${API_URL}/api/doses/${logId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      setMessage(data.message || data.error);
      loadDoses();   // refresh the list and the notifications
    } catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  const saveGrace = async () => {
    try {
      const token = await getToken();
      const response = await fetch(`${API_URL}/api/grace-period`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ minutes: Number(grace) }),
      });
      const data = await response.json();
      setMessage(data.message || data.error);
    } catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  const showTime = (dose) => doseTime(dose).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Today's Reminders</Text>
      {message !== '' && <Text style={styles.message}>{message}</Text>}
      {doses.length === 0 && <Text style={styles.sub}>No doses for today.</Text>}

      {doses.map((dose) => (
        <View key={dose.log_id} style={styles.card}>
          <Text style={styles.name}>{dose.medicine_name} · {dose.dosage}</Text>
          <Text style={styles.sub}>{showTime(dose)} · {dose.status}</Text>

          {isOpen(dose) && (
            <View style={styles.row}>
              <TouchableOpacity style={styles.button} onPress={() => respond(dose.log_id, 'Taken')}>
                <Text style={styles.buttonText}>Taken</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => respond(dose.log_id, 'Skip')}>
                <Text style={styles.buttonText}>Skip</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => respond(dose.log_id, 'Delay')}>
                <Text style={styles.buttonText}>Delay 15 min</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      <Text style={styles.name}>Grace period (15 to 60 minutes)</Text>
      <TextInput style={styles.input} value={grace} onChangeText={setGrace} keyboardType="number-pad" />
      <TouchableOpacity style={styles.button} onPress={saveGrace}>
        <Text style={styles.buttonText}>Save</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 10 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  message: { color: '#b00020' },
  card: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, gap: 4 },
  name: { fontSize: 16, fontWeight: '600' },
  sub: { color: '#555' },
  row: { flexDirection: 'row', gap: 8, marginTop: 6 },
  button: { backgroundColor: '#2e7d6b', padding: 10, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
});
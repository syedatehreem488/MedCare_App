import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function TodayScreen({ route }) {
  const { user } = route.params;
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getTodaySchedule = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getToken();
      const response = await fetch(
        `${API_URL}/api/medicines/today?patient_id=${user.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Could not get today's schedule.");
        return;
      }

      setSchedule(data.schedule);
    } catch (err) {
      setError('Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useFocusEffect(
    useCallback(() => {
      getTodaySchedule();
    }, [getTodaySchedule])
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Today</Text>
      <Text style={styles.date}>{today}</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Daily Progress</Text>
        <Text style={styles.message}>
          Daily progress summary is not available yet.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Today's Scheduled Medicines</Text>

      {loading ? (
        <Text style={styles.message}>Loading...</Text>
      ) : error !== '' ? (
        <View>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.button} onPress={getTodaySchedule}>
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : schedule.length === 0 ? (
        <Text style={styles.message}>No medicines scheduled for today.</Text>
      ) : (
        schedule.map((medicine) => (
          <View key={medicine.schedule_id} style={styles.card}>
            <Text style={styles.medicineName}>{medicine.medicine_name}</Text>
            <Text style={styles.detail}>Dosage: {medicine.dosage}</Text>
            <Text style={styles.detail}>Time: {medicine.dose_time}</Text>
            <Text style={styles.detail}>
              Status: {medicine.status || 'No dose status recorded'}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B' },
  date: { fontSize: 16, color: '#4A6670', marginTop: 6, marginBottom: 20 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#12343B', marginBottom: 10 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#CFE0E2' },
  medicineName: { fontSize: 18, fontWeight: 'bold', color: '#12343B' },
  detail: { fontSize: 15, color: '#4A6670', marginTop: 4 },
  message: { fontSize: 16, color: '#4A6670', marginBottom: 20 },
  error: { color: '#B23A48', fontSize: 15, marginBottom: 14 },
  button: { backgroundColor: '#1F6F78', borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function WeeklyAdherenceScreen({ route }) {
  const { user } = route.params;
  const [weeklySummary, setWeeklySummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getWeeklySummary = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getToken();
      const response = await fetch(
        `${API_URL}/api/medicines/weekly-adherence?patient_id=${user.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Could not get weekly adherence.');
        return;
      }

      setWeeklySummary(data.weeklySummary);
    } catch (err) {
      setError('Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useFocusEffect(
    useCallback(() => {
      getWeeklySummary();
    }, [getWeeklySummary])
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Weekly Adherence</Text>

      {loading ? (
        <Text style={styles.message}>Loading...</Text>
      ) : error !== '' ? (
        <View>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.button} onPress={getWeeklySummary}>
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : !weeklySummary ? (
        <Text style={styles.message}>No weekly adherence data available.</Text>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Weekly Overview</Text>
          <Text style={styles.detail}>
            Total scheduled doses: {weeklySummary.totalScheduledDoses}
          </Text>
          <Text style={styles.detail}>Taken doses: {weeklySummary.takenDoses}</Text>
          <Text style={styles.detail}>Missed doses: {weeklySummary.missedDoses}</Text>
          <Text style={styles.detail}>
            Adherence: {weeklySummary.adherencePercentage}%
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#12343B', marginBottom: 10 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#CFE0E2' },
  detail: { fontSize: 15, color: '#4A6670', marginTop: 4 },
  message: { fontSize: 16, color: '#4A6670' },
  error: { color: '#B23A48', fontSize: 15, marginBottom: 14 },
  button: { backgroundColor: '#1F6F78', borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

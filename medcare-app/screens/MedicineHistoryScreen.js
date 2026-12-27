import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function MedicineHistoryScreen({ route }) {
  const { user } = route.params;
  const [doseHistory, setDoseHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getDoseHistory = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getToken();
      const response = await fetch(
        `${API_URL}/api/medicines/history?patient_id=${user.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Could not get medicine history.');
        return;
      }

      setDoseHistory(data.history);
    } catch (err) {
      setError('Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useFocusEffect(
    useCallback(() => {
      getDoseHistory();
    }, [getDoseHistory])
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Medicine History</Text>
      <Text style={styles.sectionTitle}>Previous Medicine Doses</Text>

      {loading ? (
        <Text style={styles.message}>Loading...</Text>
      ) : error !== '' ? (
        <View>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.button} onPress={getDoseHistory}>
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : doseHistory.length === 0 ? (
        <Text style={styles.message}>No medicine history to display.</Text>
      ) : (
        doseHistory.map((dose) => (
          <View key={dose.log_id} style={styles.card}>
            <Text style={styles.medicineName}>{dose.medicine_name}</Text>
            <Text style={styles.detail}>Dosage: {dose.dosage}</Text>
            <Text style={styles.detail}>Date: {dose.due_date}</Text>
            <Text style={styles.detail}>Time: {dose.due_time}</Text>
            <Text style={styles.detail}>Status: {dose.status}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#12343B', marginBottom: 10 },
  message: { fontSize: 16, color: '#4A6670' },
  error: { color: '#B23A48', fontSize: 15, marginBottom: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#CFE0E2' },
  medicineName: { fontSize: 18, fontWeight: 'bold', color: '#12343B' },
  detail: { fontSize: 15, color: '#4A6670', marginTop: 4 },
  button: { backgroundColor: '#1F6F78', borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function MyMedicinesScreen({ route, navigation }) {
  const { user } = route.params;
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getMedicines = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token = await getToken();
      const response = await fetch(`${API_URL}/api/medicines?patient_id=${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Could not load medicines.');
        return;
      }

      setMedicines(data.medicines);
    } catch (err) {
      setError('Could not reach the server.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useFocusEffect(
    useCallback(() => {
      getMedicines();
    }, [getMedicines])
  );

  const openAddMedicine = () => {
    navigation.navigate('AddMedicine', { user });
  };

  const openEditMedicine = (medicine) => {
    navigation.navigate('EditMedicine', { user, medicine });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>My Medicines</Text>

      <TouchableOpacity style={styles.button} onPress={openAddMedicine}>
        <Text style={styles.buttonText}>Add Medicine</Text>
      </TouchableOpacity>

      {loading ? (
        <Text style={styles.message}>Loading...</Text>
      ) : error !== '' ? (
        <View>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.button} onPress={getMedicines}>
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : medicines.length === 0 ? (
        <Text style={styles.message}>No medicines found</Text>
      ) : (
        medicines.map((medicine) => (
          <View key={medicine.medicine_id} style={styles.card}>
            <Text style={styles.name}>{medicine.medicine_name}</Text>
            <Text style={styles.detail}>Dosage: {medicine.dosage}</Text>
            <Text style={styles.detail}>
              Instructions: {medicine.instructions || 'None'}
            </Text>

            <TouchableOpacity
              style={styles.editButton}
              onPress={() => openEditMedicine(medicine)}
            >
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  message: { fontSize: 16, color: '#4A6670' },
  error: { color: '#B23A48', fontSize: 15, marginBottom: 14 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#CFE0E2' },
  name: { fontSize: 18, fontWeight: 'bold', color: '#12343B' },
  detail: { fontSize: 15, color: '#4A6670', marginTop: 4 },
  button: { backgroundColor: '#1F6F78', borderRadius: 10, paddingVertical: 10, alignItems: 'center', marginBottom: 16 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  editButton: { borderWidth: 1, borderColor: '#1F6F78', borderRadius: 10, paddingVertical: 8, alignItems: 'center', marginTop: 12 },
  editButtonText: { color: '#1F6F78', fontSize: 16, fontWeight: '600' },
});

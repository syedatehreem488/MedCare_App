import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function AddMedicineScreen({ route, navigation }) {
  const { user } = route.params;
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [instructions, setInstructions] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [doseTime, setDoseTime] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const addMedicine = async () => {
    setMessage('');
    setError('');

    if (!medicineName.trim() || !dosage.trim() || !startDate.trim() || !doseTime.trim()) {
      setError('Please enter the medicine name, dosage, start date, and dose time.');
      return;
    }

    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(doseTime.trim())) {
      setError('Please enter the dose time in 24-hour HH:MM format.');
      return;
    }

    try {
      const token = await getToken();
      const response = await fetch(`${API_URL}/api/medicines`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          patient_id: user.id,
          medicine_name: medicineName.trim(),
          dosage: dosage.trim(),
          instructions: instructions.trim() || null,
          start_date: startDate.trim(),
          end_date: endDate.trim() || null,
          dose_time: doseTime.trim(),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Could not add the medicine.');
        return;
      }

      setMessage(data.message || 'Medicine added successfully.');
      setMedicineName('');
      setDosage('');
      setInstructions('');
      setStartDate('');
      setEndDate('');
      setDoseTime('');
    } catch (err) {
      setError('Could not reach the server.');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Add Medicine</Text>

      <Text style={styles.label}>Medicine name *</Text>
      <TextInput
        style={styles.input}
        value={medicineName}
        onChangeText={setMedicineName}
        placeholder="Enter medicine name"
      />

      <Text style={styles.label}>Dosage *</Text>
      <TextInput
        style={styles.input}
        value={dosage}
        onChangeText={setDosage}
        placeholder="For example, 1 tablet"
      />

      <Text style={styles.label}>Dose time *</Text>
      <TextInput
        style={styles.input}
        value={doseTime}
        onChangeText={setDoseTime}
        placeholder="24-hour format, for example 08:30"
      />

      <Text style={styles.label}>Instructions</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        value={instructions}
        onChangeText={setInstructions}
        placeholder="Optional instructions"
        multiline
      />

      <Text style={styles.label}>Start date *</Text>
      <TextInput
        style={styles.input}
        value={startDate}
        onChangeText={setStartDate}
        placeholder="YYYY-MM-DD"
      />

      <Text style={styles.label}>End date</Text>
      <TextInput
        style={styles.input}
        value={endDate}
        onChangeText={setEndDate}
        placeholder="Optional: YYYY-MM-DD"
      />

      {error !== '' && <Text style={styles.error}>{error}</Text>}
      {message !== '' && <Text style={styles.success}>{message}</Text>}

      {message === '' ? (
        <TouchableOpacity style={styles.button} onPress={addMedicine}>
          <Text style={styles.buttonText}>Add Medicine</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.button} onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>Back to My Medicines</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  label: { fontSize: 15, fontWeight: '600', color: '#12343B', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#CFE0E2', borderRadius: 10, padding: 12, marginBottom: 16, fontSize: 16, color: '#12343B' },
  multilineInput: { minHeight: 80, textAlignVertical: 'top' },
  error: { color: '#B23A48', fontSize: 15, marginBottom: 12 },
  success: { color: '#1F6F78', fontSize: 15, marginBottom: 12 },
  button: { backgroundColor: '#1F6F78', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
});

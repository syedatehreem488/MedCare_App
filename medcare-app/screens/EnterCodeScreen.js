import { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { API_URL } from '../config';
import { getToken } from '../tokenStorage';

export default function EnterCodeScreen() {
  const [code, setCode] = useState('');
  const [relation, setRelation] = useState('');
  const [message, setMessage] = useState('');    //Displays success or error message

  const linkPatient = async () => {   //this function runs when the caregiver presses the Link button
    setMessage('');
    try {
      // Get the saved login token to know which caregiver is asking
      const token = await getToken();
      // Send the code to the backend
      const response = await fetch(`${API_URL}/api/care/use-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: code.trim(), relation: relation.trim() }),
      });

      const data = await response.json();   //Converts the backend JSON response into a JavaScript object

      // Show an error if the request was not successful
      if (!response.ok) {
        setMessage(data.error || 'Something went wrong.');
        return;
      }

      // Clear the fields after successful linking
      setMessage('Linked successfully!');
      setCode('');
      setRelation('');
    } 
    catch (err) {
      setMessage('Could not reach the server.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter Invite Code</Text>

      <Text style={styles.label}>6-digit code</Text>
      <TextInput
        style={styles.input}
        value={code}
        onChangeText={setCode}
        placeholder="123456"
        keyboardType="number-pad"
        maxLength={6}
      />

      <Text style={styles.label}>Your relation to the patient (e.g. Mother)</Text>
      <TextInput
        style={styles.input}
        value={relation}
        onChangeText={setRelation}
        placeholder="Relation"
      />

      {message !== '' && <Text style={styles.message}>{message}</Text>}

      <TouchableOpacity style={styles.button} onPress={linkPatient}>
        <Text style={styles.buttonText}>Link</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F9F9', padding: 24 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', marginBottom: 20 },
  label: { fontSize: 15, color: '#4A6670', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#CFE0E2',
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16,
  },
  message: { color: '#1F6F78', fontSize: 15, marginTop: 14 },
  button: {
    backgroundColor: '#1F6F78', paddingVertical: 16, borderRadius: 12,
    alignItems: 'center', marginTop: 24,
  },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});

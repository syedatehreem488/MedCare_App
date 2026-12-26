// screens/HomeScreen.js - shown after a successful login.
// It receives the user's info (patient or caregiver) from the Login screen (route.params).
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';

export default function HomeScreen({ route, navigation }) {
  const { user } = route.params;
  const isCaregiver = user.role === 'caregiver';

  return (
    <View style={styles.container}>
      <Text style={styles.role}>{isCaregiver ? 'CAREGIVER' : 'PATIENT'}</Text>
      <Text style={styles.title}>Welcome, {user.full_name}</Text>
      <Text style={styles.sub}>{user.email}</Text>
      <Text style={styles.sub}>
        {isCaregiver
          ? 'The patients you look after will show here soon.'
          : 'Your medicines will show here soon.'}
      </Text>

      <TouchableOpacity style={styles.button} onPress={() => navigation.popToTop()}>
        <Text style={styles.buttonText}>Log out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: '#F4F9F9', alignItems: 'center',
    justifyContent: 'center', padding: 24,
  },
  role: { fontSize: 13, fontWeight: 'bold', color: '#1F6F78', letterSpacing: 2, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#12343B', textAlign: 'center' },
  sub: { fontSize: 16, color: '#4A6670', marginTop: 8, textAlign: 'center' },
  button: {
    backgroundColor: '#1F6F78', paddingVertical: 14, paddingHorizontal: 40,
    borderRadius: 12, marginTop: 30,
  },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
});

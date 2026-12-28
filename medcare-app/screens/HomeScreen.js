import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { removeToken } from '../tokenStorage';

export default function HomeScreen({ route, navigation }) {
  const { user } = route.params;
  const isCaregiver = user.role === 'caregiver';
    const logOut = async () => {
    await removeToken();
    navigation.popToTop();
  };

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

      {!isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('MyMedicines', { user })}
        >
          <Text style={styles.buttonText}>My Medicines</Text>
        </TouchableOpacity>
      )}

      {!isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Today', { user })}
        >
          <Text style={styles.buttonText}>Today</Text>
        </TouchableOpacity>
      )}

      {!isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('MedicineHistory', { user })}
        >
          <Text style={styles.buttonText}>Medicine History</Text>
        </TouchableOpacity>
      )}

      {!isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('WeeklyAdherence', { user })}
        >
          <Text style={styles.buttonText}>Weekly Adherence</Text>
        </TouchableOpacity>
      )}

      {!isCaregiver && (
        <TouchableOpacity 
          style={styles.button} 
          onPress={() => navigation.navigate('Reminders', { user })}
        >
          <Text style={styles.buttonText}>My Reminders</Text>
        </TouchableOpacity>
      )}

      {!isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('MyCaregivers')}
        >
          <Text style={styles.buttonText}>My Care Team</Text>
        </TouchableOpacity>
      )}

      {isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('EnterCode')}
        >
          <Text style={styles.buttonText}>Enter Invite Code</Text>
        </TouchableOpacity>
      )}

      {isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('MyPatients')}
        >
          <Text style={styles.buttonText}>My Patients</Text>
        </TouchableOpacity>
      )}
      {isCaregiver && (
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Alerts')}
        >
          <Text style={styles.buttonText}>Alerts</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.button} onPress={logOut}>
        <Text style={styles.buttonText}>Log out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F9F9', alignItems: 'center', justifyContent: 'center', padding: 24 },
  role: { fontSize: 13, fontWeight: 'bold', color: '#1F6F78', letterSpacing: 2, marginBottom: 8 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#8aa2a7', textAlign: 'center' },
  sub: { fontSize: 16, color: '#4A6670', marginTop: 8, textAlign: 'center' },
  button: { backgroundColor: '#1F6F78', paddingVertical: 14, paddingHorizontal: 40, borderRadius: 12, marginTop: 30 },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
});

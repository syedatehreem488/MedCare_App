import AsyncStorage from '@react-native-async-storage/async-storage';

// token saved in phone
export async function saveToken(token) {
  await AsyncStorage.setItem('token', token);
}

// take token from phone
export async function getToken() {
  return await AsyncStorage.getItem('token');
}

// remove token after logged out
export async function removeToken() {
  await AsyncStorage.removeItem('token');
}
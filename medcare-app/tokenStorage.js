import AsyncStorage from '@react-native-async-storage/async-storage';   //lib to allow our app to store login token on the user's phone

// token saved in phone
export async function saveToken(token) {
  await AsyncStorage.setItem('token', token);  //saves token in AsyncStorage
}

// take token from phone
export async function getToken() {   //function to get the token
  return await AsyncStorage.getItem('token');   //searches for the value saved under the name token
}

// remove token after logged out
export async function removeToken() {  
  await AsyncStorage.removeItem('token');   //Deletes the token stored under the key token
}
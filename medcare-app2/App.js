import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import { View, Text } from 'react-native';

import WelcomeScreen from './screens/WelcomeScreen';
import CreateAccountScreen from './screens/CreateAccountScreen';

const Stack = createNativeStackNavigator();

// Temorary Screens for the screens that are not yet implemented
function Placeholder ({ route }) {
  return(
    <View style={{flex: 1, alignItems: 'center', justifyContent: 'center'}}>
      <Text style={{fontSize: 20, fontWeight: 'bold'}}>{route.name} screen (coming next)</Text>
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Welcome">
        <Stack.Screen
        name = "Welcome"
        component = {WelcomeScreen}
        options = {{headerShown: false}} />
        <Stack.Screen 
        name = "CreateAccount" 
        component = {CreateAccountScreen}
        options = {{ title: 'Create Account'}} />
        <Stack.Screen 
        name = "Login" 
        component = {Placeholder}
        options = {{ title: 'Log In'}} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
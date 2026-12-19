import { NavigationContainer } //manage navigation
from '@react-navigation/native';
import { createNativeStackNavigator } // import func for stack navigator to create a stack-based navigation system
from '@react-navigation/native-stack';

import WelcomeScreen from './screens/WelcomeScreen';
import CreateAccountScreen from './screens/CreateAccountScreen';
import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import EnterCodeScreen from './screens/EnterCodeScreen';
import MyCaregiversScreen from './screens/MyCaregiversScreen.js';
import MyPatientsScreen from './screens/MyPatientsScreen';
import AlertsScreen from './screens/AlertsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Welcome">
        <Stack.Screen  //add screen
          name="Welcome"
          component={WelcomeScreen}    //screen to show
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CreateAccount"
          component={CreateAccountScreen}
          options={{ title: 'Create Account' }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ title: 'Log In' }}
        />
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'Home', headerBackVisible: false }}
        />
        <Stack.Screen 
          name="EnterCode" 
          component={EnterCodeScreen} 
          options={{ title: 'Enter Code' }} 
        />
        <Stack.Screen 
        name="MyCaregivers" 
        component={MyCaregiversScreen} 
        options={{ title: 'My Care Team' }} 
        />
        <Stack.Screen 
        name="MyPatients" 
        component={MyPatientsScreen} 
        options={{ title: 'My Patients' }} 
        />
        <Stack.Screen
        name="Alerts"
        component={AlertsScreen}
        options={{ title: 'Alerts' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
// App.js — decides which screen to show (navigation).
// Welcome is the first screen. Get Started opens CreateAccount, the other button opens Login.

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AlertsScreen from './screens/AlertsScreen';
import RemindersScreen from './screens/RemindersScreen';

import WelcomeScreen from './screens/WelcomeScreen';
import CreateAccountScreen from './screens/CreateAccountScreen';
import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import MyMedicinesScreen from './screens/MyMedicinesScreen';
import AddMedicineScreen from './screens/AddMedicineScreen';
import EditMedicineScreen from './screens/EditMedicineScreen';
import MyCaregiversScreen from './screens/MyCaregiversScreen';
import EnterCodeScreen from './screens/EnterCodeScreen';
import MyPatientsScreen from './screens/MyPatientsScreen';
import TodayScreen from './screens/TodayScreen';
import MedicineHistoryScreen from './screens/MedicineHistoryScreen';
import WeeklyAdherenceScreen from './screens/WeeklyAdherenceScreen';


const Stack = createNativeStackNavigator();
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Welcome">
        <Stack.Screen
          name="Welcome"
          component={WelcomeScreen}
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
          name="MyMedicines"
          component={MyMedicinesScreen}
          options={{ title: 'My Medicines' }}
        />
        <Stack.Screen
          name="AddMedicine"
          component={AddMedicineScreen}
          options={{ title: 'Add Medicine' }}
        />
        <Stack.Screen
          name="EditMedicine"
          component={EditMedicineScreen}
          options={{ title: 'Edit Medicine' }}
        />
        <Stack.Screen
          name="MyCaregivers"
          component={MyCaregiversScreen}
          options={{ title: 'My Care Team' }}
        />
        <Stack.Screen
          name="EnterCode"
          component={EnterCodeScreen}
          options={{ title: 'Enter Code' }}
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
        <Stack.Screen
          name="Today"
          component={TodayScreen}
          options={{ title: 'Today' }}
        />
        <Stack.Screen
          name="MedicineHistory"
          component={MedicineHistoryScreen}
          options={{ title: 'Medicine History' }}
        />
        <Stack.Screen
          name="WeeklyAdherence"
          component={WeeklyAdherenceScreen}
          options={{ title: 'Weekly Adherence' }}
        />
        <Stack.Screen
          name="Reminders"
          component={RemindersScreen}
          options={{ title: 'My Reminders' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
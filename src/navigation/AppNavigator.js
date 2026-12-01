
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import JobSeekerDashboard from '../screens/JobSeekerDashboard';
import RecruiterDashboard from '../screens/RecruiterDashboard';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen
          name="JobSeekerDashboard"
          component={JobSeekerDashboard}
        />
        <Stack.Screen
          name="RecruiterDashboard"
          component={RecruiterDashboard}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

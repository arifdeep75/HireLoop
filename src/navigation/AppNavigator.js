
import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import VerifyEmailScreen from '../screens/VerifyEmailScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import JobSeekerDashboard from '../screens/JobSeekerDashboard';
import RecruiterDashboard from '../screens/RecruiterDashboard';
import AdminDashboard from '../screens/AdminDashboard';
import SeekerProfileScreen from '../screens/SeekerProfileScreen';
import RecruiterProfileScreen from '../screens/RecruiterProfileScreen';
import RecruiterJobsScreen from '../screens/RecruiterJobsScreen';
import JobFormScreen from '../screens/JobFormScreen';
import RecruiterApplicationsScreen from '../screens/RecruiterApplicationsScreen';
import ApplicantDetailScreen from '../screens/ApplicantDetailScreen';
import JobsScreen from '../screens/JobsScreen';
import JobDetailScreen from '../screens/JobDetailScreen';
import SavedJobsScreen from '../screens/SavedJobsScreen';
import ApplicationsScreen from '../screens/ApplicationsScreen';
import ApplicationDetailScreen from '../screens/ApplicationDetailScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import PlansScreen from '../screens/PlansScreen';

const Stack = createNativeStackNavigator();

function LoadingScreen() {
  return (
    <View style={styles.loadingContainer}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>H</Text>
      </View>
      <Text style={styles.loadingTitle}>HireLoop</Text>
      <ActivityIndicator
        size="small"
        color={colors.primary}
        style={styles.loader}
      />
    </View>
  );
}

export default function AppNavigator() {
  const { user, isPending } = useAuth();

  if (isPending) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          user.role === 'recruiter' ? (
            <>
              <Stack.Screen
                name="RecruiterDashboard"
                component={RecruiterDashboard}
              />
              <Stack.Screen
                name="Profile"
                component={RecruiterProfileScreen}
              />
              <Stack.Screen
                name="RecruiterJobs"
                component={RecruiterJobsScreen}
              />
              <Stack.Screen name="JobForm" component={JobFormScreen} />
              <Stack.Screen
                name="RecruiterApplications"
                component={RecruiterApplicationsScreen}
              />
              <Stack.Screen
                name="ApplicantDetail"
                component={ApplicantDetailScreen}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
              />
              <Stack.Screen name="Plans" component={PlansScreen} />
              <Stack.Screen
                name="VerifyEmail"
                component={VerifyEmailScreen}
              />
            </>
          ) : user.role === 'admin' ? (
            <Stack.Screen
              name="AdminDashboard"
              component={AdminDashboard}
            />
          ) : (
            <>
              <Stack.Screen
                name="JobSeekerDashboard"
                component={JobSeekerDashboard}
              />
              <Stack.Screen
                name="Profile"
                component={SeekerProfileScreen}
              />
              <Stack.Screen name="Jobs" component={JobsScreen} />
              <Stack.Screen
                name="JobDetail"
                component={JobDetailScreen}
              />
              <Stack.Screen
                name="SavedJobs"
                component={SavedJobsScreen}
              />
              <Stack.Screen
                name="Applications"
                component={ApplicationsScreen}
              />
              <Stack.Screen
                name="ApplicationDetail"
                component={ApplicationDetailScreen}
              />
              <Stack.Screen
                name="Notifications"
                component={NotificationsScreen}
              />
              <Stack.Screen name="Plans" component={PlansScreen} />
              <Stack.Screen
                name="VerifyEmail"
                component={VerifyEmailScreen}
              />
            </>
          )
        ) : (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Jobs" component={JobsScreen} />
            <Stack.Screen name="JobDetail" component={JobDetailScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen
              name="VerifyEmail"
              component={VerifyEmailScreen}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
            />
            <Stack.Screen
              name="ResetPassword"
              component={ResetPasswordScreen}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 58,
    height: 58,
    backgroundColor: colors.primary,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    color: colors.white,
    fontSize: 32,
    fontWeight: 'bold',
  },
  loadingTitle: {
    color: colors.primary,
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 12,
  },
  loader: {
    marginTop: 22,
  },
});


import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import PasswordInput from '../components/PasswordInput';
import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen({ navigation }) {
  const { signIn, sendVerificationOtp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (submitting) {
      return;
    }

    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Information', 'Please fill in all fields.');
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setSubmitting(true);

    try {
      const { error } = await signIn(
        email.trim().toLowerCase(),
        password
      );

      if (error) {
        const needsVerification =
          error.status === 403 ||
          error.code === 'EMAIL_NOT_VERIFIED' ||
          /verif/i.test(error.message || '');

        if (needsVerification) {
          const normalizedEmail = email.trim().toLowerCase();
          const sent = await sendVerificationOtp(
            normalizedEmail,
            'email-verification'
          );

          navigation.navigate('VerifyEmail', {
            email: normalizedEmail,
            autoSent: !sent?.error,
          });
          return;
        }

        Alert.alert(
          'Login Failed',
          error.message || 'Invalid email or password.'
        );
      }
    } catch {
      Alert.alert(
        'Connection Error',
        'Could not reach the server. Please check your network and API URL.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.background}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Branding */}
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoIcon}>H</Text>
          </View>

          <Text style={styles.logo}>HireLoop</Text>

          <Text style={styles.tagline}>
            Connecting Talent With Opportunity
          </Text>
        </View>

        {/* Welcome */}
        <View style={styles.welcome}>
          <Text style={styles.title}>Welcome Back!</Text>

          <Text style={styles.subtitle}>
            Sign in to continue your journey.
          </Text>
        </View>

        {/* Email */}
        <Text style={styles.label}>Email Address</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter your email"
          placeholderTextColor="#999999"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />

        {/* Password */}
        <Text style={styles.label}>Password</Text>

        <PasswordInput
          style={styles.input}
          placeholder="Enter your password"
          placeholderTextColor="#999999"
          value={password}
          onChangeText={setPassword}
        />

        {/* Forgot Password */}
        <TouchableOpacity
          style={styles.forgotButton}
          onPress={() =>
            navigation.navigate('ForgotPassword', {
              email: email.trim().toLowerCase(),
            })
          }
        >
          <Text style={styles.forgotText}>
            Forgot Password?
          </Text>
        </TouchableOpacity>

        {/* Login */}
        <TouchableOpacity
          style={[
            styles.loginButton,
            submitting && styles.buttonDisabled,
          ]}
          activeOpacity={0.8}
          onPress={handleLogin}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.loginButtonText}>Login</Text>
          )}
        </TouchableOpacity>

        {/* Signup */}
        <View style={styles.signupContainer}>
          <Text style={styles.signupText}>
            {"Don't have an account?"}
          </Text>

          <TouchableOpacity
            onPress={() => navigation.navigate('Signup')}
          >
            <Text style={styles.signupLink}> Sign Up</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Find your next opportunity with HireLoop.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 26,
    paddingVertical: 40,
  },

  header: {
    alignItems: 'center',
    marginBottom: 55,
  },

  logoContainer: {
    width: 58,
    height: 58,
    backgroundColor: colors.primary,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  logoIcon: {
    color: colors.white,
    fontSize: 32,
    fontWeight: 'bold',
  },

  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    color: colors.primary,
  },

  tagline: {
    fontSize: 12,
    color: colors.secondaryText,
    marginTop: 7,
  },

  welcome: {
    marginBottom: 25,
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: colors.primary,
  },

  subtitle: {
    fontSize: 14,
    color: colors.secondaryText,
    marginTop: 8,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 9,
    marginTop: 18,
  },

  input: {
    height: 55,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.primary,
  },

  forgotButton: {
    alignSelf: 'flex-end',
    marginTop: 15,
  },

  forgotText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },

  loginButton: {
    height: 56,
    backgroundColor: colors.primary,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },

  buttonDisabled: {
    opacity: 0.7,
  },

  loginButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },

  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
  },

  signupText: {
    color: colors.secondaryText,
    fontSize: 13,
  },

  signupLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: 'bold',
  },

  footer: {
    marginTop: 55,
    alignItems: 'center',
  },

  footerText: {
    color: colors.secondaryText,
    fontSize: 11,
    textAlign: 'center',
  },
});

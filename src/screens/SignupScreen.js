
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';

import PasswordInput from '../components/PasswordInput';
import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import {
  PERSON_NAME_MAX_LENGTH,
  getPersonNameError,
  normalizePersonName,
} from '../utils/personName';

export default function SignupScreen({ navigation, route }) {
  const { signUp, refetch } = useAuth();
  const initialRole =
    route?.params?.role === 'recruiter' ? 'recruiter' : 'seeker';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState(initialRole);
  const [submitting, setSubmitting] = useState(false);

  const handleSignup = async () => {
    if (submitting) {
      return;
    }

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      Alert.alert('Missing Information', 'Please fill in all fields.');
      return;
    }

    const nameError = getPersonNameError(name);

    if (nameError) {
      Alert.alert('Invalid Name', nameError);
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Weak Password', 'Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await signUp({
        name: normalizePersonName(name),
        email: email.trim().toLowerCase(),
        password,
        role: accountType,
      });

      if (error) {
        Alert.alert(
          'Signup Failed',
          error.message || 'Could not create your account. Please try again.'
        );
      } else if (data?.token) {
        await refetch();
      } else {
        navigation.navigate('VerifyEmail', {
          email: email.trim().toLowerCase(),
          autoSent: true,
        });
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
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backText}>‹  Back</Text>
      </TouchableOpacity>

      <View style={styles.logo}>
        <Text style={styles.logoText}>H</Text>
      </View>

      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>
        Join HireLoop and take the next step in your career.
      </Text>

      <Text style={styles.label}>I want to join as</Text>

      <View style={styles.roleContainer}>
        <TouchableOpacity
          style={[
            styles.roleCard,
            accountType === 'seeker' && styles.selectedRole,
          ]}
          onPress={() => setAccountType('seeker')}
        >
          <Text style={styles.roleIcon}>👨‍💻</Text>
          <Text style={styles.roleTitle}>Job Seeker</Text>
          <Text style={styles.roleSubtitle}>Find opportunities</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.roleCard,
            accountType === 'recruiter' && styles.selectedRole,
          ]}
          onPress={() => setAccountType('recruiter')}
        >
          <Text style={styles.roleIcon}>🏢</Text>
          <Text style={styles.roleTitle}>Recruiter</Text>
          <Text style={styles.roleSubtitle}>Hire talent</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Full Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your full name"
        placeholderTextColor="#999"
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={PERSON_NAME_MAX_LENGTH}
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>Email Address</Text>
      <TextInput
        style={styles.input}
        placeholder="example@email.com"
        placeholderTextColor="#999"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <Text style={styles.label}>Password</Text>
      <PasswordInput
        style={styles.input}
        placeholder="Minimum 8 characters"
        placeholderTextColor="#999"
        value={password}
        onChangeText={setPassword}
      />

      <Text style={styles.label}>Confirm Password</Text>
      <PasswordInput
        style={styles.input}
        placeholder="Re-enter your password"
        placeholderTextColor="#999"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
      />

      <TouchableOpacity
        style={[styles.signupButton, submitting && styles.buttonDisabled]}
        onPress={handleSignup}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.signupButtonText}>Create Account</Text>
        )}
      </TouchableOpacity>

      <View style={styles.loginRow}>
        <Text style={styles.loginText}>Already have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginLink}>Log In</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.bottomSpace} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 45,
  },
  backButton: {
    marginBottom: 22,
  },
  backText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  logo: {
    width: 54,
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoText: {
    color: colors.white,
    fontSize: 27,
    fontWeight: 'bold',
  },
  title: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 25,
  },
  label: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 16,
  },
  roleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  roleCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 15,
    padding: 15,
  },
  selectedRole: {
    borderColor: colors.primary,
    backgroundColor: '#EAF0EB',
  },
  roleIcon: {
    fontSize: 25,
    marginBottom: 9,
  },
  roleTitle: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  roleSubtitle: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 4,
  },
  input: {
    height: 51,
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 15,
    fontSize: 13,
    color: colors.primary,
  },
  signupButton: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 27,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  signupButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },
  loginText: {
    color: colors.secondaryText,
    fontSize: 12,
  },
  loginLink: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  bottomSpace: {
    height: 35,
  },
});

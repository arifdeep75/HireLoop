import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';

export default function ForgotPasswordScreen({ navigation, route }) {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState(route?.params?.email ?? '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting) {
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    setSubmitting(true);

    try {
      const { error } = await requestPasswordReset(normalizedEmail);

      if (error) {
        Alert.alert(
          'Could Not Send Code',
          error.message || 'Please try again in a moment.'
        );
        return;
      }

      navigation.navigate('ResetPassword', { email: normalizedEmail });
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
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>‹  Back</Text>
        </TouchableOpacity>

        <View style={styles.logo}>
          <Text style={styles.logoText}>H</Text>
        </View>

        <Text style={styles.title}>Forgot Password?</Text>
        <Text style={styles.subtitle}>
          Enter the email linked to your account. We will send you a 6-digit
          code to reset your password.
        </Text>

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="example@email.com"
          placeholderTextColor="#999"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitButtonText}>Send Reset Code</Text>
          )}
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            For your security, we show the same confirmation whether or not an
            account exists for this email.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.loginLink}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.loginLinkText}>Back to Login</Text>
        </TouchableOpacity>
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
    paddingHorizontal: 26,
    paddingTop: 45,
    paddingBottom: 40,
  },
  backButton: {
    marginBottom: 24,
  },
  backText: {
    color: colors.primary,
    fontSize: 15,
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
    marginTop: 8,
  },
  label: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 28,
  },
  input: {
    height: 52,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.primary,
  },
  submitButton: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  infoBox: {
    backgroundColor: '#EAF0EB',
    borderRadius: 12,
    padding: 14,
    marginTop: 20,
  },
  infoText: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 18,
  },
  loginLink: {
    alignSelf: 'center',
    marginTop: 24,
  },
  loginLinkText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});

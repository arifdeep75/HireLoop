import React, { useEffect, useState } from 'react';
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

import PasswordInput from '../components/PasswordInput';
import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';

export default function ResetPasswordScreen({ navigation, route }) {
  const email = route?.params?.email ?? '';
  const { resetPassword, requestPasswordReset } = useAuth();
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }

    const timer = setInterval(() => {
      setCooldown((previous) => (previous <= 1 ? 0 : previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  const handleReset = async () => {
    if (submitting) {
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      Alert.alert('Invalid Code', 'Enter the 6-digit code from your email.');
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
      const { error } = await resetPassword({
        email,
        otp: otp.trim(),
        password,
      });

      if (error) {
        Alert.alert(
          'Could Not Reset Password',
          error.message || 'That code is invalid or has expired.'
        );
        return;
      }

      Alert.alert(
        'Password Updated',
        'Your password has been changed. Log in with your new password.',
        [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
      );
    } catch {
      Alert.alert(
        'Connection Error',
        'Could not reach the server. Please check your network and API URL.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || sending) {
      return;
    }

    setSending(true);

    try {
      const { error } = await requestPasswordReset(email);

      if (error) {
        Alert.alert(
          'Could Not Send Code',
          error.message || 'Please try again in a moment.'
        );
        return;
      }

      setCooldown(30);
      Alert.alert('Code Sent', `A new code was sent to ${email}.`);
    } catch {
      Alert.alert(
        'Connection Error',
        'Could not reach the server. Please check your network and API URL.'
      );
    } finally {
      setSending(false);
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

        <Text style={styles.title}>Choose a New Password</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code sent to {email}, then choose your new
          password.
        </Text>

        <Text style={styles.label}>Reset Code</Text>
        <TextInput
          style={styles.otpInput}
          placeholder="000000"
          placeholderTextColor="#B4B4AA"
          keyboardType="number-pad"
          maxLength={6}
          value={otp}
          onChangeText={(value) => setOtp(value.replace(/\D/g, ''))}
        />

        <Text style={styles.label}>New Password</Text>
        <PasswordInput
          style={styles.input}
          placeholder="Minimum 8 characters"
          placeholderTextColor="#999"
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.label}>Confirm New Password</Text>
        <PasswordInput
          style={styles.input}
          placeholder="Re-enter your new password"
          placeholderTextColor="#999"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.buttonDisabled]}
          onPress={handleReset}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitButtonText}>Reset Password</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.resendButton}
          onPress={handleResend}
          disabled={cooldown > 0 || sending}
        >
          <Text
            style={[
              styles.resendText,
              (cooldown > 0 || sending) && styles.resendTextDisabled,
            ]}
          >
            {sending
              ? 'Sending…'
              : cooldown > 0
                ? `Resend code in ${cooldown}s`
                : 'Resend code'}
          </Text>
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
    marginTop: 20,
  },
  otpInput: {
    height: 58,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    paddingHorizontal: 16,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 10,
    color: colors.primary,
    textAlign: 'center',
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
    marginTop: 26,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  resendButton: {
    alignSelf: 'center',
    marginTop: 18,
  },
  resendText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  resendTextDisabled: {
    color: colors.secondaryText,
  },
});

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

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailScreen({ navigation, route }) {
  const email = route?.params?.email ?? '';
  const autoSent = Boolean(route?.params?.autoSent);
  const fromApp = Boolean(route?.params?.fromApp);
  const { sendVerificationOtp, verifyEmailOtp, refetch } = useAuth();
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(autoSent);
  const [submitting, setSubmitting] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(autoSent ? 30 : 0);

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined;
    }

    const timer = setInterval(() => {
      setCooldown((previous) => (previous <= 1 ? 0 : previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async () => {
    if (submitting) {
      return;
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      Alert.alert('Invalid Code', 'Enter the 6-digit code from your email.');
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await verifyEmailOtp(email, otp.trim());

      if (error) {
        Alert.alert(
          'Verification Failed',
          error.message || 'That code is invalid or has expired.'
        );
        return;
      }

      await refetch();

      if (fromApp) {
        navigation.goBack();
      } else if (!data?.token) {
        Alert.alert(
          'Email Verified',
          'Your email is verified. You can now log in.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Login'),
            },
          ]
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

  const handleResend = async () => {
    if (cooldown > 0 || sending) {
      return;
    }

    setSending(true);

    try {
      const { error } = await sendVerificationOtp(
        email,
        'email-verification'
      );

      if (error) {
        Alert.alert(
          'Could Not Send Code',
          error.message || 'Please try again in a moment.'
        );
        return;
      }

      setSent(true);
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
          onPress={() =>
            fromApp ? navigation.goBack() : navigation.navigate('Login')
          }
        >
          <Text style={styles.backText}>
            {fromApp ? '‹  Back' : '‹  Back to Login'}
          </Text>
        </TouchableOpacity>

        <View style={styles.logo}>
          <Text style={styles.logoText}>H</Text>
        </View>

        <Text style={styles.title}>Verify Your Email</Text>
        <Text style={styles.subtitle}>
          {sent
            ? `We sent a 6-digit code to ${email}. Enter it below to verify your email.`
            : `We will email a 6-digit code to ${email}. Tap "Send code" to continue.`}
        </Text>

        <Text style={styles.label}>Verification Code</Text>
        <TextInput
          style={styles.otpInput}
          placeholder="000000"
          placeholderTextColor="#B4B4AA"
          keyboardType="number-pad"
          maxLength={6}
          value={otp}
          onChangeText={(value) => setOtp(value.replace(/\D/g, ''))}
        />

        <TouchableOpacity
          style={[styles.verifyButton, submitting && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.verifyButtonText}>Verify Email</Text>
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
                : sent
                  ? 'Resend code'
                  : 'Send code'}
          </Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Check your spam folder if the email does not arrive.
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
  verifyButton: {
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
  verifyButtonText: {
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
  footer: {
    marginTop: 'auto',
    paddingTop: 40,
    alignItems: 'center',
  },
  footerText: {
    color: colors.secondaryText,
    fontSize: 11,
    textAlign: 'center',
  },
});

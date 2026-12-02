import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function EmailVerifyBanner({ onPress }) {
  return (
    <TouchableOpacity
      style={styles.banner}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={styles.icon}>✉️</Text>
      <View style={styles.textWrap}>
        <Text style={styles.title}>Verify your email</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code to secure your account.
        </Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8C8',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E4D3A4',
    padding: 13,
    marginBottom: 14,
  },
  icon: {
    fontSize: 18,
  },
  textWrap: {
    flex: 1,
    marginLeft: 10,
  },
  title: {
    color: '#6E5410',
    fontSize: 12,
    fontWeight: '800',
  },
  subtitle: {
    color: '#8A6A16',
    fontSize: 10,
    marginTop: 3,
  },
  arrow: {
    color: '#8A6A16',
    fontSize: 22,
    marginLeft: 8,
  },
});

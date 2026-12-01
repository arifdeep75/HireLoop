
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const { user, signOut } = useAuth();

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          const { error } = await signOut();
          if (error) {
            Alert.alert('Logout Failed', error.message || 'Please try again.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.content}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.name || 'A').charAt(0).toUpperCase()}
          </Text>
        </View>

        <Text style={styles.title}>Admin Dashboard</Text>
        <Text style={styles.subtitle}>
          Welcome{user?.name ? `, ${user.name}` : ''}.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Admin tools coming soon</Text>
          <Text style={styles.cardText}>
            Company approvals, user management and reports will be added in a
            later milestone.
          </Text>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 26,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  avatarText: {
    color: colors.white,
    fontSize: 28,
    fontWeight: 'bold',
  },
  title: {
    color: colors.primary,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.secondaryText,
    fontSize: 13,
    marginTop: 8,
  },
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginTop: 28,
  },
  cardTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  cardText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 20,
    marginTop: 8,
  },
  logoutButton: {
    width: '100%',
    height: 54,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  logoutText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
});

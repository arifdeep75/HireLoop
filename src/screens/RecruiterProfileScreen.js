
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import PrimaryButton from '../components/profile/PrimaryButton';

export default function RecruiterProfileScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/profile');
      setProfile(data.profile);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load your profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial fetch on mount. State updates happen after the await inside load().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          const { error } = await signOut();

          if (error) {
            Alert.alert(
              'Logout Failed',
              error.message || 'Please try again.'
            );
          }
        },
      },
    ]);
  };

  const initials = (user?.name || 'R').trim().charAt(0).toUpperCase();

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.background}
      />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading profile…</Text>
        </View>
      ) : loadError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{loadError}</Text>
          <PrimaryButton
            label="Try Again"
            onPress={load}
            style={styles.retryButton}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.identityCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.identityInfo}>
              <Text style={styles.name}>{user?.name || 'Recruiter'}</Text>
              <Text style={styles.email}>{user?.email}</Text>
              <View style={styles.roleChip}>
                <Text style={styles.roleText}>Recruiter</Text>
              </View>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Company</Text>

          <View style={styles.card}>
            <View style={styles.companyIcon}>
              <Text style={styles.companyIconText}>🏢</Text>
            </View>
            <Text style={styles.cardTitle}>Company profile</Text>
            <Text style={styles.cardText}>
              Company details and admin approval will be added in the next
              milestone. After approval, you will be able to publish jobs.
            </Text>
          </View>

          {profile?.id ? (
            <Text style={styles.profileId}>
              Recruiter profile #{profile.id}
            </Text>
          ) : null}

          <PrimaryButton
            label="Log Out"
            variant="outline"
            onPress={handleLogout}
            style={styles.logoutButton}
          />

          <View style={styles.bottomSpace} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: colors.primary,
    fontSize: 26,
    lineHeight: 28,
    marginTop: -2,
  },
  headerTitle: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  headerSpacer: {
    width: 38,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  loadingText: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 12,
  },
  errorText: {
    color: colors.secondaryText,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 18,
    minWidth: 150,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 18,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '800',
  },
  identityInfo: {
    flex: 1,
    marginLeft: 14,
  },
  name: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
  },
  email: {
    color: '#D4DED8',
    fontSize: 12,
    marginTop: 4,
  },
  roleChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginTop: 9,
  },
  roleText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 26,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  companyIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  companyIconText: {
    fontSize: 22,
  },
  cardTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  cardText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },
  profileId: {
    color: colors.secondaryText,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 14,
  },
  logoutButton: {
    marginTop: 26,
  },
  bottomSpace: {
    height: 24,
  },
});

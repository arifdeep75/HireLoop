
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
import FormField from '../components/profile/FormField';
import PrimaryButton from '../components/profile/PrimaryButton';

const STATUS_META = {
  pending: {
    label: 'Pending approval',
    background: '#F3E8C8',
    color: '#8A6A16',
  },
  approved: {
    label: 'Approved',
    background: '#DDEBE2',
    color: '#2F6B4F',
  },
  rejected: {
    label: 'Rejected',
    background: '#F3DAD7',
    color: '#A33A32',
  },
};

const STATUS_HINT = {
  pending:
    'Your company is waiting for admin approval. You can publish jobs after approval.',
  approved: 'Your company is approved. You can publish jobs.',
  rejected:
    'Your company was rejected. Update the name and resubmit for approval.',
};

export default function RecruiterProfileScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState(null);
  const [company, setCompany] = useState(null);
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);

  const load = useCallback(async () => {
    try {
      const [profileData, companyData] = await Promise.all([
        apiFetch('/api/profile'),
        apiFetch('/api/companies/me'),
      ]);

      setProfile(profileData.profile);
      setCompany(companyData.company);
      setCompanyName(companyData.company?.name ?? '');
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

  const saveCompany = async () => {
    const name = companyName.trim();

    if (!name) {
      Alert.alert('Missing Company Name', 'Please enter your company name.');
      return;
    }

    setSavingCompany(true);

    try {
      const data = await apiFetch('/api/companies/me', {
        method: 'PUT',
        body: { name },
      });

      setCompany(data.company);
      setCompanyName(data.company?.name ?? name);

      Alert.alert(
        'Saved',
        data.company?.approvalStatus === 'approved'
          ? 'Your company details are saved.'
          : 'Your company has been submitted for admin approval.'
      );
    } catch (error) {
      Alert.alert('Could Not Save Company', error.message);
    } finally {
      setSavingCompany(false);
    }
  };

  const initials = (user?.name || 'R').trim().charAt(0).toUpperCase();
  const statusMeta = company ? STATUS_META[company.approvalStatus] : null;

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
            onPress={() => {
              setLoading(true);
              setLoadError('');
              load();
            }}
            style={styles.retryButton}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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

            {company ? (
              <View style={styles.statusRow}>
                <View
                  style={[
                    styles.statusChip,
                    { backgroundColor: statusMeta.background },
                  ]}
                >
                  <Text
                    style={[styles.statusText, { color: statusMeta.color }]}
                  >
                    {statusMeta.label}
                  </Text>
                </View>
              </View>
            ) : null}

            <Text style={styles.cardText}>
              {company
                ? STATUS_HINT[company.approvalStatus]
                : 'Add your company to start posting jobs. An admin must approve it before jobs go live.'}
            </Text>

            <View style={styles.form}>
              <FormField
                label="Company Name *"
                value={companyName}
                onChangeText={setCompanyName}
                placeholder="e.g. TechNova Ltd"
                maxLength={200}
              />
            </View>

            {company ? (
              <Text style={styles.note}>
                Changing your company name sends it back for admin approval.
              </Text>
            ) : null}

            <PrimaryButton
              label={
                company?.approvalStatus === 'rejected'
                  ? 'Resubmit for Approval'
                  : company
                    ? 'Save Company'
                    : 'Create Company'
              }
              onPress={saveCompany}
              loading={savingCompany}
            />
          </View>

          {profile?.id ? (
            <Text style={styles.profileId}>
              Recruiter profile #{profile.id}
            </Text>
          ) : null}

          <TouchableOpacity
            style={styles.plansCard}
            onPress={() => navigation.navigate('Plans')}
            activeOpacity={0.8}
          >
            <View style={styles.plansIcon}>
              <Text style={styles.plansIconText}>★</Text>
            </View>
            <View style={styles.plansInfo}>
              <Text style={styles.plansTitle}>Plans & Billing</Text>
              <Text style={styles.plansSubtitle}>
                View your plan, upgrade, or manage payments.
              </Text>
            </View>
            <Text style={styles.plansChevron}>›</Text>
          </TouchableOpacity>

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
  statusRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  statusChip: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  cardText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 19,
  },
  form: {
    marginTop: 16,
  },
  note: {
    color: colors.secondaryText,
    fontSize: 10,
    lineHeight: 16,
    marginTop: -4,
    marginBottom: 16,
  },
  profileId: {
    color: colors.secondaryText,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 14,
  },
  plansCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 18,
  },
  plansIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plansIconText: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  plansInfo: {
    flex: 1,
    marginLeft: 12,
  },
  plansTitle: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  plansSubtitle: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 3,
  },
  plansChevron: {
    color: colors.secondaryText,
    fontSize: 22,
    marginLeft: 8,
  },
  logoutButton: {
    marginTop: 26,
  },
  bottomSpace: {
    height: 24,
  },
});


import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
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

const STATUS_META = {
  pending: {
    label: 'Pending',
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

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [companiesData, statsData] = await Promise.all([
        apiFetch('/api/admin/companies'),
        apiFetch('/api/admin/stats'),
      ]);

      setCompanies(companiesData.companies ?? []);
      setStats(statsData.stats ?? null);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load admin data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // Initial fetch on mount. State updates happen after the await inside load().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const refresh = () => {
    setRefreshing(true);
    load();
  };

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

  const updateStatus = async (company, status) => {
    setBusyId(company.id);

    try {
      await apiFetch(`/api/admin/companies/${company.id}/approval`, {
        method: 'PATCH',
        body: { status },
      });

      await load();
    } catch (error) {
      Alert.alert('Could Not Update Company', error.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = (company) => {
    Alert.alert(
      'Reject Company',
      `Reject "${company.name}"? The recruiter can resubmit it later.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: () => updateStatus(company, 'rejected'),
        },
      ]
    );
  };

  const initials = (user?.name || 'A').trim().charAt(0).toUpperCase();
  const pendingCount = stats?.pendingCompanies ?? 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            Welcome{user?.name ? `, ${user.name}` : ''}
          </Text>
          <Text style={styles.title}>Admin Dashboard</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading admin data…</Text>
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
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} />
          }
        >
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{pendingCount}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats?.companies ?? 0}</Text>
              <Text style={styles.statLabel}>Companies</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats?.users ?? 0}</Text>
              <Text style={styles.statLabel}>Users</Text>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Company Approvals</Text>
            <Text style={styles.sectionCount}>{companies.length}</Text>
          </View>

          {companies.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No companies yet</Text>
              <Text style={styles.emptyText}>
                Companies created by recruiters will appear here for approval.
              </Text>
            </View>
          ) : (
            companies.map((company) => {
              const statusMeta = STATUS_META[company.approvalStatus];
              const busy = busyId === company.id;

              return (
                <View key={company.id} style={styles.companyCard}>
                  <View style={styles.companyHeader}>
                    <View style={styles.companyIcon}>
                      <Text style={styles.companyIconText}>
                        {company.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.companyInfo}>
                      <Text style={styles.companyName}>{company.name}</Text>
                      <Text style={styles.recruiterName}>
                        {company.recruiterName || 'Recruiter'}
                      </Text>
                      <Text style={styles.recruiterEmail}>
                        {company.recruiterEmail}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusChip,
                        { backgroundColor: statusMeta.background },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: statusMeta.color },
                        ]}
                      >
                        {statusMeta.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.actions}>
                    {company.approvalStatus !== 'approved' ? (
                      <TouchableOpacity
                        style={[
                          styles.approveButton,
                          busy && styles.disabled,
                        ]}
                        onPress={() => updateStatus(company, 'approved')}
                        disabled={busy}
                      >
                        <Text style={styles.approveText}>
                          {busy ? 'Working…' : 'Approve'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    {company.approvalStatus !== 'rejected' ? (
                      <TouchableOpacity
                        style={[styles.rejectButton, busy && styles.disabled]}
                        onPress={() => confirmReject(company)}
                        disabled={busy}
                      >
                        <Text style={styles.rejectText}>Reject</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })
          )}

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
  greeting: {
    color: colors.secondaryText,
    fontSize: 12,
  },
  title: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '800',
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
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValue: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionCount: {
    color: colors.secondaryText,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  emptyTitle: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  companyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  companyHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  companyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyIconText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  companyInfo: {
    flex: 1,
    marginLeft: 11,
    paddingRight: 8,
  },
  companyName: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  recruiterName: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  recruiterEmail: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 2,
  },
  statusChip: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  actions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 13,
  },
  approveButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  rejectButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: '#A33A32',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectText: {
    color: '#A33A32',
    fontSize: 12,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.6,
  },
  logoutButton: {
    marginTop: 26,
  },
  bottomSpace: {
    height: 24,
  },
});

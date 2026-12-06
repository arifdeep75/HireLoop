import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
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

const TABS = [
  { value: 'approvals', label: 'Approvals' },
  { value: 'users', label: 'Users' },
  { value: 'activity', label: 'Activity' },
];

const ROLE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'seeker', label: 'Seekers' },
  { value: 'recruiter', label: 'Recruiters' },
  { value: 'admin', label: 'Admins' },
];

const ROLE_META = {
  seeker: { label: 'Seeker', background: '#E8EEE7', color: '#2F6B4F' },
  recruiter: { label: 'Recruiter', background: '#E4E9F3', color: '#3A5A8C' },
  admin: { label: 'Admin', background: '#F3E8C8', color: '#8A6A16' },
};

const PAGE_SIZE = 20;

function formatDateTime(value) {
  if (!value) {
    return '';
  }

  const text = String(value);
  return text.length >= 16
    ? `${text.slice(0, 10)} ${text.slice(11, 16)}`
    : text.slice(0, 10);
}

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const [tab, setTab] = useState('approvals');
  const [companies, setCompanies] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [users, setUsers] = useState([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [userQuery, setUserQuery] = useState('');
  const [userRole, setUserRole] = useState('all');
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');

  const [logs, setLogs] = useState([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsHasMore, setLogsHasMore] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState('');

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

  const loadUsers = useCallback(async (search, role) => {
    setUsersLoading(true);
    setUsersError('');

    try {
      const params = [
        `search=${encodeURIComponent(search ?? '')}`,
        `role=${role ?? 'all'}`,
        'limit=100',
      ].join('&');
      const data = await apiFetch(`/api/admin/users?${params}`);

      setUsers(data.users ?? []);
      setUsersTotal(data.total ?? 0);
    } catch (error) {
      setUsersError(error.message || 'Could not load users.');
    } finally {
      setUsersLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadLogs = useCallback(async (offset = 0) => {
    setLogsLoading(true);
    setLogsError('');

    try {
      const data = await apiFetch(
        `/api/admin/logs?limit=${PAGE_SIZE}&offset=${offset}`
      );

      setLogs((previous) =>
        offset === 0 ? (data.logs ?? []) : [...previous, ...(data.logs ?? [])]
      );
      setLogsTotal(data.total ?? 0);
      setLogsHasMore(Boolean(data.hasMore));
    } catch (error) {
      setLogsError(error.message || 'Could not load admin activity.');
    } finally {
      setLogsLoading(false);
      setRefreshing(false);
    }
  }, []);

  const refresh = () => {
    setRefreshing(true);

    if (tab === 'users') {
      loadUsers(userQuery, userRole);
      return;
    }

    if (tab === 'activity') {
      loadLogs(0);
      return;
    }

    load();
  };

  const changeTab = (value) => {
    setTab(value);

    if (value === 'users' && users.length === 0) {
      loadUsers(userQuery, userRole);
    }

    if (value === 'activity' && logs.length === 0) {
      loadLogs(0);
    }
  };

  const changeRole = (value) => {
    setUserRole(value);
    loadUsers(userQuery, value);
  };

  const searchUsers = () => {
    loadUsers(userQuery, userRole);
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

  const deleteUser = async (target) => {
    setBusyId(target.id);

    try {
      await apiFetch(`/api/admin/users/${target.id}`, { method: 'DELETE' });
      setUsers((previous) => previous.filter((item) => item.id !== target.id));
      setUsersTotal((previous) => Math.max(previous - 1, 0));
      setLogs([]);
      setLogsTotal(0);
      setLogsHasMore(false);
      await load();
    } catch (error) {
      Alert.alert('Could Not Delete User', error.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDeleteUser = (target) => {
    Alert.alert(
      'Delete User',
      `Delete "${target.name}" (${target.email})? Their profile and related data will also be removed. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteUser(target),
        },
      ]
    );
  };

  const initials = (user?.name || 'A').trim().charAt(0).toUpperCase();
  const pendingCount = stats?.pendingCompanies ?? 0;

  const retryCurrentTab = () => {
    if (tab === 'users') {
      loadUsers(userQuery, userRole);
      return;
    }

    if (tab === 'activity') {
      loadLogs(0);
      return;
    }

    setLoading(true);
    setLoadError('');
    load();
  };

  const renderApprovals = () => {
    if (companies.length === 0) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No companies yet</Text>
          <Text style={styles.emptyText}>
            Companies created by recruiters will appear here for approval.
          </Text>
        </View>
      );
    }

    return companies.map((company) => {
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
              <Text style={[styles.statusText, { color: statusMeta.color }]}>
                {statusMeta.label}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            {company.approvalStatus !== 'approved' ? (
              <TouchableOpacity
                style={[styles.approveButton, busy && styles.disabled]}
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
    });
  };

  const renderUsers = () => {
    if (usersLoading && users.length === 0) {
      return (
        <View style={styles.inlineLoading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading users…</Text>
        </View>
      );
    }

    if (usersError) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{usersError}</Text>
          <PrimaryButton
            label="Try Again"
            onPress={() => loadUsers(userQuery, userRole)}
            style={styles.inlineRetry}
          />
        </View>
      );
    }

    if (users.length === 0) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No users found</Text>
          <Text style={styles.emptyText}>
            Try a different search term or role filter.
          </Text>
        </View>
      );
    }

    return (
      <>
        <Text style={styles.resultCount}>
          {usersTotal} user{usersTotal === 1 ? '' : 's'}
        </Text>

        {users.map((item) => {
          const roleMeta = ROLE_META[item.role] ?? ROLE_META.seeker;
          const busy = busyId === item.id;
          const canDelete = item.role !== 'admin' && item.id !== user?.id;

          return (
            <View key={item.id} style={styles.userCard}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>
                  {(item.name || '?').trim().charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.userInfo}>
                <View style={styles.userNameRow}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <View
                    style={[
                      styles.roleChip,
                      { backgroundColor: roleMeta.background },
                    ]}
                  >
                    <Text
                      style={[styles.roleChipText, { color: roleMeta.color }]}
                    >
                      {roleMeta.label}
                    </Text>
                  </View>
                </View>
                <Text style={styles.userEmail} numberOfLines={1}>
                  {item.email}
                </Text>
                <Text style={styles.userMeta}>
                  Joined {formatDateTime(item.createdAt)}
                  {item.emailVerified ? ' · Verified' : ' · Unverified'}
                </Text>
                {canDelete ? (
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => confirmDeleteUser(item)}
                    disabled={busy}
                  >
                    <Text style={styles.deleteText}>
                      {busy ? 'Deleting…' : 'Delete account'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          );
        })}
      </>
    );
  };

  const renderActivity = () => {
    if (logsLoading && logs.length === 0) {
      return (
        <View style={styles.inlineLoading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading activity…</Text>
        </View>
      );
    }

    if (logsError) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>{logsError}</Text>
          <PrimaryButton
            label="Try Again"
            onPress={() => loadLogs(0)}
            style={styles.inlineRetry}
          />
        </View>
      );
    }

    if (logs.length === 0) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No admin activity yet</Text>
          <Text style={styles.emptyText}>
            Company approvals and user management actions will be recorded
            here.
          </Text>
        </View>
      );
    }

    return (
      <>
        <Text style={styles.resultCount}>
          {logsTotal} action{logsTotal === 1 ? '' : 's'}
        </Text>

        {logs.map((log) => (
          <View key={log.id} style={styles.logCard}>
            <View style={styles.logDot} />
            <View style={styles.logInfo}>
              <Text style={styles.logAction}>{log.action}</Text>
              <Text style={styles.logMeta}>
                {log.adminName || 'Admin'} · {formatDateTime(log.createdAt)}
              </Text>
            </View>
          </View>
        ))}

        {logsHasMore ? (
          <TouchableOpacity
            style={styles.loadMoreButton}
            onPress={() => loadLogs(logs.length)}
            disabled={logsLoading}
          >
            <Text style={styles.loadMoreText}>
              {logsLoading ? 'Loading…' : 'Load more'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </>
    );
  };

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

      <View style={styles.tabRow}>
        {TABS.map((item) => {
          const active = tab === item.value;

          return (
            <TouchableOpacity
              key={item.value}
              style={[styles.tabButton, active && styles.tabButtonActive]}
              onPress={() => changeTab(item.value)}
            >
              <Text
                style={[styles.tabText, active && styles.tabTextActive]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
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
            onPress={retryCurrentTab}
            style={styles.retryButton}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} />
          }
        >
          {tab === 'approvals' ? (
            <>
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

              {renderApprovals()}
            </>
          ) : null}

          {tab === 'users' ? (
            <>
              <View style={styles.searchRow}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search by name or email"
                  placeholderTextColor="#999999"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="search"
                  value={userQuery}
                  onChangeText={setUserQuery}
                  onSubmitEditing={searchUsers}
                />
                <TouchableOpacity
                  style={styles.searchButton}
                  onPress={searchUsers}
                >
                  <Text style={styles.searchButtonText}>Search</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterRow}
              >
                {ROLE_FILTERS.map((filter) => {
                  const active = userRole === filter.value;

                  return (
                    <TouchableOpacity
                      key={filter.value}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                      onPress={() => changeRole(filter.value)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {filter.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {renderUsers()}
            </>
          ) : null}

          {tab === 'activity' ? renderActivity() : null}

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
    paddingBottom: 12,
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
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    backgroundColor: '#EFEDE4',
    borderRadius: 12,
    padding: 4,
    marginBottom: 8,
  },
  tabButton: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonActive: {
    backgroundColor: colors.white,
  },
  tabText: {
    color: colors.secondaryText,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: colors.primary,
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
  inlineRetry: {
    marginTop: 14,
    minWidth: 140,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    paddingTop: 8,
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
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  searchInput: {
    flex: 1,
    height: 46,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 13,
    color: colors.primary,
  },
  searchButton: {
    minWidth: 78,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  filterRow: {
    gap: 8,
    paddingVertical: 12,
    paddingRight: 8,
  },
  filterChip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    color: colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: colors.white,
  },
  resultCount: {
    color: colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 10,
  },
  inlineLoading: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 28,
    alignItems: 'center',
  },
  userCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  userAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    flexShrink: 1,
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  roleChip: {
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  roleChipText: {
    fontSize: 9,
    fontWeight: '800',
  },
  userEmail: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  userMeta: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 4,
  },
  deleteButton: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3BDB9',
    backgroundColor: '#FBF1F0',
  },
  deleteText: {
    color: '#A33A32',
    fontSize: 10,
    fontWeight: '800',
  },
  logCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
    marginBottom: 9,
  },
  logDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 5,
  },
  logInfo: {
    flex: 1,
    marginLeft: 10,
  },
  logAction: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  logMeta: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 4,
  },
  loadMoreButton: {
    alignSelf: 'center',
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  loadMoreText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  logoutButton: {
    marginTop: 26,
  },
  bottomSpace: {
    height: 24,
  },
});

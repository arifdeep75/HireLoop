
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import PrimaryButton from '../components/profile/PrimaryButton';
import {
  APPLICATION_STATUSES,
  applicationStatusMeta,
} from '../constants/applications';
import colors from '../constants/colors';
import { apiFetch } from '../lib/api';

function formatDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

const FILTERS = [
  { value: 'all', label: 'All' },
  ...APPLICATION_STATUSES.map((status) => ({
    value: status.value,
    label: status.label,
  })),
];

export default function RecruiterApplicationsScreen({ navigation, route }) {
  const jobId = route?.params?.jobId ?? null;
  const jobTitle = route?.params?.jobTitle ?? null;
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const query = jobId ? `?jobId=${jobId}` : '';
      const data = await apiFetch(`/api/recruiter/applications${query}`);
      setApplications(data.applications ?? []);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load applicants.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [jobId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  const visibleApplications =
    statusFilter === 'all'
      ? applications
      : applications.filter(
          (application) => application.status === statusFilter
        );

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
        <Text style={styles.headerTitle}>Applicants</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading applicants…</Text>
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
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterRow}
            contentContainerStyle={styles.filterRowContent}
          >
            {FILTERS.map((filter) => {
              const active = filter.value === statusFilter;

              return (
                <TouchableOpacity
                  key={filter.value}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setStatusFilter(filter.value)}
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

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={refresh} />
            }
          >
            <Text style={styles.resultCount}>
              {visibleApplications.length} applicant
              {visibleApplications.length === 1 ? '' : 's'}
              {jobTitle ? ` for ${jobTitle}` : ''}
            </Text>

            {visibleApplications.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No applicants here</Text>
                <Text style={styles.emptyText}>
                  {statusFilter === 'all'
                    ? 'Applications for your jobs will appear here.'
                    : 'No applicants have this status yet.'}
                </Text>
              </View>
            ) : (
              visibleApplications.map((application) => {
                const meta = applicationStatusMeta(application.status);

                return (
                  <TouchableOpacity
                    key={application.id}
                    style={styles.card}
                    onPress={() =>
                      navigation.navigate('ApplicantDetail', {
                        applicationId: application.id,
                      })
                    }
                  >
                    <View style={styles.cardHeader}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {(application.seekerName || 'A')
                            .charAt(0)
                            .toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.cardInfo}>
                        <Text style={styles.name}>
                          {application.seekerName}
                        </Text>
                        <Text style={styles.headline}>
                          {application.seekerHeadline ||
                            application.seekerEmail}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusChip,
                          { backgroundColor: meta.background },
                        ]}
                      >
                        <Text
                          style={[styles.statusText, { color: meta.color }]}
                        >
                          {meta.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.jobTitle}>
                      Applied for {application.jobTitle}
                    </Text>

                    <View style={styles.cardBottom}>
                      <Text style={styles.meta}>
                        {application.categoryName}
                      </Text>
                      <Text style={styles.appliedDate}>
                        Applied {formatDate(application.createdAt)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}

            <View style={styles.bottomSpace} />
          </ScrollView>
        </>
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
  filterRow: {
    flexGrow: 0,
    marginBottom: 4,
  },
  filterRowContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterChip: {
    backgroundColor: colors.white,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: colors.white,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },
  resultCount: {
    color: colors.secondaryText,
    fontSize: 11,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.white,
    padding: 15,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 11,
    paddingRight: 8,
  },
  name: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  headline: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  statusChip: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  jobTitle: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  meta: {
    color: colors.secondaryText,
    fontSize: 10,
  },
  appliedDate: {
    color: colors.secondaryText,
    fontSize: 10,
  },
  bottomSpace: {
    height: 24,
  },
});

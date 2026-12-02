
import React, { useCallback, useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';

import PrimaryButton from '../components/profile/PrimaryButton';
import colors from '../constants/colors';
import {
  experienceLabel,
  formatSalaryRange,
  jobTypeLabel,
} from '../constants/jobs';
import { apiFetch } from '../lib/api';

const STATUS_META = {
  published: {
    label: 'Published',
    background: '#DDEBE2',
    color: '#2F6B4F',
  },
  closed: {
    label: 'Closed',
    background: '#E9E9E2',
    color: '#6B6B60',
  },
};

export default function RecruiterJobsScreen({ navigation }) {
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/recruiter/jobs');
      setCompany(data.company ?? null);
      setJobs(data.jobs ?? []);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load your jobs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  const changeStatus = async (job) => {
    const nextStatus = job.status === 'published' ? 'closed' : 'published';
    setBusyId(job.id);

    try {
      await apiFetch(`/api/recruiter/jobs/${job.id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      await load();
    } catch (error) {
      Alert.alert('Could Not Update Job', error.message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = (job) => {
    Alert.alert('Delete Job', `Delete "${job.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setBusyId(job.id);

          try {
            await apiFetch(`/api/recruiter/jobs/${job.id}`, {
              method: 'DELETE',
            });
            await load();
          } catch (error) {
            Alert.alert('Delete Failed', error.message);
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  const approved = company?.approvalStatus === 'approved';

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
        <Text style={styles.headerTitle}>My Jobs</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('JobForm')}
        >
          <Text style={styles.addText}>＋ Post</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading jobs…</Text>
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
          {!approved ? (
            <View style={styles.gateCard}>
              <Text style={styles.gateTitle}>
                {company ? 'Company approval required' : 'Company not set up'}
              </Text>
              <Text style={styles.gateText}>
                {company
                  ? 'An admin must approve your company before you can post jobs.'
                  : 'Create your company profile and wait for admin approval before posting jobs.'}
              </Text>
              <PrimaryButton
                label="Open Company Profile"
                variant="outline"
                onPress={() => navigation.navigate('Profile')}
                style={styles.gateButton}
              />
            </View>
          ) : null}

          {jobs.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No jobs yet</Text>
              <Text style={styles.emptyText}>
                Post your first job to start receiving applications.
              </Text>
              <PrimaryButton
                label="Post a Job"
                onPress={() => navigation.navigate('JobForm')}
                style={styles.emptyButton}
              />
            </View>
          ) : (
            jobs.map((job) => {
              const statusMeta = STATUS_META[job.status];
              const busy = busyId === job.id;

              return (
                <View key={job.id} style={styles.jobCard}>
                  <View style={styles.jobHeader}>
                    <Text style={styles.jobTitle}>{job.title}</Text>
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

                  <Text style={styles.jobCategory}>{job.categoryName}</Text>

                  <Text style={styles.jobMeta}>
                    {[
                      jobTypeLabel(job.jobType),
                      experienceLabel(job.experienceLevel),
                      job.location,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>

                  <Text style={styles.jobSalary}>
                    {formatSalaryRange(job.salaryMin, job.salaryMax)}
                  </Text>

                  <Text style={styles.jobMeta}>
                    {[
                      job.skillCount > 0
                        ? `${job.skillCount} skill${job.skillCount > 1 ? 's' : ''}`
                        : 'No skills listed',
                      job.deadline ? `Deadline ${job.deadline}` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>

                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() =>
                        navigation.navigate('RecruiterApplications', {
                          jobId: job.id,
                          jobTitle: job.title,
                        })
                      }
                      disabled={busy}
                    >
                      <Text style={styles.actionText}>Applicants</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() =>
                        navigation.navigate('JobForm', { jobId: job.id })
                      }
                      disabled={busy}
                    >
                      <Text style={styles.actionText}>Edit</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => changeStatus(job)}
                      disabled={busy}
                    >
                      <Text style={styles.actionText}>
                        {job.status === 'published' ? 'Close' : 'Reopen'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => confirmDelete(job)}
                      disabled={busy}
                    >
                      <Text style={styles.deleteText}>
                        {busy ? 'Working…' : 'Delete'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}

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
  addButton: {
    minWidth: 66,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  addText: {
    color: colors.white,
    fontSize: 12,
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
  gateCard: {
    backgroundColor: '#F3E8C8',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  gateTitle: {
    color: '#6B5311',
    fontSize: 14,
    fontWeight: '800',
  },
  gateText: {
    color: '#6B5311',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  gateButton: {
    marginTop: 14,
    borderColor: '#6B5311',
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
  emptyButton: {
    marginTop: 16,
    alignSelf: 'stretch',
  },
  jobCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 15,
    marginBottom: 10,
  },
  jobHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  jobTitle: {
    flex: 1,
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
    paddingRight: 10,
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
  jobCategory: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  jobMeta: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  jobSalary: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionButton: {
    paddingVertical: 2,
  },
  actionText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  deleteText: {
    color: '#A33A32',
    fontSize: 11,
    fontWeight: '700',
  },
  bottomSpace: {
    height: 24,
  },
});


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

export default function SavedJobsScreen({ navigation }) {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/saved-jobs');
      setJobs(data.jobs ?? []);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load saved jobs.');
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

  const remove = (job) => {
    Alert.alert('Remove Saved Job', `Remove "${job.title}" from saved jobs?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setBusyId(job.id);

          try {
            await apiFetch(`/api/saved-jobs/${job.id}`, {
              method: 'DELETE',
            });
            setJobs((previous) =>
              previous.filter((item) => item.id !== job.id)
            );
          } catch (error) {
            Alert.alert('Could Not Remove', error.message);
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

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
        <Text style={styles.headerTitle}>Saved Jobs</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading saved jobs…</Text>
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
          <Text style={styles.resultCount}>
            {jobs.length} saved job{jobs.length === 1 ? '' : 's'}
          </Text>

          {jobs.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No saved jobs yet</Text>
              <Text style={styles.emptyText}>
                Tap the heart on a job to save it for later.
              </Text>
              <PrimaryButton
                label="Find Jobs"
                onPress={() => navigation.navigate('Jobs')}
                style={styles.emptyButton}
              />
            </View>
          ) : (
            jobs.map((job) => {
              const busy = busyId === job.id;

              return (
                <TouchableOpacity
                  key={job.id}
                  style={styles.jobCard}
                  onPress={() =>
                    navigation.navigate('JobDetail', { jobId: job.id })
                  }
                >
                  <View style={styles.jobHeader}>
                    <View style={styles.companyLogo}>
                      <Text style={styles.companyLogoText}>
                        {(job.companyName || 'H').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.jobInfo}>
                      <Text style={styles.jobTitle}>{job.title}</Text>
                      <Text style={styles.company}>{job.companyName}</Text>
                    </View>
                  </View>

                  <Text style={styles.jobMeta}>
                    {[
                      job.categoryName,
                      jobTypeLabel(job.jobType),
                      experienceLabel(job.experienceLevel),
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>

                  <Text style={styles.location}>
                    📍 {job.location || 'Location not specified'}
                  </Text>

                  <View style={styles.jobBottom}>
                    <View style={styles.jobTags}>
                      <Text style={styles.salary}>
                        {formatSalaryRange(job.salaryMin, job.salaryMax)}
                      </Text>
                      {job.deadline ? (
                        <Text style={styles.deadline}>
                          Deadline {job.deadline}
                        </Text>
                      ) : null}
                    </View>

                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={() => remove(job)}
                      disabled={busy}
                    >
                      <Text style={styles.removeText}>
                        {busy ? 'Removing…' : 'Remove'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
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
  emptyButton: {
    marginTop: 16,
    alignSelf: 'stretch',
  },
  jobCard: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  jobHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  companyLogo: {
    width: 46,
    height: 46,
    backgroundColor: '#EEF1E9',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  companyLogoText: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  jobInfo: {
    flex: 1,
    marginLeft: 12,
  },
  jobTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.primary,
  },
  company: {
    fontSize: 12,
    color: colors.secondaryText,
    marginTop: 4,
  },
  jobMeta: {
    fontSize: 11,
    color: colors.secondaryText,
    marginTop: 12,
  },
  location: {
    fontSize: 11,
    color: colors.secondaryText,
    marginTop: 7,
  },
  jobBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 13,
  },
  jobTags: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  salary: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
  deadline: {
    fontSize: 10,
    color: colors.secondaryText,
  },
  removeButton: {
    borderWidth: 1,
    borderColor: '#A33A32',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  removeText: {
    color: '#A33A32',
    fontSize: 11,
    fontWeight: '700',
  },
  bottomSpace: {
    height: 24,
  },
});

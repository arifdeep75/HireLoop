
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

import PrimaryButton from '../components/profile/PrimaryButton';
import colors from '../constants/colors';
import {
  experienceLabel,
  formatSalaryRange,
  jobTypeLabel,
} from '../constants/jobs';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function JobDetailScreen({ navigation, route }) {
  const jobId = route?.params?.jobId;
  const { user } = useAuth();
  const signedIn = Boolean(user);
  const [job, setJob] = useState(null);
  const [saved, setSaved] = useState(false);
  const [applied, setApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [savingSaved, setSavingSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const [jobResult, savedResult, applicationResult] =
        await Promise.allSettled([
          apiFetch(`/api/jobs/${jobId}`),
          signedIn
            ? apiFetch(`/api/saved-jobs/${jobId}/status`)
            : Promise.resolve(null),
          signedIn
            ? apiFetch(`/api/applications/job/${jobId}`)
            : Promise.resolve(null),
        ]);

      if (jobResult.status === 'rejected') {
        throw jobResult.reason;
      }

      setJob(jobResult.value.job);

      if (savedResult.status === 'fulfilled' && savedResult.value) {
        setSaved(Boolean(savedResult.value.saved));
      }

      if (applicationResult.status === 'fulfilled' && applicationResult.value) {
        setApplied(Boolean(applicationResult.value.applied));
      }

      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load this job.');
    } finally {
      setLoading(false);
    }
  }, [jobId, signedIn]);

  useEffect(() => {
    // Initial fetch on mount. State updates happen after the await inside load().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const postedDate = job?.createdAt
    ? String(job.createdAt).slice(0, 10)
    : null;

  const toggleSaved = async () => {
    if (savingSaved) {
      return;
    }

    setSavingSaved(true);

    try {
      await apiFetch(`/api/saved-jobs/${jobId}`, {
        method: saved ? 'DELETE' : 'POST',
      });
      setSaved((previous) => !previous);
    } catch (error) {
      Alert.alert('Could Not Save Job', error.message);
    } finally {
      setSavingSaved(false);
    }
  };

  const submitApplication = async () => {
    setApplying(true);

    try {
      await apiFetch('/api/applications', {
        method: 'POST',
        body: { jobId },
      });
      setApplied(true);
      Alert.alert(
        'Application Sent',
        'Your application has been submitted. You can track its status from the Applications tab.'
      );
    } catch (error) {
      Alert.alert('Could Not Apply', error.message);
    } finally {
      setApplying(false);
    }
  };

  const confirmApply = () => {
    Alert.alert(
      'Apply for this Job',
      `Send your application for "${job.title}" at ${job.companyName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Apply', onPress: submitApplication },
      ]
    );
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
        <Text style={styles.headerTitle}>Job Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading job…</Text>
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
        >
          <View style={styles.companyCard}>
            <View style={styles.companyLogo}>
              <Text style={styles.companyLogoText}>
                {(job.companyName || 'H').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.companyInfo}>
              <Text style={styles.companyName}>{job.companyName}</Text>
              <Text style={styles.companyLocation}>
                📍 {job.location || 'Location not specified'}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{job.title}</Text>

          <View style={styles.chips}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>{job.categoryName}</Text>
            </View>
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {jobTypeLabel(job.jobType)}
              </Text>
            </View>
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {experienceLabel(job.experienceLevel)}
              </Text>
            </View>
          </View>

          <View style={styles.summaryCard}>
            <InfoRow
              label="Salary"
              value={formatSalaryRange(job.salaryMin, job.salaryMax)}
            />
            <InfoRow
              label="Deadline"
              value={job.deadline || 'Not specified'}
            />
            <InfoRow label="Posted" value={postedDate || 'Recently'} />
          </View>

          <Text style={styles.sectionTitle}>Job Description</Text>
          <Text style={styles.description}>
            {job.description || 'No description provided.'}
          </Text>

          <Text style={styles.sectionTitle}>Skills Required</Text>
          {job.skills?.length ? (
            <View style={styles.skills}>
              {job.skills.map((skill) => (
                <View key={skill.id} style={styles.skillChip}>
                  <Text style={styles.skillText}>{skill.name}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.description}>No specific skills listed.</Text>
          )}

          {signedIn ? (
            <>
              <PrimaryButton
                label={saved ? '❤️ Saved' : '♡ Save Job'}
                variant="outline"
                onPress={toggleSaved}
                loading={savingSaved}
                style={styles.saveButton}
              />

              <PrimaryButton
                label={applied ? '✓ Applied' : 'Apply for this Job'}
                onPress={confirmApply}
                loading={applying}
                disabled={applied}
                style={styles.applyButton}
              />

              <Text style={styles.applyNote}>
                {applied
                  ? 'Track your application status from the Applications tab.'
                  : 'You can apply with your HireLoop profile.'}
              </Text>
            </>
          ) : (
            <>
              <PrimaryButton
                label="Log In to Apply"
                onPress={() => navigation.navigate('Login')}
                style={styles.saveButton}
              />

              <TouchableOpacity
                style={styles.signupLink}
                onPress={() => navigation.navigate('Signup')}
              >
                <Text style={styles.signupLinkText}>
                  New here? Create a free account
                </Text>
              </TouchableOpacity>

              <Text style={styles.applyNote}>
                Log in to save this job and apply with your HireLoop profile.
              </Text>
            </>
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
  companyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  companyLogo: {
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyLogoText: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  companyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  companyName: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  companyLocation: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  title: {
    color: colors.primary,
    fontSize: 23,
    fontWeight: '800',
    marginTop: 18,
    lineHeight: 30,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  chip: {
    backgroundColor: '#E8EEE7',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 18,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  infoLabel: {
    color: colors.secondaryText,
    fontSize: 12,
  },
  infoValue: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 24,
    marginBottom: 10,
  },
  description: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 20,
  },
  skills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  skillText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  saveButton: {
    marginTop: 28,
  },
  applyButton: {
    marginTop: 12,
  },
  applyNote: {
    color: colors.secondaryText,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 10,
  },
  signupLink: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  signupLinkText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  bottomSpace: {
    height: 24,
  },
});

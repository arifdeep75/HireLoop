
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
import {
  APPLICATION_STATUSES,
  applicationStatusMeta,
} from '../constants/applications';
import colors from '../constants/colors';
import { apiFetch } from '../lib/api';

const RECRUITER_STATUSES = APPLICATION_STATUSES.filter((status) =>
  ['reviewed', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'].includes(
    status.value
  )
);

function formatDateTime(value) {
  if (!value) {
    return '';
  }

  const text = String(value);

  return text.length >= 16
    ? `${text.slice(0, 10)} ${text.slice(11, 16)}`
    : text.slice(0, 10);
}

function formatDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

function yearRange(startYear, endYear) {
  if (!startYear && !endYear) {
    return '';
  }

  return `${startYear ?? '—'} - ${endYear ?? 'Present'}`;
}

export default function ApplicantDetailScreen({ navigation, route }) {
  const applicationId = route?.params?.applicationId;
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busyStatus, setBusyStatus] = useState(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch(
        `/api/recruiter/applications/${applicationId}`
      );
      setApplication(data.application);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load this applicant.');
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    // Initial fetch on mount. State updates happen after the await inside load().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const updateStatus = async (status) => {
    setBusyStatus(status);

    try {
      const data = await apiFetch(
        `/api/recruiter/applications/${applicationId}/status`,
        { method: 'PATCH', body: { status } }
      );
      setApplication(data.application);
    } catch (error) {
      Alert.alert('Could Not Update Status', error.message);
    } finally {
      setBusyStatus(null);
    }
  };

  const confirmStatus = (status) => {
    const meta = applicationStatusMeta(status);

    Alert.alert(
      'Update Application Status',
      `Move this application to "${meta.label}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Update', onPress: () => updateStatus(status) },
      ]
    );
  };

  const meta = application
    ? applicationStatusMeta(application.status)
    : applicationStatusMeta('pending');
  const seeker = application?.seeker;
  const withdrawn = application?.status === 'withdrawn';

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
        <Text style={styles.headerTitle}>Applicant</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading applicant…</Text>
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
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(seeker?.name || 'A').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{seeker?.name}</Text>
              <Text style={styles.headline}>
                {seeker?.headline || 'Job Seeker'}
              </Text>
              <Text style={styles.contact}>✉️ {seeker?.email}</Text>
              {seeker?.phone ? (
                <Text style={styles.contact}>📞 {seeker.phone}</Text>
              ) : null}
              {seeker?.location ? (
                <Text style={styles.contact}>📍 {seeker.location}</Text>
              ) : null}
            </View>
          </View>

          <Text style={styles.jobTitle}>{application.jobTitle}</Text>
          <Text style={styles.jobMeta}>
            {[application.companyName, application.categoryName]
              .filter(Boolean)
              .join(' • ')}
          </Text>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusChip,
                { backgroundColor: meta.background },
              ]}
            >
              <Text style={[styles.statusText, { color: meta.color }]}>
                {meta.label}
              </Text>
            </View>
            <Text style={styles.appliedDate}>
              Applied {formatDateTime(application.createdAt)}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Update Status</Text>

          {withdrawn ? (
            <Text style={styles.description}>
              This application was withdrawn by the candidate.
            </Text>
          ) : (
            <View style={styles.statusButtons}>
              {RECRUITER_STATUSES.map((status) => {
                const active = status.value === application.status;
                const busy = busyStatus === status.value;

                return (
                  <TouchableOpacity
                    key={status.value}
                    style={[
                      styles.statusButton,
                      active && {
                        backgroundColor: status.background,
                        borderColor: status.color,
                      },
                    ]}
                    onPress={() => confirmStatus(status.value)}
                    disabled={active || Boolean(busyStatus)}
                  >
                    <Text
                      style={[
                        styles.statusButtonText,
                        active && { color: status.color },
                      ]}
                    >
                      {busy ? 'Updating…' : status.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          <Text style={styles.sectionTitle}>Status Timeline</Text>

          {application.history?.length ? (
            application.history.map((entry, index) => {
              const entryMeta = applicationStatusMeta(entry.status);
              const isLast = index === application.history.length - 1;

              return (
                <View key={entry.id} style={styles.timelineRow}>
                  <View style={styles.timelineMarker}>
                    <View
                      style={[
                        styles.timelineDot,
                        { backgroundColor: entryMeta.color },
                      ]}
                    />
                    {isLast ? null : <View style={styles.timelineLine} />}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={styles.timelineStatus}>
                      {entryMeta.label}
                    </Text>
                    <Text style={styles.timelineDate}>
                      {formatDateTime(entry.changedAt)}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={styles.description}>No status updates yet.</Text>
          )}

          <Text style={styles.sectionTitle}>Skills</Text>
          {seeker?.skills?.length ? (
            <View style={styles.skills}>
              {seeker.skills.map((skill) => (
                <View key={skill.id} style={styles.skillChip}>
                  <Text style={styles.skillText}>{skill.name}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.description}>No skills listed.</Text>
          )}

          <Text style={styles.sectionTitle}>Education</Text>
          {seeker?.educations?.length ? (
            seeker.educations.map((education) => (
              <View key={education.id} style={styles.entryCard}>
                <Text style={styles.entryTitle}>{education.degree}</Text>
                <Text style={styles.entrySubtitle}>
                  {[education.institution, education.fieldOfStudy]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
                <Text style={styles.entryMeta}>
                  {yearRange(education.startYear, education.endYear)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.description}>No education added.</Text>
          )}

          <Text style={styles.sectionTitle}>Experience</Text>
          {seeker?.experiences?.length ? (
            seeker.experiences.map((experience) => (
              <View key={experience.id} style={styles.entryCard}>
                <Text style={styles.entryTitle}>{experience.jobTitle}</Text>
                <Text style={styles.entrySubtitle}>
                  {[experience.companyName, experience.location]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
                <Text style={styles.entryMeta}>
                  {formatDate(experience.startDate)} -{' '}
                  {experience.isCurrent
                    ? 'Present'
                    : formatDate(experience.endDate) || '—'}
                </Text>
                {experience.description ? (
                  <Text style={styles.entryDescription}>
                    {experience.description}
                  </Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.description}>No experience added.</Text>
          )}

          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.description}>
            {seeker?.bio || 'No bio provided.'}
          </Text>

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
  profileCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 13,
  },
  name: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  headline: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  contact: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  jobTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 20,
  },
  jobMeta: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  statusChip: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  appliedDate: {
    color: colors.secondaryText,
    fontSize: 10,
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 24,
    marginBottom: 10,
  },
  statusButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusButton: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusButtonText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  timelineRow: {
    flexDirection: 'row',
  },
  timelineMarker: {
    width: 22,
    alignItems: 'center',
  },
  timelineDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginTop: 3,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.border,
    marginTop: 4,
    marginBottom: -2,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 18,
    marginLeft: 8,
  },
  timelineStatus: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  timelineDate: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 3,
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
    backgroundColor: '#E8EEE7',
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  skillText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  entryCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
    marginBottom: 8,
  },
  entryTitle: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  entrySubtitle: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  entryMeta: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 4,
  },
  entryDescription: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 7,
  },
  bottomSpace: {
    height: 24,
  },
});

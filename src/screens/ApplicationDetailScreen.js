
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import PrimaryButton from '../components/profile/PrimaryButton';
import { applicationStatusMeta } from '../constants/applications';
import colors from '../constants/colors';
import { formatSalaryRange } from '../constants/jobs';
import { apiFetch } from '../lib/api';

function formatDateTime(value) {
  if (!value) {
    return '';
  }

  const text = String(value);

  return text.length >= 16
    ? `${text.slice(0, 10)} ${text.slice(11, 16)}`
    : text.slice(0, 10);
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function ApplicationDetailScreen({ navigation, route }) {
  const applicationId = route?.params?.applicationId;
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiFetch(`/api/applications/${applicationId}`);
      setApplication(data.application);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load this application.');
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    // Initial fetch on mount. State updates happen after the await inside load().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const meta = application
    ? applicationStatusMeta(application.status)
    : applicationStatusMeta('pending');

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
        <Text style={styles.headerTitle}>Application</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading application…</Text>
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
                {(application.companyName || 'H').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.companyInfo}>
              <Text style={styles.companyName}>{application.companyName}</Text>
              <Text style={styles.location}>
                📍 {application.location || 'Location not specified'}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{application.jobTitle}</Text>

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

          <View style={styles.summaryCard}>
            <InfoRow
              label="Applied"
              value={formatDateTime(application.createdAt)}
            />
            <InfoRow label="Category" value={application.categoryName} />
            <InfoRow
              label="Salary"
              value={formatSalaryRange(
                application.salaryMin,
                application.salaryMax
              )}
            />
            <InfoRow
              label="Deadline"
              value={application.deadline || 'Not specified'}
            />
          </View>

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

          <Text style={styles.note}>
            The recruiter updates your application status. Check back here for
            the latest progress.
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
  location: {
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
  statusChip: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginTop: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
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
    maxWidth: '65%',
    textAlign: 'right',
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 24,
    marginBottom: 12,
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
  note: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 8,
  },
  bottomSpace: {
    height: 24,
  },
});

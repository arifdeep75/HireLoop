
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
import { applicationStatusMeta } from '../constants/applications';
import colors from '../constants/colors';
import { formatSalaryRange } from '../constants/jobs';
import { apiFetch } from '../lib/api';

function formatDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

export default function ApplicationsScreen({ navigation }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiFetch('/api/applications');
      setApplications(data.applications ?? []);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load your applications.');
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
        <Text style={styles.headerTitle}>My Applications</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading applications…</Text>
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
            {applications.length} application
            {applications.length === 1 ? '' : 's'}
          </Text>

          {applications.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No applications yet</Text>
              <Text style={styles.emptyText}>
                Find a job you like and tap Apply to start your application.
              </Text>
              <PrimaryButton
                label="Find Jobs"
                onPress={() => navigation.navigate('Jobs')}
                style={styles.emptyButton}
              />
            </View>
          ) : (
            applications.map((application) => {
              const meta = applicationStatusMeta(application.status);

              return (
                <TouchableOpacity
                  key={application.id}
                  style={styles.card}
                  onPress={() =>
                    navigation.navigate('ApplicationDetail', {
                      applicationId: application.id,
                    })
                  }
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.companyLogo}>
                      <Text style={styles.companyLogoText}>
                        {(application.companyName || 'H')
                          .charAt(0)
                          .toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={styles.jobTitle}>
                        {application.jobTitle}
                      </Text>
                      <Text style={styles.company}>
                        {application.companyName}
                      </Text>
                    </View>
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
                  </View>

                  <Text style={styles.meta}>
                    {[
                      application.categoryName,
                      application.location,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </Text>

                  <View style={styles.cardBottom}>
                    <Text style={styles.salary}>
                      {formatSalaryRange(
                        application.salaryMin,
                        application.salaryMax
                      )}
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
  card: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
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
  cardInfo: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 8,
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
  statusChip: {
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  meta: {
    fontSize: 11,
    color: colors.secondaryText,
    marginTop: 12,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  salary: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
  appliedDate: {
    fontSize: 10,
    color: colors.secondaryText,
  },
  bottomSpace: {
    height: 24,
  },
});

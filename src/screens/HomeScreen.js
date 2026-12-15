
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import {
  experienceLabel,
  formatSalaryRange,
  jobTypeLabel,
} from '../constants/jobs';
import { apiFetch } from '../lib/api';

function JobCard({ job, onPress }) {
  return (
    <TouchableOpacity style={styles.jobCard} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.jobHeader}>
        <View style={styles.companyLogo}>
          <Text style={styles.companyLogoText}>
            {(job.companyName || 'H').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.jobInfo}>
          <Text style={styles.jobTitle} numberOfLines={2}>
            {job.title}
          </Text>
          <Text style={styles.company} numberOfLines={1}>
            {job.companyName}
          </Text>
        </View>
      </View>

      <Text style={styles.jobMeta} numberOfLines={1}>
        {[job.categoryName, jobTypeLabel(job.jobType), experienceLabel(job.experienceLevel)]
          .filter(Boolean)
          .join(' • ')}
      </Text>

      <Text style={styles.location} numberOfLines={1}>
        📍 {job.location || 'Location not specified'}
      </Text>

      <View style={styles.jobBottom}>
        <Text style={styles.salary}>
          {formatSalaryRange(job.salaryMin, job.salaryMax)}
        </Text>
        <View style={styles.viewButton}>
          <Text style={styles.viewText}>View</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const [categoryResult, jobResult] = await Promise.allSettled([
        apiFetch('/api/job-categories'),
        apiFetch('/api/jobs?limit=5'),
      ]);

      if (categoryResult.status === 'fulfilled') {
        setCategories(categoryResult.value.categories ?? []);
      }

      if (jobResult.status === 'fulfilled') {
        setJobs(jobResult.value.jobs ?? []);
      }

      if (jobResult.status === 'rejected') {
        throw jobResult.reason;
      }

      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load jobs right now.');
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

  const submitSearch = () => {
    navigation.navigate('Jobs', { search: search.trim() });
  };

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>H</Text>
            </View>
            <Text style={styles.brandName}>HireLoop</Text>
          </View>
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginText}>Log in</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroEyebrow}>FIND YOUR NEXT ROLE</Text>
          <Text style={styles.heroTitle}>Work that fits{'\n'}your life.</Text>
          <Text style={styles.heroText}>
            Browse jobs from verified companies and apply with your HireLoop
            profile — no paperwork, no noise.
          </Text>

          <View style={styles.searchPill}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search jobs or companies"
              placeholderTextColor="#8A9A90"
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={submitSearch}
              returnKeyType="search"
            />
            <TouchableOpacity style={styles.searchButton} onPress={submitSearch}>
              <Text style={styles.searchButtonText}>Search</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Browse by category</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Jobs')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {categories.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoryRow}
            contentContainerStyle={styles.categoryRowContent}
          >
            {categories.slice(0, 10).map((category) => (
              <TouchableOpacity
                key={category.id}
                style={styles.categoryChip}
                onPress={() =>
                  navigation.navigate('Jobs', { categoryId: category.id })
                }
              >
                <Text style={styles.categoryText}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Latest jobs</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Jobs')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Loading jobs…</Text>
          </View>
        ) : loadError ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Could not load jobs</Text>
            <Text style={styles.emptyText}>{loadError}</Text>
            <TouchableOpacity style={styles.retry} onPress={load}>
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : jobs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No jobs posted yet</Text>
            <Text style={styles.emptyText}>
              New roles will show up here as soon as recruiters publish them.
            </Text>
          </View>
        ) : (
          jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onPress={() =>
                navigation.navigate('JobDetail', { jobId: job.id })
              }
            />
          ))
        )}

        <View style={styles.recruiterCard}>
          <Text style={styles.recruiterEyebrow}>FOR EMPLOYERS</Text>
          <Text style={styles.recruiterTitle}>Hiring? Post a job in minutes.</Text>
          <Text style={styles.recruiterText}>
            Create a recruiter account, add your company, and reach job seekers
            across HireLoop.
          </Text>
          <TouchableOpacity
            style={styles.recruiterButton}
            onPress={() =>
              navigation.navigate('Signup', { role: 'recruiter' })
            }
          >
            <Text style={styles.recruiterButtonText}>Create recruiter account</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerBrandRow}>
            <View style={styles.footerMark}>
              <Text style={styles.footerMarkText}>H</Text>
            </View>
            <Text style={styles.footerBrand}>HireLoop</Text>
          </View>

          <Text style={styles.footerText}>
            Find jobs. Hire talent. One simple loop.
          </Text>

          <View style={styles.footerLinks}>
            <TouchableOpacity onPress={() => navigation.navigate('Jobs')}>
              <Text style={styles.footerLink}>Browse jobs</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('Signup', { role: 'recruiter' })}
            >
              <Text style={styles.footerLink}>For employers</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Log in</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
              <Text style={styles.footerLink}>Create account</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footerDivider} />

          <Text style={styles.footerCopyright}>
            © {new Date().getFullYear()} HireLoop. All rights reserved.
          </Text>
        </View>
        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 52,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '800',
  },
  brandName: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  loginButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  loginText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: 22,
    padding: 22,
    marginBottom: 24,
  },
  heroEyebrow: {
    color: '#D9B26A',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginBottom: 8,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
  },
  heroText: {
    color: '#C9DED2',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
    marginBottom: 16,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
  },
  searchIcon: {
    fontSize: 13,
    marginRight: 7,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    paddingVertical: 8,
  },
  searchButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchButtonText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  seeAll: {
    color: colors.secondaryText,
    fontSize: 11,
    fontWeight: '700',
  },
  categoryRow: {
    marginBottom: 24,
  },
  categoryRowContent: {
    gap: 8,
    paddingRight: 8,
  },
  categoryChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  categoryText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  center: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  loadingText: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 10,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 18,
    marginBottom: 8,
  },
  emptyTitle: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 18,
  },
  retry: {
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  retryText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  jobCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  jobHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  companyLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyLogoText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  jobInfo: {
    flex: 1,
    marginLeft: 11,
  },
  jobTitle: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  company: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 3,
  },
  jobMeta: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 11,
  },
  location: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 5,
  },
  jobBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  salary: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  viewButton: {
    backgroundColor: '#E8EEE7',
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  viewText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  recruiterCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginTop: 14,
  },
  recruiterEyebrow: {
    color: '#8A6D2F',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  recruiterTitle: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 24,
  },
  recruiterText: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 14,
  },
  recruiterButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 13,
  },
  recruiterButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    marginTop: 22,
  },
  footerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  footerMark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerMarkText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
  },
  footerBrand: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  footerText: {
    color: colors.secondaryText,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 8,
  },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginTop: 14,
  },
  footerLink: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  footerDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 16,
    marginBottom: 12,
  },
  footerCopyright: {
    color: colors.secondaryText,
    fontSize: 10,
    textAlign: 'center',
  },
  bottomSpace: {
    height: 26,
  },
});

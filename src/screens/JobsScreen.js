
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import PrimaryButton from '../components/profile/PrimaryButton';
import colors from '../constants/colors';
import {
  EXPERIENCE_LEVELS,
  JOB_TYPES,
  experienceLabel,
  formatSalaryRange,
  jobTypeLabel,
} from '../constants/jobs';
import { apiFetch } from '../lib/api';

function FilterChips({ options, value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.filterRow}
      contentContainerStyle={styles.filterRowContent}
    >
      {options.map((option) => {
        const active = option.value === value;

        return (
          <TouchableOpacity
            key={option.value || 'all'}
            style={[styles.filterChip, active && styles.filterChipActive]}
            onPress={() => onChange(option.value)}
          >
            <Text
              style={[
                styles.filterChipText,
                active && styles.filterChipTextActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export default function JobsScreen({ navigation, route }) {
  const initialSearch = route?.params?.search ?? '';
  const initialCategoryId = route?.params?.categoryId ?? null;
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [appliedSearch, setAppliedSearch] = useState(initialSearch);
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [jobType, setJobType] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [categories, setCategories] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;

    apiFetch('/api/job-categories')
      .then((data) => {
        if (!cancelled) {
          setCategories(data.categories ?? []);
        }
      })
      .catch(() => {
        // Filters still work without the category list.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadJobs = useCallback(
    async (page = 1, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const params = new URLSearchParams();
        if (appliedSearch) params.set('search', appliedSearch);
        if (categoryId) params.set('categoryId', String(categoryId));
        if (jobType) params.set('jobType', jobType);
        if (experienceLevel) {
          params.set('experienceLevel', experienceLevel);
        }
        params.set('page', String(page));
        params.set('limit', '20');

        const data = await apiFetch(`/api/jobs?${params.toString()}`);

        setJobs((previous) =>
          append ? [...previous, ...(data.jobs ?? [])] : data.jobs ?? []
        );
        setPagination(data.pagination ?? null);
        setLoadError('');
      } catch (error) {
        setLoadError(error.message || 'Could not load jobs.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [appliedSearch, categoryId, jobType, experienceLevel]
  );

  useEffect(() => {
    // Refetch from page 1 whenever a filter changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadJobs(1, false);
  }, [loadJobs]);

  const submitSearch = () => {
    setAppliedSearch(searchInput.trim());
  };

  const categoryOptions = [
    { value: null, label: 'All' },
    ...categories.map((category) => ({
      value: category.id,
      label: category.name,
    })),
  ];

  const typeOptions = [
    { value: '', label: 'All' },
    ...JOB_TYPES,
  ];

  const levelOptions = [
    { value: '', label: 'All' },
    ...EXPERIENCE_LEVELS,
  ];

  const hasMore =
    pagination && pagination.page < pagination.totalPages;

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
        <Text style={styles.headerTitle}>Find Jobs</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search jobs or companies..."
          placeholderTextColor="#999"
          value={searchInput}
          onChangeText={setSearchInput}
          onSubmitEditing={submitSearch}
          returnKeyType="search"
        />
        {searchInput ? (
          <TouchableOpacity
            onPress={() => {
              setSearchInput('');
              setAppliedSearch('');
            }}
          >
            <Text style={styles.clearText}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Text style={styles.filterLabel}>Category</Text>
      <FilterChips
        options={categoryOptions}
        value={categoryId}
        onChange={setCategoryId}
      />

      <Text style={styles.filterLabel}>Job Type</Text>
      <FilterChips
        options={typeOptions}
        value={jobType}
        onChange={setJobType}
      />

      <Text style={styles.filterLabel}>Experience</Text>
      <FilterChips
        options={levelOptions}
        value={experienceLevel}
        onChange={setExperienceLevel}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Finding jobs…</Text>
        </View>
      ) : loadError ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{loadError}</Text>
          <PrimaryButton
            label="Try Again"
            onPress={() => loadJobs(1, false)}
            style={styles.retryButton}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.resultCount}>
            {pagination?.total ?? 0} job
            {(pagination?.total ?? 0) === 1 ? '' : 's'} found
          </Text>

          {jobs.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No jobs found</Text>
              <Text style={styles.emptyText}>
                Try a different keyword or clear some filters.
              </Text>
            </View>
          ) : (
            jobs.map((job) => (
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
                  <View style={styles.viewButton}>
                    <Text style={styles.viewText}>View</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}

          {hasMore ? (
            <TouchableOpacity
              style={styles.loadMore}
              onPress={() =>
                loadJobs((pagination?.page ?? 1) + 1, true)
              }
              disabled={loadingMore}
            >
              <Text style={styles.loadMoreText}>
                {loadingMore ? 'Loading…' : 'Load More'}
              </Text>
            </TouchableOpacity>
          ) : null}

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
  searchBox: {
    height: 50,
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    marginHorizontal: 20,
    marginBottom: 14,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.primary,
  },
  clearText: {
    color: colors.secondaryText,
    fontSize: 14,
    paddingHorizontal: 4,
  },
  filterLabel: {
    color: colors.secondaryText,
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 20,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  filterRow: {
    flexGrow: 0,
    marginBottom: 8,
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
    paddingTop: 8,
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
  viewButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 9,
  },
  viewText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: 'bold',
  },
  loadMore: {
    minHeight: 48,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  loadMoreText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  bottomSpace: {
    height: 24,
  },
});

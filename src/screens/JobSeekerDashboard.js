
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import EmailVerifyBanner from '../components/EmailVerifyBanner';
import NotificationsBell from '../components/NotificationsBell';
import colors from '../constants/colors';
import { formatSalaryRange, jobTypeLabel } from '../constants/jobs';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export default function JobSeekerDashboard({ navigation }) {
  const { user, signOut } = useAuth();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [savedJobs, setSavedJobs] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const loadJobs = useCallback(async () => {
    const [jobsResult, savedResult, notificationsResult] =
      await Promise.allSettled([
        apiFetch('/api/jobs?limit=3'),
        apiFetch('/api/saved-jobs/ids'),
        apiFetch('/api/notifications'),
      ]);

    if (jobsResult.status === 'fulfilled') {
      setJobs(jobsResult.value.jobs ?? []);
    }

    if (savedResult.status === 'fulfilled') {
      setSavedJobs(savedResult.value.jobIds ?? []);
    }

    if (notificationsResult.status === 'fulfilled') {
      setUnreadCount(notificationsResult.value.unreadCount ?? 0);
    }

    setJobsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadJobs();
    }, [loadJobs])
  );

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          const { error } = await signOut();
          if (error) {
            Alert.alert('Logout Failed', error.message || 'Please try again.');
          }
        },
      },
    ]);
  };

  const openJobs = (searchTerm = '') => {
    navigation.navigate('Jobs', { search: searchTerm });
  };

  const toggleSave = async (jobId) => {
    const isSaved = savedJobs.includes(jobId);

    try {
      await apiFetch(`/api/saved-jobs/${jobId}`, {
        method: isSaved ? 'DELETE' : 'POST',
      });

      setSavedJobs((previous) =>
        isSaved
          ? previous.filter((item) => item !== jobId)
          : [...previous, jobId]
      );
    } catch (error) {
      Alert.alert('Could Not Save Job', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={colors.background}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>HireLoop</Text>
            <Text style={styles.greeting}>
              Hello, {firstName || 'Job Seeker'} 👋
            </Text>
          </View>

          <View style={styles.headerActions}>
            <NotificationsBell
              count={unreadCount}
              onPress={() => navigation.navigate('Notifications')}
            />
            <TouchableOpacity style={styles.profile} onPress={handleLogout}>
              <Text style={styles.profileText}>👤</Text>
            </TouchableOpacity>
          </View>
        </View>

        {user && !user.emailVerified ? (
          <EmailVerifyBanner
            onPress={() =>
              navigation.navigate('VerifyEmail', {
                email: user.email,
                autoSent: false,
                fromApp: true,
              })
            }
          />
        ) : null}

        {/* Welcome Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>
            Find Your Dream Job
          </Text>

          <Text style={styles.bannerSubtitle}>
            Discover opportunities that match your skills and passion.
          </Text>

          <Text style={styles.bannerEmoji}>🚀</Text>
        </View>

        {/* Search */}
        <Text style={styles.sectionTitle}>Explore Jobs</Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search jobs or companies..."
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => openJobs(search.trim())}
            returnKeyType="search"
          />

          <TouchableOpacity onPress={() => openJobs(search.trim())}>
            <Text style={styles.searchAction}>Go</Text>
          </TouchableOpacity>
        </View>

        {/* Categories */}
        <Text style={styles.sectionTitle}>Popular Categories</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categories}
        >
          {[
            ['💻', 'Development'],
            ['🎨', 'Design'],
            ['📊', 'Marketing'],
            ['📱', 'Mobile'],
          ].map(([icon, title]) => (
            <TouchableOpacity
              key={title}
              style={styles.category}
              onPress={() =>
                openJobs(title === 'Development' ? 'Developer' : title)
              }
            >
              <Text style={styles.categoryIcon}>{icon}</Text>
              <Text style={styles.categoryText}>{title}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Recommended Jobs */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Recommended Jobs
          </Text>

          <TouchableOpacity onPress={() => openJobs('')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>

        {jobsLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.jobsLoader} />
        ) : jobs.length === 0 ? (
          <Text style={styles.emptyText}>
            No jobs posted yet. Check back soon.
          </Text>
        ) : (
          jobs.map((job) => (
            <TouchableOpacity
              key={job.id}
              style={styles.jobCard}
              onPress={() =>
                navigation.navigate('JobDetail', { jobId: job.id })
              }
            >
              <View style={styles.jobTop}>
                <View style={styles.companyLogo}>
                  <Text style={styles.companyLogoText}>
                    {(job.companyName || 'H').charAt(0).toUpperCase()}
                  </Text>
                </View>

                <View style={styles.jobInfo}>
                  <Text style={styles.jobTitle}>{job.title}</Text>
                  <Text style={styles.company}>{job.companyName}</Text>
                </View>

                <TouchableOpacity onPress={() => toggleSave(job.id)}>
                  <Text style={styles.saveIcon}>
                    {savedJobs.includes(job.id) ? '❤️' : '♡'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.location}>
                📍 {job.location || 'Location not specified'}
              </Text>

              <View style={styles.jobBottom}>
                <View style={styles.jobTags}>
                  <Text style={styles.tag}>{jobTypeLabel(job.jobType)}</Text>
                  <Text style={styles.salary}>
                    {formatSalaryRange(job.salaryMin, job.salaryMax)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() =>
                    navigation.navigate('JobDetail', { jobId: job.id })
                  }
                >
                  <Text style={styles.applyText}>View</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}

        <Text style={styles.footer}>
          {"You're one step closer to your dream career."}
        </Text>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        {[
          ['Home', '🏠'],
          ['Saved', '❤️'],
          ['Applications', '📋'],
          ['Profile', '👤'],
        ].map(([title, icon]) => (
          <TouchableOpacity
            key={title}
            style={styles.navItem}
            onPress={() => {
              if (title === 'Profile') {
                navigation.navigate('Profile');
                return;
              }

              setActiveTab(title);

              if (title === 'Applications') {
                navigation.navigate('Applications');
              } else if (title === 'Saved') {
                navigation.navigate('SavedJobs');
              }
            }}
          >
            <Text style={styles.navIcon}>{icon}</Text>

            <Text
              style={[
                styles.navText,
                activeTab === title && styles.activeNavText,
              ]}
            >
              {title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    padding: 22,
    paddingBottom: 30,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 35,
    marginBottom: 25,
  },

  brand: {
    fontSize: 27,
    fontWeight: 'bold',
    color: colors.primary,
  },

  greeting: {
    color: colors.secondaryText,
    marginTop: 5,
    fontSize: 13,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  profile: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#E4EADF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  profileText: {
    fontSize: 23,
  },

  banner: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 22,
    minHeight: 165,
    justifyContent: 'center',
    marginBottom: 28,
  },

  bannerTitle: {
    color: colors.white,
    fontSize: 23,
    fontWeight: 'bold',
    width: '75%',
  },

  bannerSubtitle: {
    color: '#D8E0D8',
    fontSize: 12,
    marginTop: 10,
    lineHeight: 19,
    width: '80%',
  },

  bannerEmoji: {
    position: 'absolute',
    right: 15,
    bottom: 18,
    fontSize: 42,
  },

  sectionTitle: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 14,
  },

  searchBox: {
    height: 53,
    backgroundColor: colors.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 27,
  },

  searchIcon: {
    fontSize: 17,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.primary,
  },

  searchAction: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
    paddingLeft: 10,
  },

  jobsLoader: {
    marginVertical: 24,
  },

  categories: {
    marginBottom: 27,
  },

  category: {
    backgroundColor: colors.white,
    padding: 15,
    borderRadius: 14,
    marginRight: 12,
    alignItems: 'center',
    minWidth: 90,
    borderWidth: 1,
    borderColor: colors.border,
  },

  categoryIcon: {
    fontSize: 25,
    marginBottom: 8,
  },

  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  seeAll: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },

  jobCard: {
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },

  jobTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  companyLogo: {
    width: 48,
    height: 48,
    backgroundColor: '#EEF1E9',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },

  companyLogoText: {
    fontSize: 23,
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
    marginTop: 5,
  },

  saveIcon: {
    fontSize: 23,
  },

  location: {
    fontSize: 11,
    color: colors.secondaryText,
    marginTop: 16,
  },

  jobBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 17,
  },

  jobTags: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },

  tag: {
    color: colors.primary,
    backgroundColor: '#E8EEE7',
    padding: 7,
    borderRadius: 7,
    fontSize: 10,
  },

  salary: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '600',
  },

  applyButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 9,
  },

  applyText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: 'bold',
  },

  emptyText: {
    color: colors.secondaryText,
    textAlign: 'center',
    padding: 25,
  },

  footer: {
    textAlign: 'center',
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 15,
    marginBottom: 10,
  },

  bottomNav: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    justifyContent: 'space-around',
  },

  navItem: {
    alignItems: 'center',
    flex: 1,
  },

  navIcon: {
    fontSize: 19,
  },

  navText: {
    fontSize: 10,
    color: colors.secondaryText,
    marginTop: 5,
  },

  activeNavText: {
    color: colors.primary,
    fontWeight: 'bold',
  },
});

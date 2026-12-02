
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import EmailVerifyBanner from '../components/EmailVerifyBanner';
import NotificationsBell from '../components/NotificationsBell';
import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

const COMPANY_STATUS = {
  pending: { text: '● Pending Verification', color: '#C58A2B' },
  approved: { text: '● Approved', color: '#2F6B4F' },
  rejected: { text: '● Rejected', color: '#A33A32' },
};

export default function RecruiterDashboard({ navigation }) {
  const { user, signOut } = useAuth();
  const [company, setCompany] = useState(null);
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const firstName = user?.name?.trim().split(/\s+/)[0];

  const loadDashboard = useCallback(async () => {
    const [companyResult, applicationsResult, jobsResult, notificationsResult] =
      await Promise.allSettled([
        apiFetch('/api/companies/me'),
        apiFetch('/api/recruiter/applications'),
        apiFetch('/api/recruiter/jobs'),
        apiFetch('/api/notifications'),
      ]);

    if (companyResult.status === 'fulfilled') {
      setCompany(companyResult.value.company ?? null);
    }

    if (applicationsResult.status === 'fulfilled') {
      setApplications(applicationsResult.value.applications ?? []);
    }

    if (jobsResult.status === 'fulfilled') {
      setJobs(jobsResult.value.jobs ?? []);
    }

    if (notificationsResult.status === 'fulfilled') {
      setUnreadCount(notificationsResult.value.unreadCount ?? 0);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const companyStatus = company
    ? COMPANY_STATUS[company.approvalStatus]
    : { text: '● Not set up yet', color: colors.secondaryText };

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

  const countByStatus = (status) =>
    applications.filter((application) => application.status === status).length;

  const stats = [
    {
      title: 'Active Jobs',
      value: String(
        jobs.filter((job) => job.status === 'published').length
      ).padStart(2, '0'),
      icon: '💼',
    },
    {
      title: 'Total Applicants',
      value: String(applications.length).padStart(2, '0'),
      icon: '👥',
    },
    {
      title: 'Shortlisted',
      value: String(countByStatus('shortlisted')).padStart(2, '0'),
      icon: '⭐',
    },
    {
      title: 'Interviews',
      value: String(countByStatus('interview')).padStart(2, '0'),
      icon: '📅',
    },
  ];

  const recentApplicants = applications.slice(0, 3);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              Good morning{firstName ? `, ${firstName}` : ''} 👋
            </Text>
            <Text style={styles.title}>Recruiter Dashboard</Text>
          </View>

          <View style={styles.headerActions}>
            <NotificationsBell
              count={unreadCount}
              onPress={() => navigation.navigate('Notifications')}
            />
            <TouchableOpacity style={styles.avatar} onPress={handleLogout}>
              <Text style={styles.avatarText}>
                {(firstName || 'R').charAt(0).toUpperCase()}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {user && !user.emailVerified ? (
          <View style={styles.bannerWrap}>
            <EmailVerifyBanner
              onPress={() =>
                navigation.navigate('VerifyEmail', {
                  email: user.email,
                  autoSent: false,
                  fromApp: true,
                })
              }
            />
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.companyCard}
          onPress={() => navigation.navigate('Profile')}
        >
          <View style={styles.companyIcon}>
            <Text style={styles.companyIconText}>
              {(company?.name || 'H').charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>
              {company?.name || 'Set up your company'}
            </Text>
            <Text style={[styles.companyStatus, { color: companyStatus.color }]}>
              {companyStatus.text}
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.period}>This Month</Text>
        </View>

        <View style={styles.statsGrid}>
          {stats.map((item, index) => (
            <View key={index} style={styles.statCard}>
              <Text style={styles.statIcon}>{item.icon}</Text>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statTitle}>{item.title}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.primaryAction}
            onPress={() => navigation.navigate('JobForm')}
          >
            <Text style={styles.actionIcon}>＋</Text>
            <View>
              <Text style={styles.primaryActionTitle}>Post a New Job</Text>
              <Text style={styles.primaryActionSubtitle}>
                Find your next great employee
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.secondaryAction}
              onPress={() => navigation.navigate('RecruiterApplications')}
            >
              <Text style={styles.secondaryIcon}>👥</Text>
              <Text style={styles.secondaryTitle}>Applicants</Text>
              <Text style={styles.secondarySubtitle}>Review candidates</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryAction}
              onPress={() => navigation.navigate('RecruiterJobs')}
            >
              <Text style={styles.secondaryIcon}>📋</Text>
              <Text style={styles.secondaryTitle}>Manage Jobs</Text>
              <Text style={styles.secondarySubtitle}>Edit your listings</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Applicants</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('RecruiterApplications')}
          >
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {recentApplicants.length === 0 ? (
          <Text style={styles.emptyText}>
            No applications yet. Share your job posts to get applicants.
          </Text>
        ) : (
          recentApplicants.map((application) => (
            <TouchableOpacity
              key={application.id}
              style={styles.applicantCard}
              onPress={() =>
                navigation.navigate('ApplicantDetail', {
                  applicationId: application.id,
                })
              }
            >
              <View style={styles.personAvatar}>
                <Text style={styles.personAvatarText}>
                  {(application.seekerName || 'A').charAt(0)}
                </Text>
              </View>

              <View style={styles.personInfo}>
                <Text style={styles.personName}>
                  {application.seekerName}
                </Text>
                <Text style={styles.personRole}>{application.jobTitle}</Text>
              </View>

              <Text style={styles.time}>
                {String(application.createdAt).slice(0, 10)}
              </Text>
            </TouchableOpacity>
          ))
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}>
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={styles.navActive}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate('RecruiterJobs')}
        >
          <Text style={styles.navIcon}>▤</Text>
          <Text style={styles.navText}>Jobs</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate('RecruiterApplications')}
        >
          <Text style={styles.navIcon}>♙</Text>
          <Text style={styles.navText}>Applicants</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => navigation.navigate('Profile')}
        >
          <Text style={styles.navIcon}>○</Text>
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    color: colors.secondaryText,
    fontSize: 14,
  },
  title: {
    color: colors.primary,
    fontSize: 23,
    fontWeight: '800',
    marginTop: 5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerWrap: {
    marginHorizontal: 22,
  },
  avatar: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 19,
    fontWeight: 'bold',
  },
  companyCard: {
    marginHorizontal: 22,
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  companyIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyIconText: {
    color: colors.white,
    fontSize: 22,
    fontWeight: 'bold',
  },
  companyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  companyName: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  companyStatus: {
    color: '#C58A2B',
    fontSize: 12,
    marginTop: 5,
  },
  arrow: {
    color: colors.secondaryText,
    fontSize: 27,
  },
  sectionHeader: {
    marginHorizontal: 22,
    marginTop: 27,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  period: {
    color: colors.secondaryText,
    fontSize: 12,
  },
  statsGrid: {
    marginHorizontal: 22,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  statIcon: {
    fontSize: 22,
  },
  statValue: {
    color: colors.primary,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 12,
  },
  statTitle: {
    color: colors.secondaryText,
    fontSize: 12,
    marginTop: 4,
  },
  actionsContainer: {
    marginHorizontal: 22,
  },
  primaryAction: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIcon: {
    color: colors.white,
    fontSize: 30,
    marginRight: 15,
  },
  primaryActionTitle: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  primaryActionSubtitle: {
    color: '#D4DED8',
    fontSize: 11,
    marginTop: 5,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  secondaryAction: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 15,
  },
  secondaryIcon: {
    fontSize: 22,
  },
  secondaryTitle: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
    marginTop: 12,
  },
  secondarySubtitle: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 4,
  },
  seeAll: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  applicantCard: {
    marginHorizontal: 22,
    marginBottom: 10,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    lineHeight: 19,
    marginHorizontal: 22,
  },
  personAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#E7EDE8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  personAvatarText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: 'bold',
  },
  personInfo: {
    flex: 1,
    marginLeft: 12,
  },
  personName: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  personRole: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
  time: {
    color: colors.secondaryText,
    fontSize: 10,
  },
  bottomSpace: {
    height: 25,
  },
  bottomNav: {
    height: 68,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIcon: {
    fontSize: 20,
    color: colors.secondaryText,
  },
  navActive: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 4,
  },
  navText: {
    color: colors.secondaryText,
    fontSize: 10,
    marginTop: 4,
  },
});

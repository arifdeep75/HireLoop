
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';

const jobs = [
  {
    id: 1,
    title: 'Frontend Developer',
    company: 'TechNova',
    location: 'Dhaka, Bangladesh',
    salary: '৳25k - ৳40k',
    type: 'Full Time',
    logo: '💻',
  },
  {
    id: 2,
    title: 'UI/UX Designer',
    company: 'Creative Studio',
    location: 'Remote',
    salary: '৳20k - ৳35k',
    type: 'Remote',
    logo: '🎨',
  },
  {
    id: 3,
    title: 'React Native Developer',
    company: 'Appify Ltd.',
    location: 'Dhaka, Bangladesh',
    salary: '৳30k - ৳50k',
    type: 'Full Time',
    logo: '📱',
  },
];

export default function JobSeekerDashboard({ navigation }) {
  const { user, signOut } = useAuth();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [savedJobs, setSavedJobs] = useState([]);

  const firstName = user?.name?.trim().split(/\s+/)[0];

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

  const filteredJobs = jobs.filter((job) =>
    `${job.title} ${job.company}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const toggleSave = (id) => {
    setSavedJobs((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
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

          <TouchableOpacity style={styles.profile} onPress={handleLogout}>
            <Text style={styles.profileText}>👤</Text>
          </TouchableOpacity>
        </View>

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
          />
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
              onPress={() => setSearch(title === 'Development' ? 'Developer' : title)}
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

          <Text style={styles.seeAll}>See all</Text>
        </View>

        {filteredJobs.length === 0 ? (
          <Text style={styles.emptyText}>
            No jobs found. Try another search.
          </Text>
        ) : (
          filteredJobs.map((job) => (
            <View key={job.id} style={styles.jobCard}>
              <View style={styles.jobTop}>
                <View style={styles.companyLogo}>
                  <Text style={styles.companyLogoText}>
                    {job.logo}
                  </Text>
                </View>

                <View style={styles.jobInfo}>
                  <Text style={styles.jobTitle}>{job.title}</Text>
                  <Text style={styles.company}>{job.company}</Text>
                </View>

                <TouchableOpacity
                  onPress={() => toggleSave(job.id)}
                >
                  <Text style={styles.saveIcon}>
                    {savedJobs.includes(job.id) ? '❤️' : '♡'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.location}>
                📍 {job.location}
              </Text>

              <View style={styles.jobBottom}>
                <View style={styles.jobTags}>
                  <Text style={styles.tag}>{job.type}</Text>
                  <Text style={styles.salary}>{job.salary}</Text>
                </View>

                <TouchableOpacity
                  style={styles.applyButton}
                  onPress={() =>
                    alert(`You selected ${job.title}. Application feature coming soon!`)
                  }
                >
                  <Text style={styles.applyText}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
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
                alert('Applications screen coming soon.');
              } else if (title === 'Saved') {
                alert(`You have saved ${savedJobs.length} jobs.`);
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

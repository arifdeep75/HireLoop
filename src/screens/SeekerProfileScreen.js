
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

import colors from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import EducationModal from '../components/profile/EducationModal';
import ExperienceModal from '../components/profile/ExperienceModal';
import FormField from '../components/profile/FormField';
import PrimaryButton from '../components/profile/PrimaryButton';
import SkillsModal from '../components/profile/SkillsModal';

const emptyForm = {
  headline: '',
  bio: '',
  phone: '',
  location: '',
  cvUrl: '',
};

function formatYears(startYear, endYear) {
  if (startYear && endYear) {
    return `${startYear} – ${endYear}`;
  }

  return startYear ? String(startYear) : endYear ? String(endYear) : '';
}

function formatExperienceDates(startDate, endDate, isCurrent) {
  if (isCurrent) {
    return startDate ? `${startDate} – Present` : 'Present';
  }

  if (startDate && endDate) {
    return `${startDate} – ${endDate}`;
  }

  return startDate || endDate || '';
}

function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel ? (
        <TouchableOpacity onPress={onAction}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function SeekerProfileScreen({ navigation }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [educations, setEducations] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [skills, setSkills] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingEducation, setSavingEducation] = useState(false);
  const [savingExperience, setSavingExperience] = useState(false);
  const [savingSkills, setSavingSkills] = useState(false);
  const [creatingSkill, setCreatingSkill] = useState(false);
  const [educationModal, setEducationModal] = useState({
    visible: false,
    item: null,
  });
  const [experienceModal, setExperienceModal] = useState({
    visible: false,
    item: null,
  });
  const [skillsModalVisible, setSkillsModalVisible] = useState(false);

  const applyProfile = useCallback((profile) => {
    setForm({
      headline: profile.headline ?? '',
      bio: profile.bio ?? '',
      phone: profile.phone ?? '',
      location: profile.location ?? '',
      cvUrl: profile.cvUrl ?? '',
    });
    setEducations(profile.educations ?? []);
    setExperiences(profile.experiences ?? []);
    setSkills(profile.skills ?? []);
  }, []);

  const load = useCallback(async () => {
    try {
      const [profileData, skillsData] = await Promise.all([
        apiFetch('/api/profile'),
        apiFetch('/api/skills'),
      ]);

      applyProfile(profileData.profile);
      setAllSkills(skillsData.skills ?? []);
      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load your profile.');
    } finally {
      setLoading(false);
    }
  }, [applyProfile]);

  useEffect(() => {
    // Initial fetch on mount. State updates happen after the await inside load().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const updateForm = (key) => (value) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const saveProfile = async () => {
    setSavingProfile(true);

    try {
      const data = await apiFetch('/api/profile', {
        method: 'PUT',
        body: {
          headline: form.headline,
          bio: form.bio,
          phone: form.phone,
          location: form.location,
          cvUrl: form.cvUrl,
        },
      });

      applyProfile(data.profile);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (error) {
      Alert.alert('Could Not Save Profile', error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const saveEducation = async (educationForm) => {
    if (!educationForm.degree.trim()) {
      Alert.alert('Missing Degree', 'Please enter your degree.');
      return;
    }

    setSavingEducation(true);

    try {
      const body = {
        ...educationForm,
        startYear: educationForm.startYear || null,
        endYear: educationForm.endYear || null,
      };

      if (educationModal.item) {
        await apiFetch(
          `/api/profile/educations/${educationModal.item.id}`,
          { method: 'PUT', body }
        );
      } else {
        await apiFetch('/api/profile/educations', {
          method: 'POST',
          body,
        });
      }

      setEducationModal({ visible: false, item: null });
      await load();
    } catch (error) {
      Alert.alert('Could Not Save Education', error.message);
    } finally {
      setSavingEducation(false);
    }
  };

  const saveExperience = async (experienceForm) => {
    if (!experienceForm.jobTitle.trim()) {
      Alert.alert('Missing Job Title', 'Please enter your job title.');
      return;
    }

    setSavingExperience(true);

    try {
      const body = {
        ...experienceForm,
        startDate: experienceForm.startDate || null,
        endDate: experienceForm.endDate || null,
      };

      if (experienceModal.item) {
        await apiFetch(
          `/api/profile/experiences/${experienceModal.item.id}`,
          { method: 'PUT', body }
        );
      } else {
        await apiFetch('/api/profile/experiences', {
          method: 'POST',
          body,
        });
      }

      setExperienceModal({ visible: false, item: null });
      await load();
    } catch (error) {
      Alert.alert('Could Not Save Experience', error.message);
    } finally {
      setSavingExperience(false);
    }
  };

  const deleteEducation = (education) => {
    Alert.alert('Delete Education', `Delete "${education.degree}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiFetch(`/api/profile/educations/${education.id}`, {
              method: 'DELETE',
            });
            await load();
          } catch (error) {
            Alert.alert('Delete Failed', error.message);
          }
        },
      },
    ]);
  };

  const deleteExperience = (experience) => {
    Alert.alert('Delete Experience', `Delete "${experience.jobTitle}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiFetch(`/api/profile/experiences/${experience.id}`, {
              method: 'DELETE',
            });
            await load();
          } catch (error) {
            Alert.alert('Delete Failed', error.message);
          }
        },
      },
    ]);
  };

  const saveSkills = async (skillIds) => {
    setSavingSkills(true);

    try {
      await apiFetch('/api/profile/skills', {
        method: 'PUT',
        body: { skillIds },
      });
      setSkillsModalVisible(false);
      await load();
    } catch (error) {
      Alert.alert('Could Not Save Skills', error.message);
    } finally {
      setSavingSkills(false);
    }
  };

  const createSkill = async (name) => {
    setCreatingSkill(true);

    try {
      const data = await apiFetch('/api/skills', {
        method: 'POST',
        body: { name },
      });
      const skill = data.skill;

      setAllSkills((previous) => {
        if (previous.some((item) => item.id === skill.id)) {
          return previous;
        }

        return [...previous, skill].sort((a, b) =>
          a.name.localeCompare(b.name)
        );
      });

      return skill;
    } catch (error) {
      Alert.alert('Could Not Add Skill', error.message);
      return null;
    } finally {
      setCreatingSkill(false);
    }
  };

  const initials = (user?.name || 'S').trim().charAt(0).toUpperCase();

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
        <Text style={styles.headerTitle}>My Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading profile…</Text>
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
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.identityCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.identityInfo}>
              <Text style={styles.name}>{user?.name || 'Job Seeker'}</Text>
              <Text style={styles.email}>{user?.email}</Text>
              <View style={styles.roleChip}>
                <Text style={styles.roleText}>Job Seeker</Text>
              </View>
            </View>
          </View>

          <SectionHeader title="About You" />

          <View style={styles.card}>
            <FormField
              label="Headline"
              value={form.headline}
              onChangeText={updateForm('headline')}
              placeholder="e.g. React Native Developer"
              maxLength={160}
            />
            <FormField
              label="Phone"
              value={form.phone}
              onChangeText={updateForm('phone')}
              placeholder="e.g. +8801700000000"
              keyboardType="phone-pad"
              maxLength={32}
            />
            <FormField
              label="Location"
              value={form.location}
              onChangeText={updateForm('location')}
              placeholder="e.g. Dhaka, Bangladesh"
              maxLength={160}
            />
            <FormField
              label="Bio"
              value={form.bio}
              onChangeText={updateForm('bio')}
              placeholder="Tell recruiters about yourself."
              multiline
              maxLength={2000}
            />
            <FormField
              label="CV URL"
              value={form.cvUrl}
              onChangeText={updateForm('cvUrl')}
              placeholder="https://example.com/cv.pdf"
              keyboardType="url"
              autoCapitalize="none"
              maxLength={512}
            />
            <Text style={styles.note}>
              File upload will be added later. For now, paste a public CV
              link.
            </Text>

            <PrimaryButton
              label="Save Profile"
              onPress={saveProfile}
              loading={savingProfile}
            />
          </View>

          <SectionHeader
            title="Education"
            actionLabel="+ Add"
            onAction={() =>
              setEducationModal({ visible: true, item: null })
            }
          />

          {educations.length === 0 ? (
            <Text style={styles.emptyText}>
              No education added yet.
            </Text>
          ) : (
            educations.map((education) => (
              <View key={education.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>
                    {education.degree}
                  </Text>
                  <View style={styles.itemActions}>
                    <TouchableOpacity
                      onPress={() =>
                        setEducationModal({
                          visible: true,
                          item: education,
                        })
                      }
                    >
                      <Text style={styles.editText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => deleteEducation(education)}
                    >
                      <Text style={styles.deleteText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {education.institution ? (
                  <Text style={styles.itemSubtitle}>
                    {education.institution}
                  </Text>
                ) : null}

                <Text style={styles.itemMeta}>
                  {[
                    education.fieldOfStudy,
                    formatYears(education.startYear, education.endYear),
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>
            ))
          )}

          <SectionHeader
            title="Experience"
            actionLabel="+ Add"
            onAction={() =>
              setExperienceModal({ visible: true, item: null })
            }
          />

          {experiences.length === 0 ? (
            <Text style={styles.emptyText}>
              No work experience added yet.
            </Text>
          ) : (
            experiences.map((experience) => (
              <View key={experience.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>
                    {experience.jobTitle}
                  </Text>
                  <View style={styles.itemActions}>
                    <TouchableOpacity
                      onPress={() =>
                        setExperienceModal({
                          visible: true,
                          item: experience,
                        })
                      }
                    >
                      <Text style={styles.editText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => deleteExperience(experience)}
                    >
                      <Text style={styles.deleteText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {experience.companyName ? (
                  <Text style={styles.itemSubtitle}>
                    {experience.companyName}
                  </Text>
                ) : null}

                <Text style={styles.itemMeta}>
                  {[
                    experience.location,
                    formatExperienceDates(
                      experience.startDate,
                      experience.endDate,
                      experience.isCurrent
                    ),
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>
            ))
          )}

          <SectionHeader
            title="Skills"
            actionLabel="Manage"
            onAction={() => setSkillsModalVisible(true)}
          />

          {skills.length === 0 ? (
            <Text style={styles.emptyText}>
              No skills added yet. Tap Manage to choose your skills.
            </Text>
          ) : (
            <View style={styles.chips}>
              {skills.map((skill) => (
                <View key={skill.id} style={styles.chip}>
                  <Text style={styles.chipText}>{skill.name}</Text>
                </View>
              ))}
            </View>
          )}

          <SectionHeader title="Membership" />

          <TouchableOpacity
            style={styles.plansCard}
            onPress={() => navigation.navigate('Plans')}
            activeOpacity={0.8}
          >
            <View style={styles.plansIcon}>
              <Text style={styles.plansIconText}>★</Text>
            </View>
            <View style={styles.plansInfo}>
              <Text style={styles.plansTitle}>Plans & Billing</Text>
              <Text style={styles.plansSubtitle}>
                View your plan, upgrade, or manage payments.
              </Text>
            </View>
            <Text style={styles.plansChevron}>›</Text>
          </TouchableOpacity>

          <View style={styles.bottomSpace} />
        </ScrollView>
      )}

      {educationModal.visible ? (
        <EducationModal
          visible
          initial={educationModal.item}
          saving={savingEducation}
          onClose={() =>
            setEducationModal({ visible: false, item: null })
          }
          onSave={saveEducation}
        />
      ) : null}

      {experienceModal.visible ? (
        <ExperienceModal
          visible
          initial={experienceModal.item}
          saving={savingExperience}
          onClose={() =>
            setExperienceModal({ visible: false, item: null })
          }
          onSave={saveExperience}
        />
      ) : null}

      {skillsModalVisible ? (
        <SkillsModal
          visible
          allSkills={allSkills}
          selectedIds={skills.map((skill) => skill.id)}
          saving={savingSkills}
          creating={creatingSkill}
          onClose={() => setSkillsModalVisible(false)}
          onSave={saveSkills}
          onCreateSkill={createSkill}
        />
      ) : null}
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
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 18,
    marginBottom: 8,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '800',
  },
  identityInfo: {
    flex: 1,
    marginLeft: 14,
  },
  name: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '800',
  },
  email: {
    color: '#D4DED8',
    fontSize: 12,
    marginTop: 4,
  },
  roleChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    marginTop: 9,
  },
  roleText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionAction: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  card: {
    backgroundColor: colors.background,
  },
  note: {
    color: colors.secondaryText,
    fontSize: 10,
    lineHeight: 16,
    marginTop: -4,
    marginBottom: 16,
  },
  itemCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  itemTitle: {
    flex: 1,
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
    paddingRight: 10,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  editText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  deleteText: {
    color: '#A33A32',
    fontSize: 11,
    fontWeight: '700',
  },
  itemSubtitle: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  itemMeta: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 6,
    lineHeight: 16,
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 16,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#E8EEE7',
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  chipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  plansCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  plansIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E8EEE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plansIconText: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  plansInfo: {
    flex: 1,
    marginLeft: 12,
  },
  plansTitle: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  plansSubtitle: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 3,
  },
  plansChevron: {
    color: colors.secondaryText,
    fontSize: 22,
    marginLeft: 8,
  },
  bottomSpace: {
    height: 24,
  },
});

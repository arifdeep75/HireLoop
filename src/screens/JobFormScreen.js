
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

import CategoryModal from '../components/jobs/CategoryModal';
import FormField from '../components/profile/FormField';
import PrimaryButton from '../components/profile/PrimaryButton';
import SkillsModal from '../components/profile/SkillsModal';
import colors from '../constants/colors';
import { EXPERIENCE_LEVELS, JOB_TYPES } from '../constants/jobs';
import { apiFetch } from '../lib/api';

const emptyForm = {
  title: '',
  categoryId: null,
  location: '',
  jobType: 'full_time',
  experienceLevel: '',
  salaryMin: '',
  salaryMax: '',
  deadline: '',
  description: '',
  skillIds: [],
};

function OptionChips({ options, value, onChange }) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const active = option.value === value;

        return (
          <TouchableOpacity
            key={option.value || 'any'}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(option.value)}
          >
            <Text
              style={[styles.chipText, active && styles.chipTextActive]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function JobFormScreen({ navigation, route }) {
  const jobId = route?.params?.jobId ?? null;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [company, setCompany] = useState(null);
  const [categories, setCategories] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [skillsModalVisible, setSkillsModalVisible] = useState(false);

  const load = useCallback(async () => {
    try {
      const requests = [
        apiFetch('/api/job-categories'),
        apiFetch('/api/skills'),
        apiFetch('/api/recruiter/jobs'),
      ];

      if (jobId) {
        requests.push(apiFetch(`/api/recruiter/jobs/${jobId}`));
      }

      const [categoriesData, skillsData, jobsData, jobData] =
        await Promise.all(requests);

      setCompany(jobsData.company ?? null);
      setCategories(categoriesData.categories ?? []);
      setAllSkills(skillsData.skills ?? []);

      if (jobData?.job) {
        const job = jobData.job;

        setForm({
          title: job.title ?? '',
          categoryId: job.categoryId ?? null,
          location: job.location ?? '',
          jobType: job.jobType ?? 'full_time',
          experienceLevel: job.experienceLevel ?? '',
          salaryMin: job.salaryMin != null ? String(job.salaryMin) : '',
          salaryMax: job.salaryMax != null ? String(job.salaryMax) : '',
          deadline: job.deadline ?? '',
          description: job.description ?? '',
          skillIds: job.skills?.map((skill) => skill.id) ?? [],
        });
      }

      setLoadError('');
    } catch (error) {
      setLoadError(error.message || 'Could not load the job form.');
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    // Initial fetch on mount. State updates happen after the await inside load().
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const update = (key) => (value) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const selectedCategory = categories.find(
    (category) => category.id === form.categoryId
  );
  const selectedSkills = allSkills.filter((skill) =>
    form.skillIds.includes(skill.id)
  );

  const save = async () => {
    if (!form.title.trim()) {
      Alert.alert('Missing Job Title', 'Please enter a job title.');
      return;
    }

    if (!form.categoryId) {
      Alert.alert('Missing Category', 'Please choose a job category.');
      return;
    }

    setSaving(true);

    try {
      const body = {
        ...form,
        salaryMin: form.salaryMin || null,
        salaryMax: form.salaryMax || null,
        deadline: form.deadline || null,
        experienceLevel: form.experienceLevel || null,
      };

      if (jobId) {
        await apiFetch(`/api/recruiter/jobs/${jobId}`, {
          method: 'PUT',
          body,
        });
      } else {
        await apiFetch('/api/recruiter/jobs', { method: 'POST', body });
      }

      Alert.alert(
        'Saved',
        jobId
          ? 'Your job has been updated.'
          : 'Your job has been published.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Could Not Save Job', error.message);
    } finally {
      setSaving(false);
    }
  };

  const approved = company?.approvalStatus === 'approved';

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
        <Text style={styles.headerTitle}>
          {jobId ? 'Edit Job' : 'Post a Job'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.loadingText}>Loading job form…</Text>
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
      ) : !approved ? (
        <View style={styles.center}>
          <Text style={styles.gateTitle}>Company approval required</Text>
          <Text style={styles.gateText}>
            {company
              ? 'Your company must be approved by an admin before you can post or edit jobs.'
              : 'Create your company profile first. An admin must approve it before you can post jobs.'}
          </Text>
          <PrimaryButton
            label="Open Company Profile"
            onPress={() => navigation.navigate('Profile')}
            style={styles.retryButton}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <FormField
            label="Job Title *"
            value={form.title}
            onChangeText={update('title')}
            placeholder="e.g. Senior React Native Developer"
            maxLength={200}
          />

          <Text style={styles.fieldLabel}>Category *</Text>
          <TouchableOpacity
            style={styles.pickerRow}
            onPress={() => setCategoryModalVisible(true)}
          >
            <Text
              style={[
                styles.pickerValue,
                !selectedCategory && styles.pickerPlaceholder,
              ]}
            >
              {selectedCategory?.name ?? 'Choose a category'}
            </Text>
            <Text style={styles.pickerArrow}>›</Text>
          </TouchableOpacity>

          <FormField
            label="Location"
            value={form.location}
            onChangeText={update('location')}
            placeholder="e.g. Dhaka, Bangladesh or Remote"
            maxLength={160}
          />

          <Text style={styles.fieldLabel}>Job Type</Text>
          <OptionChips
            options={JOB_TYPES}
            value={form.jobType}
            onChange={update('jobType')}
          />

          <Text style={styles.fieldLabel}>Experience Level</Text>
          <OptionChips
            options={[{ value: '', label: 'Any' }, ...EXPERIENCE_LEVELS]}
            value={form.experienceLevel}
            onChange={update('experienceLevel')}
          />

          <FormField
            label="Minimum Salary (BDT)"
            value={form.salaryMin}
            onChangeText={update('salaryMin')}
            placeholder="e.g. 80000"
            keyboardType="number-pad"
            maxLength={9}
          />

          <FormField
            label="Maximum Salary (BDT)"
            value={form.salaryMax}
            onChangeText={update('salaryMax')}
            placeholder="e.g. 120000"
            keyboardType="number-pad"
            maxLength={9}
          />

          <FormField
            label="Application Deadline"
            value={form.deadline}
            onChangeText={update('deadline')}
            placeholder="YYYY-MM-DD"
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            maxLength={10}
          />

          <FormField
            label="Description"
            value={form.description}
            onChangeText={update('description')}
            placeholder="Describe the role, responsibilities and requirements."
            multiline
            maxLength={5000}
          />

          <Text style={styles.fieldLabel}>Skills</Text>

          {selectedSkills.length === 0 ? (
            <Text style={styles.skillHint}>No skills selected yet.</Text>
          ) : (
            <View style={styles.chips}>
              {selectedSkills.map((skill) => (
                <View key={skill.id} style={styles.skillChip}>
                  <Text style={styles.skillChipText}>{skill.name}</Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={styles.chooseSkills}
            onPress={() => setSkillsModalVisible(true)}
          >
            <Text style={styles.chooseSkillsText}>Choose Skills</Text>
          </TouchableOpacity>

          <PrimaryButton
            label={jobId ? 'Save Changes' : 'Publish Job'}
            onPress={save}
            loading={saving}
            style={styles.saveButton}
          />

          <View style={styles.bottomSpace} />
        </ScrollView>
      )}

      {categoryModalVisible ? (
        <CategoryModal
          visible
          categories={categories}
          selectedId={form.categoryId}
          onSelect={(category) => {
            setForm((previous) => ({
              ...previous,
              categoryId: category.id,
            }));
            setCategoryModalVisible(false);
          }}
          onClose={() => setCategoryModalVisible(false)}
        />
      ) : null}

      {skillsModalVisible ? (
        <SkillsModal
          visible
          title="Job Skills"
          allSkills={allSkills}
          selectedIds={form.skillIds}
          saving={false}
          allowCreate={false}
          saveLabel="Done"
          onClose={() => setSkillsModalVisible(false)}
          onSave={(skillIds) => {
            setForm((previous) => ({ ...previous, skillIds }));
            setSkillsModalVisible(false);
          }}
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
  gateTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  gateText: {
    color: colors.secondaryText,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
  retryButton: {
    marginTop: 18,
    minWidth: 190,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  fieldLabel: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
  },
  pickerRow: {
    minHeight: 48,
    backgroundColor: colors.white,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  pickerValue: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  pickerPlaceholder: {
    color: '#999',
    fontWeight: '400',
  },
  pickerArrow: {
    color: colors.secondaryText,
    fontSize: 20,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    backgroundColor: colors.white,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextActive: {
    color: colors.white,
  },
  skillHint: {
    color: colors.secondaryText,
    fontSize: 11,
    marginBottom: 10,
  },
  skillChip: {
    backgroundColor: '#E8EEE7',
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  skillChipText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  chooseSkills: {
    minHeight: 46,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 20,
  },
  chooseSkillsText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  saveButton: {
    marginTop: 4,
  },
  bottomSpace: {
    height: 24,
  },
});

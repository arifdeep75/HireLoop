
import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import colors from '../../constants/colors';
import FormField from './FormField';
import ModalSheet from './ModalSheet';
import PrimaryButton from './PrimaryButton';

export default function ExperienceModal({
  visible,
  initial,
  saving,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(() => ({
    jobTitle: initial?.jobTitle ?? '',
    companyName: initial?.companyName ?? '',
    location: initial?.location ?? '',
    startDate: initial?.startDate ?? '',
    endDate: initial?.endDate ?? '',
    isCurrent: Boolean(initial?.isCurrent),
    description: initial?.description ?? '',
  }));

  const update = (key) => (value) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const toggleCurrent = (value) => {
    setForm((previous) => ({
      ...previous,
      isCurrent: value,
      endDate: value ? '' : previous.endDate,
    }));
  };

  return (
    <ModalSheet
      visible={visible}
      title={initial ? 'Edit Experience' : 'Add Experience'}
      onClose={onClose}
      footer={
        <PrimaryButton
          label={initial ? 'Save Changes' : 'Add Experience'}
          onPress={() => onSave(form)}
          loading={saving}
        />
      }
    >
      <FormField
        label="Job Title *"
        value={form.jobTitle}
        onChangeText={update('jobTitle')}
        placeholder="e.g. React Native Developer"
        maxLength={160}
      />
      <FormField
        label="Company"
        value={form.companyName}
        onChangeText={update('companyName')}
        placeholder="e.g. TechNova"
        maxLength={200}
      />
      <FormField
        label="Location"
        value={form.location}
        onChangeText={update('location')}
        placeholder="e.g. Dhaka, Bangladesh"
        maxLength={160}
      />

      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Text style={styles.switchTitle}>I currently work here</Text>
          <Text style={styles.switchHint}>
            End date will be cleared when this is on.
          </Text>
        </View>
        <Switch
          value={form.isCurrent}
          onValueChange={toggleCurrent}
          trackColor={{ false: '#D8D8CF', true: colors.primary }}
          thumbColor={colors.white}
        />
      </View>

      <FormField
        label="Start Date"
        value={form.startDate}
        onChangeText={update('startDate')}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        autoCapitalize="none"
        maxLength={10}
      />

      {form.isCurrent ? null : (
        <FormField
          label="End Date"
          value={form.endDate}
          onChangeText={update('endDate')}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
          maxLength={10}
        />
      )}

      <FormField
        label="Description"
        value={form.description}
        onChangeText={update('description')}
        placeholder="What did you work on?"
        multiline
        maxLength={2000}
      />
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 13,
    marginBottom: 14,
  },
  switchText: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  switchHint: {
    color: colors.secondaryText,
    fontSize: 11,
    marginTop: 4,
  },
});

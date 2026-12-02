
import React, { useState } from 'react';

import FormField from './FormField';
import ModalSheet from './ModalSheet';
import PrimaryButton from './PrimaryButton';

export default function EducationModal({
  visible,
  initial,
  saving,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(() => ({
    degree: initial?.degree ?? '',
    institution: initial?.institution ?? '',
    fieldOfStudy: initial?.fieldOfStudy ?? '',
    startYear: initial?.startYear ? String(initial.startYear) : '',
    endYear: initial?.endYear ? String(initial.endYear) : '',
  }));

  const update = (key) => (value) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  return (
    <ModalSheet
      visible={visible}
      title={initial ? 'Edit Education' : 'Add Education'}
      onClose={onClose}
      footer={
        <PrimaryButton
          label={initial ? 'Save Changes' : 'Add Education'}
          onPress={() => onSave(form)}
          loading={saving}
        />
      }
    >
      <FormField
        label="Degree *"
        value={form.degree}
        onChangeText={update('degree')}
        placeholder="e.g. BSc in Computer Science"
        maxLength={160}
      />
      <FormField
        label="Institution"
        value={form.institution}
        onChangeText={update('institution')}
        placeholder="e.g. University of Dhaka"
        maxLength={200}
      />
      <FormField
        label="Field of Study"
        value={form.fieldOfStudy}
        onChangeText={update('fieldOfStudy')}
        placeholder="e.g. Computer Science"
        maxLength={160}
      />
      <FormField
        label="Start Year"
        value={form.startYear}
        onChangeText={update('startYear')}
        placeholder="e.g. 2018"
        keyboardType="number-pad"
        maxLength={4}
      />
      <FormField
        label="End Year"
        value={form.endYear}
        onChangeText={update('endYear')}
        placeholder="e.g. 2022"
        keyboardType="number-pad"
        maxLength={4}
      />
    </ModalSheet>
  );
}

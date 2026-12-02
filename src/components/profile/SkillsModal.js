
import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../../constants/colors';
import ModalSheet from './ModalSheet';
import PrimaryButton from './PrimaryButton';

export default function SkillsModal({
  visible,
  allSkills,
  selectedIds,
  saving,
  creating,
  onClose,
  onSave,
  onCreateSkill,
}) {
  const [selected, setSelected] = useState(selectedIds);
  const [newSkillName, setNewSkillName] = useState('');

  const toggle = (skillId) => {
    setSelected((previous) =>
      previous.includes(skillId)
        ? previous.filter((id) => id !== skillId)
        : [...previous, skillId]
    );
  };

  const handleAddSkill = async () => {
    const name = newSkillName.trim();

    if (!name || creating) {
      return;
    }

    const skill = await onCreateSkill(name);

    if (skill) {
      setSelected((previous) =>
        previous.includes(skill.id) ? previous : [...previous, skill.id]
      );
      setNewSkillName('');
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title="Manage Skills"
      onClose={onClose}
      footer={
        <PrimaryButton
          label="Save Skills"
          onPress={() => onSave(selected)}
          loading={saving}
        />
      }
    >
      <View style={styles.addRow}>
        <TextInput
          style={styles.addInput}
          value={newSkillName}
          onChangeText={setNewSkillName}
          placeholder="Add a new skill"
          placeholderTextColor="#999"
          maxLength={100}
          returnKeyType="done"
          onSubmitEditing={handleAddSkill}
        />
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddSkill}
          disabled={creating}
        >
          {creating ? (
            <ActivityIndicator color={colors.white} size="small" />
          ) : (
            <Text style={styles.addButtonText}>Add</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>Tap a skill to select or remove it.</Text>

      {allSkills.length === 0 ? (
        <Text style={styles.emptyText}>
          No skills in the list yet. Add one above.
        </Text>
      ) : (
        allSkills.map((skill) => {
          const isSelected = selected.includes(skill.id);

          return (
            <TouchableOpacity
              key={skill.id}
              style={[
                styles.skillRow,
                isSelected && styles.skillRowSelected,
              ]}
              onPress={() => toggle(skill.id)}
            >
              <Text
                style={[
                  styles.skillName,
                  isSelected && styles.skillNameSelected,
                ]}
              >
                {skill.name}
              </Text>
              <Text style={styles.check}>{isSelected ? '✓' : ''}</Text>
            </TouchableOpacity>
          );
        })
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  addInput: {
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.white,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    fontSize: 13,
    color: colors.primary,
    marginRight: 9,
  },
  addButton: {
    height: 48,
    minWidth: 66,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  hint: {
    color: colors.secondaryText,
    fontSize: 11,
    marginBottom: 12,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
  },
  skillRowSelected: {
    backgroundColor: '#E8EEE7',
    borderColor: colors.primary,
  },
  skillName: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  skillNameSelected: {
    fontWeight: '800',
  },
  check: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.secondaryText,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 18,
  },
});

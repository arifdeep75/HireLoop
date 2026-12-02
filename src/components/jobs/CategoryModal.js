
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';

import colors from '../../constants/colors';
import ModalSheet from '../profile/ModalSheet';

export default function CategoryModal({
  visible,
  categories,
  selectedId,
  onSelect,
  onClose,
}) {
  return (
    <ModalSheet
      visible={visible}
      title="Select Category"
      onClose={onClose}
    >
      {categories.map((category) => {
        const isSelected = category.id === selectedId;

        return (
          <TouchableOpacity
            key={category.id}
            style={[styles.row, isSelected && styles.rowSelected]}
            onPress={() => onSelect(category)}
          >
            <Text
              style={[styles.name, isSelected && styles.nameSelected]}
            >
              {category.name}
            </Text>
            <Text style={styles.check}>{isSelected ? '✓' : ''}</Text>
          </TouchableOpacity>
        );
      })}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 8,
  },
  rowSelected: {
    backgroundColor: '#E8EEE7',
    borderColor: colors.primary,
  },
  name: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  nameSelected: {
    fontWeight: '800',
  },
  check: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '800',
  },
});

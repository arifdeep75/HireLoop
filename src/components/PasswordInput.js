import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../constants/colors';

export default function PasswordInput({ style, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrapper}>
      <TextInput
        {...props}
        style={[style, styles.input]}
        placeholderTextColor={props.placeholderTextColor || '#999999'}
        secureTextEntry={!visible}
      />
      <TouchableOpacity
        style={styles.toggle}
        onPress={() => setVisible((previous) => !previous)}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <View style={styles.eye}>
          <View style={styles.eyeDot} />
          {visible ? <View style={styles.eyeSlash} /> : null}
        </View>
        <Text style={styles.toggleText}>{visible ? 'Hide' : 'Show'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    width: '100%',
  },
  input: {
    width: '100%',
    paddingRight: 86,
  },
  toggle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  eye: {
    width: 19,
    height: 13,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  eyeSlash: {
    position: 'absolute',
    width: 23,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: colors.primary,
    transform: [{ rotate: '-35deg' }],
  },
  toggleText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
});

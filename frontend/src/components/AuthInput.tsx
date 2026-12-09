import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

type Props = TextInputProps & {
  label: string;
  leadingIcon?: string;
  secure?: boolean;
};

export default function AuthInput({
  label,
  leadingIcon,
  secure = false,
  style,
  ...inputProps
}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputShell}>
        {leadingIcon ? (
          <Text accessible={false} style={styles.leadingIcon}>
            {leadingIcon}
          </Text>
        ) : null}
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          secureTextEntry={secure && !visible}
          placeholderTextColor="#8292C4"
          style={[styles.input, style]}
          autoCapitalize={
            secure || inputProps.keyboardType === 'email-address'
              ? 'none'
              : inputProps.autoCapitalize
          }
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
            onPress={() => setVisible((current) => !current)}
            hitSlop={8}
            style={styles.visibilityButton}
          >
            <Text style={styles.visibilityText}>{visible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { width: '100%', marginBottom: 14 },
  label: {
    color: '#DCE7FF',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 7,
  },
  inputShell: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B1947',
    borderWidth: 1,
    borderColor: '#263B7A',
    borderRadius: 7,
    paddingHorizontal: 12,
  },
  leadingIcon: {
    color: '#7692FF',
    fontSize: 14,
    marginRight: 9,
    width: 15,
    textAlign: 'center',
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    paddingVertical: 10,
    minWidth: 0,
  },
  visibilityButton: { paddingLeft: 10, paddingVertical: 8 },
  visibilityText: { color: '#8DA6FF', fontSize: 11, fontWeight: '600' },
});

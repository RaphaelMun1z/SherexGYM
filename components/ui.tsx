import { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/theme/use-colors';

export function Screen({ children, scroll = true, contentStyle }: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: object;
}) {
  const colors = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      {scroll
        ? <ScrollView contentContainerStyle={[styles.screenContent, contentStyle]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        : <View style={[styles.screenContent, { flex: 1 }, contentStyle]}>{children}</View>}
    </SafeAreaView>
  );
}

export function Heading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text>
      {action && onAction ? <Button title={action} onPress={onAction} variant="text" /> : null}
    </View>
  );
}

export function Card({ children, style, onPress }: {
  children: ReactNode;
  style?: object;
  onPress?: () => void;
}) {
  const colors = useColors();
  const body = <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>;
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button">{body}</Pressable> : body;
}

export function Button({ title, onPress, variant = 'primary', icon, disabled, style }: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text' | 'danger';
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  disabled?: boolean;
  style?: object;
}) {
  const colors = useColors();
  const background = variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger : variant === 'secondary' ? colors.elevated : 'transparent';
  const foreground = variant === 'primary' || variant === 'danger' ? '#11140E' : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: background, opacity: disabled ? 0.45 : pressed ? 0.78 : 1 }, variant === 'text' && styles.textButton, style]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={19} color={foreground} /> : null}
      <Text style={{ color: foreground, fontSize: 15, fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color, disabled = false }: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  onPress: () => void;
  label: string;
  color?: string;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}
    >
      <MaterialCommunityIcons name={icon} size={22} color={color ?? colors.text} />
    </Pressable>
  );
}

export function Field({ label, value, onChangeText, placeholder, keyboardType, multiline, style, ...props }: TextInputProps & {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 7 }}>
      <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>{label}</Text>
      <TextInput
        {...props}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        multiline={multiline}
        style={[
          styles.input,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
          multiline && { minHeight: 88, textAlignVertical: 'top' },
          style,
        ]}
      />
    </View>
  );
}

export function Pill({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const colors = useColors();
  const style = [
    styles.pill,
    { backgroundColor: active ? colors.accent : colors.surface, borderColor: active ? colors.accent : colors.border },
  ];
  return onPress
    ? <Pressable onPress={onPress} accessibilityRole="button" style={style}><Text style={{ color: active ? '#11140E' : colors.text, fontSize: 13 }}>{label}</Text></Pressable>
    : <View style={style}><Text style={{ color: active ? '#11140E' : colors.text, fontSize: 13 }}>{label}</Text></View>;
}

export function EmptyState({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, gap: 14 }}>
      <MaterialCommunityIcons name="dumbbell" size={36} color={colors.muted} />
      <Text style={{ color: colors.muted, fontSize: 15, textAlign: 'center' }}>{title}</Text>
      {action && onAction ? <Button title={action} onPress={onAction} /> : null}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function useTextColor() {
  return useColors().text;
}

export const commonStyles = StyleSheet.create({
  separator: { height: 1, marginVertical: 13 },
});

const styles = StyleSheet.create({
  screenContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 34, gap: 16 },
  heading: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 27, fontWeight: '800', letterSpacing: -0.5 },
  card: { borderWidth: 1, padding: 16, gap: 12 },
  button: { minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center' },
  textButton: { minHeight: 40, paddingHorizontal: 10 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, minHeight: 48, paddingHorizontal: 13, paddingVertical: 10, fontSize: 16 },
  pill: { borderWidth: 1, paddingVertical: 9, paddingHorizontal: 13 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
});

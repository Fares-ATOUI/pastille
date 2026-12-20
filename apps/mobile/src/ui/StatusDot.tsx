import { StyleSheet, Text, View } from 'react-native';
import { colors, touch } from '@pastille/tokens';
import type { TaskState } from '@/features/today/demoTasks';

const fill: Record<TaskState, string> = { done: colors.ok, todo: colors.todo, alert: colors.alert };
const glyph: Record<TaskState, string> = { done: '✓', todo: '…', alert: '!' };
const glyphColor: Record<TaskState, string> = {
  done: '#FFFFFF',
  todo: colors.text,
  alert: '#FFFFFF',
};
const label: Record<TaskState, string> = { done: 'Fait', todo: 'À faire', alert: 'Hors seuil' };

/** Pastille de statut : couleur + symbole, jamais la couleur seule. */
export function StatusDot({ state }: { state: TaskState }) {
  return (
    <View
      accessible
      accessibilityLabel={label[state]}
      style={[styles.dot, { backgroundColor: fill[state] }]}
    >
      <Text style={[styles.glyph, { color: glyphColor[state] }]}>{glyph[state]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: touch.statusDot,
    height: touch.statusDot,
    borderRadius: touch.statusDot / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: { fontSize: 16, fontWeight: '700' },
});

import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, fonts, touch } from '@pastille/tokens';
import type { TodayStatus } from '@pastille/local-db';

const fill: Record<TodayStatus, string> = {
  done: colors.ok,
  todo: colors.todo,
  alert: colors.alert,
};
const glyph: Record<TodayStatus, string> = { done: '✓', todo: '…', alert: '!' };
const glyphColor: Record<TodayStatus, string> = {
  done: '#FFFFFF',
  todo: colors.text,
  alert: '#FFFFFF',
};

/** Pastille de statut : couleur + symbole + libellé pour le lecteur d'écran, jamais la couleur seule. */
export function StatusDot({ status }: { status: TodayStatus }) {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t(`status.${status}`)}
      style={[styles.dot, { backgroundColor: fill[status] }]}
    >
      <Text style={[styles.glyph, { color: glyphColor[status] }]}>{glyph[status]}</Text>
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
  glyph: { fontSize: 16, fontFamily: fonts.bodyBold },
});

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { getReadingContext, recordTemperature } from '@pastille/local-db';
import { colors, fonts, fontSize, radius, space, touch } from '@pastille/tokens';
import { useAppData } from '@/data/AppData';
import { Banner } from '@/ui/Banner';
import { BackButton } from '@/ui/BackButton';
import { formatRange, parseTemp } from '@/ui/format';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'sign', '0', ','] as const;

export default function ReadingScreen() {
  const { t } = useTranslation();
  const { equipmentId } = useLocalSearchParams<{ equipmentId: string }>();
  const { db, ctx, afterWrite } = useAppData();
  const reading = useMemo(
    () => getReadingContext(db, equipmentId, ctx.env),
    [db, equipmentId, ctx.env],
  );
  const [input, setInput] = useState('');
  const [error, setError] = useState<string>();

  const press = (key: (typeof KEYS)[number]) => {
    setError(undefined);
    setInput((v) => {
      if (key === 'sign') return v.startsWith('-') ? v.slice(1) : `-${v}`;
      if (key === ',') return v.includes(',') || v.replace('-', '') === '' ? v : `${v},`;
      if (v.includes(',') && v.split(',')[1]!.length >= 1) return v; // un seul chiffre après la virgule
      if (v.replace('-', '').replace(',', '').length >= 3) return v;
      return v + key;
    });
  };

  const validate = () => {
    const value = parseTemp(input);
    if (value === undefined) {
      setError(t('reading.invalid'));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    const result = recordTemperature(db, ctx, { equipmentId, valueC: value });
    afterWrite();
    if (result.nonconformityId) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      router.replace({
        pathname: '/corrective/[nonconformityId]',
        params: { nonconformityId: result.nonconformityId },
      });
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <BackButton />
      <Text accessibilityRole="header" style={styles.title}>
        {reading.equipmentName}
      </Text>
      <Text style={styles.subtitle}>
        {t('reading.range', { range: formatRange(reading.range) })}
      </Text>

      <View
        style={[styles.display, error && { borderColor: colors.alert }]}
        accessibilityLabel={input ? `${input} °C` : t('reading.enterValue')}
        accessibilityLiveRegion="polite"
      >
        <Text style={[styles.value, !input && { color: colors.borderStrong }]}>
          {input || '0,0'}
        </Text>
        <Text style={styles.unit}>°C</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {reading.unvalidatedRule ? <Banner>{t('common.demoBanner')}</Banner> : null}

      <View style={styles.pad}>
        {KEYS.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={key === 'sign' ? t('reading.sign') : key}
            onPress={() => press(key)}
            onLongPress={() => setInput('')}
            style={({ pressed }) => [
              styles.key,
              (key === 'sign' || key === ',') && styles.keyAlt,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Text style={styles.keyText}>{key === 'sign' ? '− / +' : key}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('reading.delete')}
        onPress={() => setInput((v) => v.slice(0, -1))}
        style={styles.delete}
      >
        <Text style={styles.deleteText}>{t('reading.delete')}</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={validate}
        disabled={!input}
        style={({ pressed }) => [
          styles.validate,
          !input && { opacity: 0.4 },
          pressed && { opacity: 0.85 },
        ]}
      >
        <Text style={styles.validateText}>{t('reading.validate')}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, padding: space[5], gap: space[3] },
  title: { fontSize: fontSize['2xl'] - 2, fontFamily: fonts.display, color: colors.primary },
  subtitle: { fontSize: fontSize.md, fontFamily: fonts.body, color: colors.textSecondary },
  display: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: space[2],
    paddingVertical: space[4],
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  value: {
    fontSize: 64,
    fontFamily: fonts.bodyBold,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  unit: { fontSize: 28, fontFamily: fonts.bodySemiBold, color: colors.textSecondary },
  error: { fontSize: fontSize.md, fontFamily: fonts.bodySemiBold, color: colors.alertText },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], justifyContent: 'space-between' },
  key: {
    width: '31.5%',
    height: 58,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyAlt: { backgroundColor: '#EDE4D5' },
  keyText: { fontSize: 24, fontFamily: fonts.bodySemiBold, color: colors.text },
  delete: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  deleteText: { fontSize: fontSize.md, fontFamily: fonts.bodySemiBold, color: colors.primary },
  validate: {
    marginTop: 'auto',
    minHeight: touch.primary,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  validateText: { fontSize: fontSize.lg, fontFamily: fonts.bodyBold, color: colors.textOnPrimary },
});

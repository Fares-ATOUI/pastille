import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { getTodayTemperatures, type TodayItem } from '@pastille/local-db';
import { colors, fonts, fontSize, radius, space, touch } from '@pastille/tokens';
import { useAppData } from '@/data/AppData';
import { StatusDot } from '@/ui/StatusDot';
import { Banner } from '@/ui/Banner';
import { formatTemp, formatTime, localDayBounds } from '@/ui/format';

export default function TodayScreen() {
  const { t } = useTranslation();
  const { db, demo, ctx, revision, pending, staffId, setStaffId } = useAppData();

  const items = useMemo(
    () => getTodayTemperatures(db, ctx.establishmentId, localDayBounds(new Date())),
    // `revision` change après chaque saisie : la liste se recalcule.
    [db, ctx.establishmentId, revision],
  );

  const done = items.filter((i) => i.status !== 'todo').length;
  const alerts = items.filter((i) => i.status === 'alert').length;
  const staff = demo.staff.find((s) => s.id === staffId);

  const nextStaff = () => {
    const idx = demo.staff.findIndex((s) => s.id === staffId);
    const next = demo.staff[(idx + 1) % demo.staff.length];
    if (next) setStaffId(next.id);
  };

  const open = (item: TodayItem) => {
    if (item.status === 'alert' && item.openNonconformityId) {
      router.push({
        pathname: '/corrective/[nonconformityId]',
        params: { nonconformityId: item.openNonconformityId },
      });
    } else {
      router.push({
        pathname: '/reading/[equipmentId]',
        params: { equipmentId: item.equipmentId },
      });
    }
  };

  const detail = (item: TodayItem) => {
    if (item.status === 'todo') return t('today.todoDetail');
    const value = formatTemp(item.lastValueC ?? 0);
    if (item.status === 'alert') return t('today.alertDetail', { value });
    return t('today.doneDetail', { value, time: formatTime(item.lastAt ?? '') });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlashList
        data={items}
        keyExtractor={(i) => i.equipmentId}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={{ height: space[2] }} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.topRow}>
              <Pressable
                accessibilityRole="button"
                onPress={nextStaff}
                style={({ pressed }) => [styles.userChip, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.userText}>
                  {t('today.user', { name: staff?.firstName ?? '' })}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.syncText}>
              {pending > 0 ? t('sync.notConnected', { count: pending }) : t('sync.allSaved')}
            </Text>
            <Text style={styles.kicker}>{t('today.establishment', { name: 'Café des Pins' })}</Text>
            <Text accessibilityRole="header" style={styles.title}>
              {t('today.title')}
            </Text>
            <Text style={styles.progress}>
              {t('today.progress', { done, total: items.length })}
              {alerts > 0 ? ` · ${t('today.alerts', { count: alerts })}` : ''}
            </Text>
            <Banner>{t('common.demoBanner')}</Banner>
            <Text style={styles.section}>{t('today.temperatures')}</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>{t('today.empty')}</Text>}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint={detail(item)}
            onPress={() => open(item)}
            style={({ pressed }) => [
              styles.card,
              item.status === 'alert' && styles.cardAlert,
              item.status === 'todo' && styles.cardTodo,
              item.status === 'done' && styles.cardDone,
              pressed && { opacity: 0.8 },
            ]}
          >
            <StatusDot status={item.status} />
            <View style={styles.cardText}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text
                style={[styles.cardDetail, item.status === 'alert' && { color: colors.alertText }]}
              >
                {detail(item)}
              </Text>
            </View>
            <Text style={styles.chevron} accessibilityElementsHidden importantForAccessibility="no">
              ›
            </Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space[5], paddingBottom: space[8] },
  header: { gap: space[3], marginBottom: space[3] },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  userChip: {
    minHeight: 44,
    paddingHorizontal: space[4],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    justifyContent: 'center',
  },
  userText: { fontSize: fontSize.md, fontFamily: fonts.bodySemiBold, color: colors.text },
  syncText: { fontSize: fontSize.sm, fontFamily: fonts.body, color: colors.textSecondary },
  kicker: { fontSize: fontSize.sm, fontFamily: fonts.body, color: colors.textMuted },
  title: { fontSize: fontSize['2xl'], fontFamily: fonts.display, color: colors.primary },
  progress: { fontSize: fontSize.md, fontFamily: fonts.bodySemiBold, color: colors.text },
  section: {
    marginTop: space[2],
    fontSize: fontSize.sm,
    fontFamily: fonts.bodyBold,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  empty: { fontSize: fontSize.md, fontFamily: fonts.body, color: colors.textMuted },
  card: {
    minHeight: touch.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardAlert: { borderColor: colors.alert, borderWidth: 2 },
  cardTodo: { borderColor: colors.todo, borderWidth: 2 },
  cardDone: { backgroundColor: colors.surfaceMuted },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontSize: fontSize.base - 1, fontFamily: fonts.bodySemiBold, color: colors.text },
  cardDetail: { fontSize: fontSize.sm, fontFamily: fonts.body, color: colors.textMuted },
  chevron: { fontSize: 24, color: colors.text },
});

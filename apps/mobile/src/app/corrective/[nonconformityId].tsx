import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import { addCorrectiveAction, getNonconformity, type ActionCode } from '@pastille/local-db';
import { colors, fonts, fontSize, radius, space, touch } from '@pastille/tokens';
import { useAppData } from '@/data/AppData';
import { BackButton } from '@/ui/BackButton';

const CHOICES: ActionCode[] = [
  'moved_products',
  'door_closed_recheck',
  'products_discarded',
  'notified_manager',
];

export default function CorrectiveScreen() {
  const { t } = useTranslation();
  const { nonconformityId } = useLocalSearchParams<{ nonconformityId: string }>();
  const { db, ctx, afterWrite } = useAppData();
  const nc = useMemo(
    () => getNonconformity(db, ctx.establishmentId, nonconformityId),
    [db, ctx.establishmentId, nonconformityId],
  );
  const [choice, setChoice] = useState<ActionCode>();
  const [comment, setComment] = useState('');

  const save = () => {
    if (!choice) return;
    addCorrectiveAction(db, ctx, { nonconformityId, actionCode: choice, description: comment });
    afterWrite();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.dismissTo('/');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <BackButton />
        <View style={styles.alert}>
          <Text accessibilityRole="header" style={styles.alertTitle}>
            {t('status.alert')}
          </Text>
          <Text style={styles.alertText}>{nc.description}</Text>
        </View>

        <Text style={styles.question}>{t('corrective.question')}</Text>
        <View accessibilityRole="radiogroup" style={styles.choices}>
          {CHOICES.map((code) => {
            const selected = choice === code;
            return (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setChoice(code)}
                style={[styles.choice, selected && styles.choiceSelected]}
              >
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
                <Text style={[styles.choiceText, selected && { fontFamily: fonts.bodySemiBold }]}>
                  {t(`corrective.${code}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>{t('corrective.comment')}</Text>
        <TextInput
          accessibilityLabel={t('corrective.comment')}
          value={comment}
          onChangeText={setComment}
          multiline
          maxLength={500}
          style={styles.input}
        />
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !choice }}
        accessibilityHint={choice ? undefined : t('corrective.chooseOne')}
        onPress={save}
        style={[styles.save, !choice && { opacity: 0.4 }]}
      >
        <Text style={styles.saveText}>{t('corrective.save')}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space[5], gap: space[3] },
  alert: {
    backgroundColor: colors.alertBg,
    borderRadius: radius.lg,
    padding: space[4],
    gap: space[1],
  },
  alertTitle: { fontSize: fontSize.xl, fontFamily: fonts.display, color: colors.alertTitle },
  alertText: { fontSize: fontSize.md, fontFamily: fonts.body, color: colors.textSecondary },
  question: {
    fontSize: fontSize.lg,
    fontFamily: fonts.bodyBold,
    color: colors.text,
    marginTop: space[2],
  },
  choices: { gap: space[2] },
  choice: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceSelected: { borderWidth: 2, borderColor: colors.primary },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  choiceText: { flex: 1, fontSize: fontSize.base - 1, fontFamily: fonts.body, color: colors.text },
  label: {
    fontSize: fontSize.md,
    fontFamily: fonts.bodySemiBold,
    color: colors.textSecondary,
    marginTop: space[2],
  },
  input: {
    minHeight: 72,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    padding: space[3],
    fontSize: fontSize.md,
    fontFamily: fonts.body,
    color: colors.text,
    textAlignVertical: 'top',
  },
  save: {
    margin: space[5],
    minHeight: touch.primary,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: { fontSize: fontSize.lg, fontFamily: fonts.bodyBold, color: colors.textOnPrimary },
});

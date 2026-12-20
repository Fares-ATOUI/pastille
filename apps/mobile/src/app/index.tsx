import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fontSize, radius, space, touch } from '@pastille/tokens';
import { demoTasks, type DemoTask } from '@/features/today/demoTasks';
import { StatusDot } from '@/ui/StatusDot';

const moments: { key: DemoTask['moment']; label: string }[] = [
  { key: 'service', label: 'Service · en cours' },
  { key: 'opening', label: 'Ouverture' },
  { key: 'closing', label: 'Fermeture' },
];

export default function TodayScreen() {
  const done = demoTasks.filter((t) => t.state === 'done').length;
  const alerts = demoTasks.filter((t) => t.state === 'alert').length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.kicker}>Café des Pins · démo</Text>
        <Text accessibilityRole="header" style={styles.title}>
          Aujourd&apos;hui
        </Text>
        <Text style={styles.progress}>
          {done} sur {demoTasks.length} faites{alerts > 0 ? ` · ${alerts} hors seuil` : ''}
        </Text>

        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            Démo : seuils issus de règles non validées. En production, seules les règles validées
            s&apos;appliquent.
          </Text>
        </View>

        {moments.map(({ key, label }) => {
          const tasks = demoTasks.filter((t) => t.moment === key);
          if (tasks.length === 0) return null;
          return (
            <View key={key} style={styles.section}>
              <Text style={styles.sectionTitle}>{label}</Text>
              {tasks.map((task) => (
                <View
                  key={task.id}
                  style={[
                    styles.card,
                    task.state === 'alert' && { borderColor: colors.alert, borderWidth: 2 },
                    task.state === 'todo' && { borderColor: colors.todo, borderWidth: 2 },
                    task.state === 'done' && { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <StatusDot state={task.state} />
                  <View style={styles.cardText}>
                    <Text style={styles.cardTitle}>{task.title}</Text>
                    <Text
                      style={[
                        styles.cardDetail,
                        task.state === 'alert' && { color: colors.alertText },
                      ]}
                    >
                      {task.detail}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space[5], gap: space[3] },
  kicker: { fontSize: fontSize.sm, color: colors.textMuted },
  title: { fontSize: fontSize['2xl'], fontWeight: '700', color: colors.primary },
  progress: { fontSize: fontSize.md, fontWeight: '600', color: colors.text },
  banner: { backgroundColor: colors.todoBg, borderRadius: radius.sm, padding: space[3] },
  bannerText: { fontSize: fontSize.sm, lineHeight: 18, color: colors.todoText },
  section: { gap: space[2], marginTop: space[2] },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  card: {
    minHeight: touch.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4] - 2,
    paddingHorizontal: space[4] - 2,
    paddingVertical: space[2] + 2,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontSize: fontSize.base - 1, fontWeight: '600', color: colors.text },
  cardDetail: { fontSize: fontSize.sm, color: colors.textMuted },
});

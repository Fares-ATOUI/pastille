import { Component, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque';
import { colors, fontSize, radius, space, touch } from '@pastille/tokens';
import i18n from '@/i18n';
import { AppDataProvider } from '@/data/AppData';

class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  override state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>{i18n.t('common.errorTitle')}</Text>
        <Text style={styles.errorText}>{i18n.t('common.errorHint')}</Text>
        <Text style={styles.errorDetail}>{this.state.error.message}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => this.setState({ error: undefined })}
          style={styles.retry}
        >
          <Text style={styles.retryText}>{i18n.t('common.retry')}</Text>
        </Pressable>
      </View>
    );
  }
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    BricolageGrotesque_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.center} accessibilityLabel={i18n.t('common.loading')}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <AppDataProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
        />
      </AppDataProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    padding: space[6],
    gap: space[3],
  },
  errorTitle: { fontSize: fontSize.xl, fontWeight: '700', color: colors.alertTitle },
  errorText: { fontSize: fontSize.md, color: colors.textSecondary, textAlign: 'center' },
  errorDetail: { fontSize: fontSize.sm, color: colors.textMuted, textAlign: 'center' },
  retry: {
    minHeight: touch.min,
    paddingHorizontal: space[6],
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  retryText: { color: colors.textOnPrimary, fontSize: fontSize.base, fontWeight: '700' },
});

import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSize, radius, space } from '@pastille/tokens';

export function Banner({ children }: { children: string }) {
  return (
    <View style={styles.banner} accessibilityRole="text">
      <Text style={styles.text}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: colors.todoBg, borderRadius: radius.sm, padding: space[3] },
  text: { fontSize: fontSize.sm, lineHeight: 18, color: colors.todoText, fontFamily: fonts.body },
});

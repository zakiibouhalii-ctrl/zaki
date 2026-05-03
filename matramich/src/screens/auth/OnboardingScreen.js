import React, { useRef, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Dimensions, SafeAreaView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, spacing, radius, shadow } from '../../theme';

const { width } = Dimensions.get('window');

const SLIDES = [
  { key: '1', emoji: '🛍', titleKey: 's1t', subKey: 's1s', bg: colors.primaryLight },
  { key: '2', emoji: '⚡', titleKey: 's2t', subKey: 's2s', bg: colors.orangeLight },
  { key: '3', emoji: '🌍', titleKey: 's3t', subKey: 's3s', bg: '#E8F0FD' },
];

export default function OnboardingScreen({ navigation }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const ref = useRef(null);

  const next = () => {
    if (index < SLIDES.length - 1) {
      ref.current?.scrollToIndex({ index: index + 1 });
      setIndex(index + 1);
    } else {
      navigation.replace('Login');
    }
  };

  const skip = () => navigation.replace('Login');

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.skipBtn} onPress={skip}>
        <Text style={styles.skipText}>{t('onboarding.skip')}</Text>
      </TouchableOpacity>

      <FlatList
        ref={ref}
        data={SLIDES}
        horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        keyExtractor={(i) => i.key}
        onMomentumScrollEnd={(e) => {
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.emojiBox, { backgroundColor: item.bg }]}>
              <Text style={styles.emoji}>{item.emoji}</Text>
            </View>
            <Text style={styles.slideTitle}>{t(`onboarding.${item.titleKey}`)}</Text>
            <Text style={styles.slideSub}>{t(`onboarding.${item.subKey}`)}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <TouchableOpacity style={styles.nextBtn} onPress={next} activeOpacity={0.85}>
          <Text style={styles.nextText}>
            {index === SLIDES.length - 1 ? t('onboarding.start') : t('onboarding.next')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  skipBtn: { alignSelf: 'flex-end', padding: spacing.lg },
  skipText: { color: colors.gray, fontSize: 14, fontWeight: '500' },
  slide: { alignItems: 'center', paddingHorizontal: spacing.xxl, paddingTop: spacing.xl },
  emojiBox: { width: 140, height: 140, borderRadius: 40, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xxl },
  emoji: { fontSize: 64 },
  slideTitle: { fontSize: 24, fontWeight: '700', color: colors.black, textAlign: 'center', marginBottom: spacing.md },
  slideSub: { fontSize: 15, color: colors.gray, textAlign: 'center', lineHeight: 22 },
  footer: { padding: spacing.xl, paddingBottom: spacing.xxl },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: spacing.xl },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { width: 24, backgroundColor: colors.primary },
  nextBtn: { backgroundColor: colors.primary, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center', ...shadow.md },
  nextText: { color: colors.white, fontSize: 16, fontWeight: '700' },
});

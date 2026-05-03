import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLangStore } from '../../store';
import { colors, spacing, radius, shadow } from '../../theme';

const LANGUAGES = [
  { code: 'fr', flag: '🇫🇷', label: 'Français', sub: 'France · Algérie' },
  { code: 'ar', flag: '🇩🇿', label: 'العربية', sub: 'عربي · Arabe' },
  { code: 'en', flag: '🇬🇧', label: 'English', sub: 'United Kingdom · US' },
];

export default function LanguageScreen({ navigation }) {
  const { t } = useTranslation();
  const { lang, setLang } = useLangStore();

  const handleContinue = () => navigation.replace('Onboarding');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />

      <View style={styles.header}>
        <Text style={styles.logo}>matra<Text style={styles.logoOrange}>mich</Text></Text>
        <Text style={styles.tagline}>Ne jette plus. Sauve.</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>{t('lang.title')}</Text>
        <Text style={styles.sub}>{t('lang.sub')}</Text>

        <View style={styles.langList}>
          {LANGUAGES.map((l) => (
            <TouchableOpacity
              key={l.code}
              style={[styles.langItem, lang === l.code && styles.langItemActive]}
              onPress={() => setLang(l.code)}
              activeOpacity={0.8}
            >
              <Text style={styles.flag}>{l.flag}</Text>
              <View style={styles.langInfo}>
                <Text style={[styles.langLabel, lang === l.code && styles.langLabelActive,
                  l.code === 'ar' && styles.arabic]}>{l.label}</Text>
                <Text style={styles.langSub}>{l.sub}</Text>
              </View>
              <View style={[styles.radio, lang === l.code && styles.radioActive]}>
                {lang === l.code && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.btn} onPress={handleContinue} activeOpacity={0.85}>
          <Text style={styles.btnText}>{t('lang.btn')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  header: { alignItems: 'center', paddingVertical: spacing.xxl * 1.5 },
  logo: { fontSize: 36, fontWeight: '700', color: colors.white },
  logoOrange: { color: colors.orange },
  tagline: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 4 },
  body: { flex: 1, backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.xl },
  title: { fontSize: 20, fontWeight: '700', color: colors.black, marginBottom: 6 },
  sub: { fontSize: 13, color: colors.gray, marginBottom: spacing.xl },
  langList: { gap: spacing.md },
  langItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.lightGray },
  langItemActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  flag: { fontSize: 28, marginRight: spacing.md },
  langInfo: { flex: 1 },
  langLabel: { fontSize: 16, fontWeight: '600', color: colors.black },
  langLabelActive: { color: colors.primaryDark },
  arabic: { fontFamily: 'System' },
  langSub: { fontSize: 12, color: colors.gray, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  btn: { backgroundColor: colors.primary, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center', marginTop: spacing.xxl, ...shadow.md },
  btnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
});

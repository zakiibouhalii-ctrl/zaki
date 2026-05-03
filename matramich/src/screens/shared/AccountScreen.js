import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, SafeAreaView, Alert
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuthStore, useLangStore } from '../../store';
import { colors, spacing, radius, shadow } from '../../theme';

function MenuSection({ title }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function MenuItem({ icon, label, onPress, danger, isRTL }) {
  return (
    <TouchableOpacity
      style={[styles.menuItem, isRTL && { flexDirection: 'row-reverse' }]}
      onPress={onPress} activeOpacity={0.7}
    >
      <Text style={styles.menuIcon}>{icon}</Text>
      <Text style={[styles.menuLabel, danger && { color: colors.danger }]}>{label}</Text>
      {!danger && <Text style={styles.menuArrow}>{isRTL ? '‹' : '›'}</Text>}
    </TouchableOpacity>
  );
}

export default function AccountScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert(
      t('account.logout'), '',
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('account.logout'), style: 'destructive', onPress: () => { logout(); navigation.replace('Login'); } },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
          <Text style={styles.closeIcon}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('account.title')}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* PARAMÈTRES */}
        <MenuSection title={t('account.s1')} />
        <View style={[styles.group, shadow.sm]}>
          <MenuItem icon="👤" label={t('account.accountDetails')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="💳" label={t('account.paymentCards')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="🎫" label={t('account.vouchers')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="🎁" label={t('account.exclusive')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="🔔" label={t('account.notifications')} onPress={() => {}} isRTL={isRTL} />
        </View>

        {/* COMMUNAUTÉ */}
        <MenuSection title={t('account.s2')} />
        <View style={[styles.group, shadow.sm]}>
          <MenuItem icon="👥" label={t('account.inviteFriends')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="💬" label={t('account.recommendShop')} onPress={() => {}} isRTL={isRTL} />
        </View>

        {/* AIDE */}
        <MenuSection title={t('account.s3')} />
        <View style={[styles.group, shadow.sm]}>
          <MenuItem icon="🎧" label={t('account.support')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="🏪" label={t('account.registerShop')} onPress={() => navigation.navigate('PublishOffer')} isRTL={isRTL} />
        </View>

        {/* AUTRE */}
        <MenuSection title={t('account.s4')} />
        <View style={[styles.group, shadow.sm]}>
          <MenuItem icon="🙈" label={t('account.hiddenShops')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="📰" label={t('account.blog')} onPress={() => {}} isRTL={isRTL} />
          <View style={styles.divider} />
          <MenuItem icon="⚖️" label={t('account.legal')} onPress={() => {}} isRTL={isRTL} />
        </View>

        {/* Déconnexion */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={styles.logoutText}>{t('account.logout')}</Text>
        </TouchableOpacity>

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.lightGray },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, backgroundColor: colors.white, ...shadow.sm },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.lightGray, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { fontSize: 16, color: colors.black, fontWeight: '500' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.black },
  scroll: { padding: spacing.lg },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: colors.gray, letterSpacing: 0.8, marginTop: spacing.xl, marginBottom: spacing.sm, paddingHorizontal: spacing.sm },
  group: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 52 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md },
  menuIcon: { fontSize: 20, width: 28 },
  menuLabel: { flex: 1, fontSize: 15, color: colors.black, fontWeight: '400' },
  menuArrow: { fontSize: 18, color: colors.textHint },
  logoutBtn: { marginTop: spacing.xxl, borderWidth: 1.5, borderColor: colors.danger, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center' },
  logoutText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});

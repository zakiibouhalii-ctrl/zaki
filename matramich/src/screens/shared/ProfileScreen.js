import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, Alert, Modal, Share
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuthStore, useLangStore, useProfileStore } from '../../store';
import { getMyStats } from '../../services/api';
import { colors, spacing, radius, shadow } from '../../theme';

export default function ProfileScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { user } = useAuthStore();
  const { stats, setStats } = useProfileStore();
  const [showEarnModal, setShowEarnModal] = useState(false);

  useEffect(() => {
    getMyStats().then(res => setStats(res.data)).catch(() => {});
  }, []);

  const handleShare = async () => {
    await Share.share({
      message: `Rejoins Matramich et sauve des repas près de chez toi ! 🛍 Ne jette plus. Sauve. → matramich.dz/invite`,
    });
  };

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'MB';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Header profil */}
        <View style={[styles.profileHeader, isRTL && { flexDirection: 'row-reverse' }]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, isRTL && { textAlign: 'right' }]}>
              {user?.name || 'Utilisateur'}
            </Text>
            <Text style={[styles.userPhone, isRTL && { textAlign: 'right' }]}>
              {user?.phone || ''}
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Account')} style={styles.settingsBtn}>
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Bannière inviter */}
        <TouchableOpacity style={styles.inviteBanner} onPress={() => setShowEarnModal(true)} activeOpacity={0.9}>
          <View style={{ flex: 1 }}>
            <Text style={styles.inviteTitle}>{t('profile.inviteTitle')}</Text>
            <Text style={styles.inviteSub} numberOfLines={2}>{t('profile.inviteSub')}</Text>
            <View style={styles.inviteBtn}>
              <Text style={styles.inviteBtnText}>🎫 {t('profile.inviteBtn')}</Text>
            </View>
          </View>
          <Text style={styles.inviteEmoji}>👥</Text>
        </TouchableOpacity>

        {/* Stats CO2 + Économies — style TGTG */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, shadow.sm]}>
            <Text style={styles.statLabel}>{t('profile.co2')}</Text>
            <Text style={styles.statIcon}>📱</Text>
            <Text style={styles.statValue}>{stats.co2Avoided?.toLocaleString() || '0'}</Text>
            <Text style={styles.statSub}>{t('profile.charges')}</Text>
          </View>
          <View style={[styles.statCard, shadow.sm]}>
            <Text style={styles.statLabel}>{t('profile.savings')}</Text>
            <Text style={styles.statIcon}>🪙</Text>
            <Text style={styles.statValue}>{stats.savings?.toLocaleString() || '0'}</Text>
            <Text style={styles.statSub}>{t('common.da')}</Text>
          </View>
        </View>

        {/* Stats kg + repas */}
        <View style={styles.minorStats}>
          <View style={styles.minorStat}>
            <Text style={styles.minorVal}>{stats.kgSaved || 0} kg</Text>
            <Text style={styles.minorLbl}>{t('profile.kgSaved')}</Text>
          </View>
          <View style={styles.minorDivider} />
          <View style={styles.minorStat}>
            <Text style={styles.minorVal}>{stats.mealsSaved || 0}</Text>
            <Text style={styles.minorLbl}>{t('profile.meals')}</Text>
          </View>
        </View>

        {/* Version */}
        <Text style={styles.version}>{t('profile.version')} 1.0.0</Text>

      </ScrollView>

      {/* Modal Earn */}
      <Modal visible={showEarnModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalGreen}>
              <Text style={styles.modalEmoji}>🎫</Text>
              <Text style={styles.modalTitle}>{t('profile.earnTitle')}</Text>
              <Text style={styles.modalSub}>{t('profile.earnSub')}</Text>
            </View>
            <TouchableOpacity style={styles.modalBtn} onPress={() => { setShowEarnModal(false); handleShare(); }}>
              <Text style={styles.modalBtnText}>{t('profile.earnBtn')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.lightGray },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, backgroundColor: colors.white, ...shadow.sm },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 20, fontWeight: '700' },
  userName: { fontSize: 17, fontWeight: '700', color: colors.black },
  userPhone: { fontSize: 13, color: colors.gray, marginTop: 2 },
  settingsBtn: { padding: spacing.sm },
  settingsIcon: { fontSize: 22 },

  inviteBanner: { margin: spacing.lg, backgroundColor: colors.primaryDark, borderRadius: radius.xl, padding: spacing.lg, flexDirection: 'row', alignItems: 'center', ...shadow.md },
  inviteTitle: { color: colors.white, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  inviteSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 18, marginBottom: spacing.md },
  inviteBtn: { backgroundColor: colors.white, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 6, alignSelf: 'flex-start' },
  inviteBtnText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  inviteEmoji: { fontSize: 40, marginLeft: spacing.md },

  statsRow: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  statCard: { flex: 1, backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing.lg, alignItems: 'center' },
  statLabel: { fontSize: 12, fontWeight: '700', color: colors.primaryDark, textAlign: 'center', marginBottom: spacing.sm },
  statIcon: { fontSize: 32, marginBottom: spacing.sm },
  statValue: { fontSize: 28, fontWeight: '700', color: colors.black },
  statSub: { fontSize: 11, color: colors.gray, textAlign: 'center', marginTop: 2 },

  minorStats: { flexDirection: 'row', backgroundColor: colors.white, marginHorizontal: spacing.lg, borderRadius: radius.xl, padding: spacing.lg, ...shadow.sm },
  minorStat: { flex: 1, alignItems: 'center' },
  minorVal: { fontSize: 22, fontWeight: '700', color: colors.primaryDark },
  minorLbl: { fontSize: 12, color: colors.gray, marginTop: 2 },
  minorDivider: { width: 1, backgroundColor: colors.border },

  version: { textAlign: 'center', color: colors.textHint, fontSize: 12, marginVertical: spacing.xl },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  modalGreen: { backgroundColor: colors.primaryDark, padding: spacing.xxl, alignItems: 'center' },
  modalEmoji: { fontSize: 48, marginBottom: spacing.lg },
  modalTitle: { color: colors.white, fontSize: 22, fontWeight: '700', textAlign: 'center', marginBottom: spacing.md },
  modalSub: { color: 'rgba(255,255,255,0.85)', fontSize: 14, textAlign: 'center', lineHeight: 21 },
  modalBtn: { margin: spacing.xl, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.black, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center' },
  modalBtnText: { color: colors.black, fontSize: 15, fontWeight: '700' },
});

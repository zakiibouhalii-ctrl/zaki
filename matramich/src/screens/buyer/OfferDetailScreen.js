import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  SafeAreaView, Alert, ActivityIndicator, Share
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLangStore, useReservationStore } from '../../store';
import { createReservation, cancelReservation } from '../../services/api';
import { colors, spacing, radius, shadow } from '../../theme';

const BG = ['#FDEEC9', '#FCE8E8', '#E8F0FD', '#E8F8EE', '#F3E8FD'];
const EMOJI = { bakery: '🥖', grocery: '🥦', restaurant: '🍽', caterer: '🥘', other: '📦' };

// ─── DETAIL ─────────────────────────────────────────────────────
export function OfferDetailScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { offer } = route.params;
  const [loading, setLoading] = useState(false);
  const { setCurrentReservation, addReservation } = useReservationStore();
  const isDon = offer.price === 0;
  const discount = offer.original_price
    ? Math.round(((offer.original_price - offer.price) / offer.original_price) * 100) : 0;
  const bg = BG[offer.id % BG.length] || BG[0];
  const emoji = EMOJI[offer.category] || '🛍';

  const handleReserve = async () => {
    setLoading(true);
    try {
      const res = await createReservation(offer.id);
      const reservation = res.data.reservation;
      addReservation(reservation);
      setCurrentReservation(reservation);
      navigation.navigate('Confirmation', { reservation, offer });
    } catch (err) {
      Alert.alert('', err.response?.data?.error || t('errors.generic'));
    } finally { setLoading(false); }
  };

  const handleShare = () => Share.share({ message: `Découvre cette offre sur Matramich : ${offer.title} à ${offer.price} DA → matramich.dz/offer/${offer.id}` });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Image */}
        <View style={[styles.offerImg, { backgroundColor: bg }]}>
          <Text style={styles.offerEmoji}>{emoji}</Text>
          {discount > 0 && !isDon && (
            <View style={styles.discBadge}><Text style={styles.discText}>-{discount}%</Text></View>
          )}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
            <Text style={styles.shareIcon}>⬆</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          {/* Titre & Prix */}
          <View style={[styles.titleRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.offerTitle, isRTL && { textAlign: 'right' }]}>{offer.title}</Text>
              <Text style={[styles.shopName, isRTL && { textAlign: 'right' }]}>{offer.shop_name}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.priceNew, isDon && { color: colors.primaryDark }]}>
                {isDon ? t('offer.free') : `${offer.price} DA`}
              </Text>
              {!isDon && offer.original_price > offer.price && (
                <Text style={styles.priceOld}>{offer.original_price} DA</Text>
              )}
            </View>
          </View>

          {/* Badges */}
          <View style={[styles.badges, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>⏱ {t('offer.expires')} {offer.expires_in}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[styles.badgeText, { color: colors.primaryDark }]}>
                {offer.quantity} {t('offer.left')}
              </Text>
            </View>
          </View>

          {/* Description */}
          {offer.description ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, isRTL && { textAlign: 'right' }]}>{t('offer.description')}</Text>
              <Text style={[styles.description, isRTL && { textAlign: 'right' }]}>{offer.description}</Text>
            </View>
          ) : null}

          {/* DLC */}
          {offer.dlc && (
            <View style={styles.dlcRow}>
              <Text style={styles.dlcIcon}>📅</Text>
              <Text style={styles.dlcText}>{t('offer.dlc')} : {offer.dlc}</Text>
            </View>
          )}

          {/* Vendeur */}
          <View style={[styles.sellerRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={styles.sellerAvatar}>
              <Text style={styles.sellerAvatarText}>
                {offer.shop_name?.[0]?.toUpperCase() || 'S'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sellerName, isRTL && { textAlign: 'right' }]}>{offer.shop_name}</Text>
              <Text style={[styles.sellerMeta, isRTL && { textAlign: 'right' }]}>
                ⭐ {offer.shop_rating || '4.8'} · {offer.review_count || 0} {t('offer.reviews')}
              </Text>
            </View>
            <TouchableOpacity><Text style={styles.viewSeller}>{t('offer.viewSeller')}</Text></TouchableOpacity>
          </View>

          {/* Retrait */}
          <View style={styles.pickupBox}>
            <Text style={styles.pickupIcon}>📍</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.pickupTitle}>{t('offer.pickup')}</Text>
              <Text style={styles.pickupAddress}>{offer.address || 'Alger, Algérie'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bouton réserver */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.reserveBtn, loading && { opacity: 0.7 }]}
          onPress={handleReserve} disabled={loading} activeOpacity={0.85}
        >
          {loading
            ? <ActivityIndicator color={colors.white} />
            : <Text style={styles.reserveBtnText}>{t('offer.reserve')}</Text>
          }
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ─── CONFIRMATION ────────────────────────────────────────────────
export function ConfirmationScreen({ route, navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { reservation, offer } = route.params;
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    Alert.alert(t('confirm.cancel'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.confirm'), style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await cancelReservation(reservation.id);
            navigation.goBack();
          } catch { Alert.alert('', t('errors.generic')); }
          finally { setCancelling(false); }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.confirmBody}>

        <View style={styles.confirmHeader}>
          <Text style={styles.confirmCheck}>✅</Text>
          <Text style={styles.confirmTitle}>{t('confirm.title')}</Text>
          <Text style={styles.confirmSub}>{t('confirm.sub')}</Text>
        </View>

        {/* QR / Code */}
        <View style={styles.codeCard}>
          <Text style={styles.codeEmoji}>🎟</Text>
          <Text style={styles.code}>{reservation.pickup_code}</Text>
          <Text style={styles.codeSub}>{offer.shop_name}</Text>
        </View>

        {/* Infos retrait */}
        <View style={styles.infoCard}>
          <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.infoIcon}>⏰</Text>
            <View>
              <Text style={[styles.infoLabel, isRTL && { textAlign: 'right' }]}>{t('confirm.before')}</Text>
              <Text style={[styles.infoValue, isRTL && { textAlign: 'right' }]}>{offer.expires_at || '20:00'}</Text>
            </View>
          </View>
          <View style={styles.infoDivider} />
          <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.infoIcon}>📍</Text>
            <View>
              <Text style={[styles.infoLabel, isRTL && { textAlign: 'right' }]}>{t('offer.pickup')}</Text>
              <Text style={[styles.infoValue, isRTL && { textAlign: 'right' }]}>{offer.address || 'Alger'}</Text>
            </View>
          </View>
          <View style={styles.infoDivider} />
          <View style={[styles.infoRow, isRTL && { flexDirection: 'row-reverse' }]}>
            <Text style={styles.infoIcon}>💰</Text>
            <View>
              <Text style={[styles.infoLabel, isRTL && { textAlign: 'right' }]}>{t('confirm.price')}</Text>
              <Text style={[styles.infoValue, isRTL && { textAlign: 'right' }]}>
                {offer.price === 0 ? t('offer.free') : `${offer.price} DA · ${t('confirm.cash')}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Annuler */}
        <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel} disabled={cancelling}>
          <Text style={styles.cancelText}>{cancelling ? '...' : t('confirm.cancel')}</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.lightGray },
  offerImg: { height: 200, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  offerEmoji: { fontSize: 72 },
  discBadge: { position: 'absolute', bottom: 14, right: 14, backgroundColor: colors.orange, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  discText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  backBtn: { position: 'absolute', top: 14, left: 14, width: 36, height: 36, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  backIcon: { color: colors.white, fontSize: 22, fontWeight: '700' },
  shareBtn: { position: 'absolute', top: 14, right: 14, width: 36, height: 36, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  shareIcon: { color: colors.white, fontSize: 16, fontWeight: '700' },
  body: { backgroundColor: colors.white, padding: spacing.lg },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  offerTitle: { fontSize: 20, fontWeight: '700', color: colors.black },
  shopName: { fontSize: 13, color: colors.primary, fontWeight: '500', marginTop: 3 },
  priceNew: { fontSize: 20, fontWeight: '700', color: colors.black },
  priceOld: { fontSize: 12, color: colors.textHint, textDecorationLine: 'line-through' },
  badges: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  badge: { backgroundColor: colors.orangeLight, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 5 },
  badgeText: { fontSize: 12, color: colors.orange, fontWeight: '600' },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.black, marginBottom: spacing.sm },
  description: { fontSize: 14, color: colors.gray, lineHeight: 20 },
  dlcRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.lightGray, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
  dlcIcon: { fontSize: 18 },
  dlcText: { fontSize: 13, color: colors.gray },
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.lightGray, borderRadius: radius.lg, marginBottom: spacing.md },
  sellerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sellerAvatarText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  sellerName: { fontSize: 14, fontWeight: '700', color: colors.black },
  sellerMeta: { fontSize: 12, color: colors.gray, marginTop: 2 },
  viewSeller: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  pickupBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: colors.lightGray, borderRadius: radius.lg },
  pickupIcon: { fontSize: 20 },
  pickupTitle: { fontSize: 13, fontWeight: '600', color: colors.black },
  pickupAddress: { fontSize: 12, color: colors.gray, marginTop: 2 },
  footer: { padding: spacing.lg, paddingBottom: spacing.xxl, backgroundColor: colors.white, ...shadow.lg },
  reserveBtn: { backgroundColor: colors.primary, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center' },
  reserveBtnText: { color: colors.white, fontSize: 17, fontWeight: '700' },
  confirmBody: { padding: spacing.lg },
  confirmHeader: { alignItems: 'center', padding: spacing.xxl },
  confirmCheck: { fontSize: 56, marginBottom: spacing.md },
  confirmTitle: { fontSize: 22, fontWeight: '700', color: colors.black, textAlign: 'center' },
  confirmSub: { fontSize: 14, color: colors.gray, marginTop: 6, textAlign: 'center' },
  codeCard: { backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing.xxl, alignItems: 'center', ...shadow.md, marginBottom: spacing.lg },
  codeEmoji: { fontSize: 48, marginBottom: spacing.md },
  code: { fontSize: 32, fontWeight: '700', color: colors.black, letterSpacing: 6, marginBottom: spacing.sm },
  codeSub: { fontSize: 13, color: colors.gray },
  infoCard: { backgroundColor: colors.white, borderRadius: radius.xl, overflow: 'hidden', ...shadow.sm, marginBottom: spacing.lg },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  infoIcon: { fontSize: 20, width: 28 },
  infoLabel: { fontSize: 12, color: colors.gray },
  infoValue: { fontSize: 14, fontWeight: '600', color: colors.black, marginTop: 2 },
  infoDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 60 },
  cancelBtn: { borderWidth: 1.5, borderColor: colors.danger, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center' },
  cancelText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});

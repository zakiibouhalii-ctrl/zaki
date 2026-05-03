import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet,
  SafeAreaView, Image, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, FlatList
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { useLangStore, useOffersStore } from '../../store';
import { createOffer, getMyOffers, deleteOffer, toggleOfferStatus } from '../../services/api';
import { colors, spacing, radius, shadow } from '../../theme';

const CATS = ['bakery', 'grocery', 'restaurant', 'caterer', 'other'];
const TIMES = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];
const CAT_EMOJI = { bakery: '🥖', grocery: '🥦', restaurant: '🍽', caterer: '🥘', other: '📦' };

// ─── PUBLISH OFFER ───────────────────────────────────────────────
export function PublishOfferScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { addOffer } = useOffersStore();
  const [photo, setPhoto] = useState(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('');
  const [cat, setCat] = useState('');
  const [expiry, setExpiry] = useState('20:00');
  const [desc, setDesc] = useState('');
  const [loading, setLoading] = useState(false);
  const isDon = price === '0' || price === '';

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('', t('errors.required')); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [4, 3], quality: 0.8,
    });
    if (!result.canceled) setPhoto(result.assets[0]);
  };

  const validate = () => {
    if (!photo) return t('errors.photo');
    if (!title.trim()) return t('errors.required');
    if (!qty || isNaN(parseInt(qty))) return t('errors.qty');
    if (!cat) return t('errors.required');
    return null;
  };

  const handlePublish = async () => {
    const err = validate();
    if (err) { Alert.alert('', err); return; }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('photo', { uri: photo.uri, type: 'image/jpeg', name: 'offer.jpg' });
      formData.append('title', title.trim());
      formData.append('price', price === '' ? '0' : price);
      formData.append('quantity', qty);
      formData.append('category', cat);
      formData.append('expires_at', expiry);
      formData.append('description', desc.trim());
      const res = await createOffer(formData);
      addOffer(res.data.offer);
      Alert.alert('✅', t('publish.submit'), [
        { text: t('common.ok'), onPress: () => navigation.navigate('MyOffers') }
      ]);
    } catch { Alert.alert('', t('errors.generic')); }
    finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.lightGray }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.headerBack}>{isRTL ? '›' : '‹'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('publish.title')}</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
          {/* Photo */}
          <TouchableOpacity style={[styles.photoBox, photo && { padding: 0, borderStyle: 'solid' }]} onPress={pickImage}>
            {photo
              ? <Image source={{ uri: photo.uri }} style={styles.photoImg} />
              : <><Text style={{ fontSize: 32 }}>📷</Text>
                  <Text style={styles.photoLabel}>{t('publish.photo')}</Text>
                  <Text style={styles.photoSub}>{t('publish.photoSub')}</Text></>
            }
          </TouchableOpacity>

          <View style={styles.field}>
            <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('publish.name')}</Text>
            <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]}
              placeholder={t('publish.namePh')} placeholderTextColor={colors.textHint}
              value={title} onChangeText={setTitle} maxLength={80} />
          </View>

          <View style={styles.row}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('publish.price')}</Text>
              <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]}
                placeholder={t('publish.priceHint')} placeholderTextColor={colors.textHint}
                keyboardType="numeric" value={price} onChangeText={setPrice} />
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('publish.qty')}</Text>
              <TextInput style={[styles.input, isRTL && { textAlign: 'right' }]}
                placeholder="5" placeholderTextColor={colors.textHint}
                keyboardType="numeric" value={qty} onChangeText={setQty} />
            </View>
          </View>

          {isDon && <View style={styles.donBanner}><Text style={styles.donText}>❤️ {t('publish.donBanner')}</Text></View>}

          <View style={styles.field}>
            <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('publish.cat')}</Text>
            <View style={styles.catGrid}>
              {CATS.map((c) => (
                <TouchableOpacity key={c} style={[styles.catBtn, cat === c && styles.catBtnActive]} onPress={() => setCat(c)}>
                  <Text style={styles.catBtnEmoji}>{CAT_EMOJI[c]}</Text>
                  <Text style={[styles.catBtnText, cat === c && { color: colors.white }]}>{t(`cats.${c}`)}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('publish.expiry')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {TIMES.map((tm) => (
                <TouchableOpacity key={tm} style={[styles.timeBtn, expiry === tm && styles.timeBtnActive]} onPress={() => setExpiry(tm)}>
                  <Text style={[styles.timeBtnText, expiry === tm && { color: colors.white }]}>{tm}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, isRTL && { textAlign: 'right' }]}>{t('publish.desc')}</Text>
            <TextInput style={[styles.input, styles.textarea, isRTL && { textAlign: 'right' }]}
              placeholder={t('publish.descPh')} placeholderTextColor={colors.textHint}
              value={desc} onChangeText={setDesc} multiline numberOfLines={3} maxLength={300} />
          </View>

          <View style={styles.charter}>
            <Text style={styles.charterText}>⚠️ {t('publish.charter')}</Text>
          </View>

          <TouchableOpacity style={[styles.submitBtn, loading && { opacity: 0.7 }]} onPress={handlePublish} disabled={loading}>
            {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.submitText}>{t('publish.submit')}</Text>}
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── MY OFFERS ───────────────────────────────────────────────────
export function MyOffersScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { myOffers, setMyOffers, removeOffer } = useOffersStore();
  const [tab, setTab] = useState('active');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyOffers().then(res => setMyOffers(res.data.offers)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const active = myOffers.filter(o => o.status === 'active' || o.status === 'paused');
  const expired = myOffers.filter(o => o.status === 'expired' || o.status === 'completed');
  const displayed = tab === 'active' ? active : expired;
  const totalKg = myOffers.reduce((s, o) => s + (o.confirmed_count || 0) * 0.5, 0).toFixed(1);
  const totalSales = myOffers.reduce((s, o) => s + (o.confirmed_count || 0), 0);

  const handleDelete = (id) => {
    Alert.alert(t('myOffers.delete'), '', [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('myOffers.delete'), style: 'destructive', onPress: async () => { await deleteOffer(id).catch(() => {}); removeOffer(id); } },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.lightGray }}>
      <View style={[styles.header, isRTL && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.headerBack}>{isRTL ? '›' : '‹'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('myOffers.title')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('PublishOffer')}>
          <Text style={styles.addBtn}>＋</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        {[
          { val: active.length, lbl: t('myOffers.active') },
          { val: `${totalKg} kg`, lbl: t('myOffers.kgSaved') },
          { val: totalSales, lbl: t('myOffers.sales') },
        ].map((s, i) => (
          <View key={i} style={[styles.statCard, shadow.sm]}>
            <Text style={styles.statVal}>{s.val}</Text>
            <Text style={styles.statLbl}>{s.lbl}</Text>
          </View>
        ))}
      </View>

      <View style={styles.tabRow}>
        {['active', 'expired'].map((tb) => (
          <TouchableOpacity key={tb} style={[styles.tabBtn, tab === tb && styles.tabBtnActive]} onPress={() => setTab(tb)}>
            <Text style={[styles.tabText, tab === tb && styles.tabTextActive]}>{t(`myOffers.${tb}`)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading
        ? <ActivityIndicator color={colors.primary} style={{ marginTop: 60 }} />
        : <FlatList
            data={displayed}
            keyExtractor={(item) => item.id?.toString()}
            contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingTop: 60 }}>
                <Text style={{ fontSize: 40 }}>📭</Text>
                <Text style={{ fontSize: 15, color: colors.gray, marginTop: 12 }}>Aucune offre</Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={[styles.offerCard, shadow.sm]}>
                <View style={[styles.offerCardImg, { backgroundColor: '#FDEEC9' }]}>
                  <Text style={{ fontSize: 28 }}>{CAT_EMOJI[item.category] || '🛍'}</Text>
                </View>
                <View style={{ flex: 1, padding: spacing.md }}>
                  <View style={[styles.offerCardTop, isRTL && { flexDirection: 'row-reverse' }]}>
                    <Text style={styles.offerCardTitle} numberOfLines={1}>{item.title}</Text>
                    <View style={[styles.statusBadge,
                      item.status === 'active' && { backgroundColor: colors.primaryLight },
                      item.status === 'paused' && { backgroundColor: colors.orangeLight },
                    ]}>
                      <Text style={[styles.statusText,
                        item.status === 'active' && { color: colors.primaryDark },
                        item.status === 'paused' && { color: colors.orange },
                      ]}>{item.status === 'active' ? t('myOffers.sActive') : item.status === 'paused' ? t('myOffers.sPaused') : t('myOffers.sExpired')}</Text>
                    </View>
                  </View>
                  <Text style={styles.offerCardMeta}>
                    {item.reservations_count || 0} {t('myOffers.reservations')} · {item.price === 0 ? t('offer.free') : `${item.price} DA`}
                  </Text>
                  {tab === 'active' && (
                    <View style={[styles.offerCardActions, isRTL && { flexDirection: 'row-reverse' }]}>
                      <TouchableOpacity style={styles.actionBtn}
                        onPress={() => toggleOfferStatus(item.id, item.status === 'active' ? 'paused' : 'active')}>
                        <Text style={styles.actionBtnText}>{item.status === 'active' ? t('myOffers.pause') : '▶'}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionBtn, { borderColor: colors.danger }]} onPress={() => handleDelete(item.id)}>
                        <Text style={[styles.actionBtnText, { color: colors.danger }]}>{t('myOffers.delete')}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            )}
          />
      }
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, backgroundColor: colors.white, ...shadow.sm },
  headerBack: { fontSize: 26, color: colors.black, fontWeight: '600', width: 32 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.black },
  addBtn: { fontSize: 24, color: colors.primary, fontWeight: '700', width: 32, textAlign: 'right' },
  form: { padding: spacing.lg },
  photoBox: { height: 150, borderRadius: radius.xl, borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.lg, backgroundColor: colors.white, overflow: 'hidden' },
  photoImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  photoLabel: { fontSize: 14, fontWeight: '600', color: colors.black },
  photoSub: { fontSize: 11, color: colors.gray },
  field: { marginBottom: spacing.lg },
  label: { fontSize: 13, fontWeight: '600', color: colors.gray, marginBottom: spacing.sm },
  input: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 0.5, borderColor: colors.border, padding: spacing.md, fontSize: 14, color: colors.black },
  textarea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: spacing.md },
  donBanner: { backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
  donText: { fontSize: 13, color: colors.primaryDark, fontWeight: '600' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  catBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  catBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catBtnEmoji: { fontSize: 14 },
  catBtnText: { fontSize: 12, fontWeight: '500', color: colors.gray },
  timeBtn: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  timeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  timeBtnText: { fontSize: 13, fontWeight: '500', color: colors.gray },
  charter: { backgroundColor: colors.orangeLight, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg, borderLeftWidth: 3, borderLeftColor: colors.orange },
  charterText: { fontSize: 12, color: '#7a4800', lineHeight: 18 },
  submitBtn: { backgroundColor: colors.primary, borderRadius: radius.full, padding: spacing.lg, alignItems: 'center', ...shadow.md },
  submitText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  statCard: { flex: 1, backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.md, alignItems: 'center' },
  statVal: { fontSize: 20, fontWeight: '700', color: colors.primary },
  statLbl: { fontSize: 10, color: colors.gray, marginTop: 2, textAlign: 'center' },
  tabRow: { flexDirection: 'row', marginHorizontal: spacing.md, backgroundColor: colors.border, borderRadius: radius.full, padding: 3, marginBottom: spacing.sm },
  tabBtn: { flex: 1, padding: spacing.sm, borderRadius: radius.full, alignItems: 'center' },
  tabBtnActive: { backgroundColor: colors.white, ...shadow.sm },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.gray },
  tabTextActive: { color: colors.black },
  offerCard: { backgroundColor: colors.white, borderRadius: radius.lg, flexDirection: 'row', overflow: 'hidden' },
  offerCardImg: { width: 80, alignItems: 'center', justifyContent: 'center' },
  offerCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  offerCardTitle: { fontSize: 14, fontWeight: '700', color: colors.black, flex: 1 },
  statusBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, backgroundColor: '#F0F0F0' },
  statusText: { fontSize: 10, fontWeight: '700', color: colors.gray },
  offerCardMeta: { fontSize: 12, color: colors.gray, marginBottom: spacing.sm },
  offerCardActions: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 5 },
  actionBtnText: { fontSize: 11, fontWeight: '600', color: colors.gray },
});

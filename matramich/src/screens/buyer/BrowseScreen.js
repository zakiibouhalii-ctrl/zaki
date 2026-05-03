import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, SafeAreaView, ActivityIndicator, TextInput
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLangStore } from '../../store';
import { getFavorites, toggleFavorite, getOffers } from '../../services/api';
import { colors, spacing, radius, shadow } from '../../theme';

const BG = ['#FDEEC9', '#FCE8E8', '#E8F0FD', '#E8F8EE'];
const EMOJI = { bakery: '🥖', grocery: '🥦', restaurant: '🍽', caterer: '🥘', other: '📦' };

function OfferRow({ offer, onPress, onToggleFav, isFav, isRTL, t }) {
  const bg = BG[offer.id % BG.length];
  return (
    <TouchableOpacity style={[styles.card, shadow.sm]} onPress={onPress} activeOpacity={0.88}>
      <View style={[styles.cardImg, { backgroundColor: bg }]}>
        <Text style={{ fontSize: 28 }}>{EMOJI[offer.category] || '🛍'}</Text>
      </View>
      <View style={[styles.cardBody, isRTL && { alignItems: 'flex-end' }]}>
        <Text style={styles.shopName} numberOfLines={1}>{offer.shop_name}</Text>
        <Text style={styles.offerType}>{offer.title}</Text>
        <Text style={styles.offerDist}>⭐ {offer.shop_rating || '4.8'} · {offer.distance_m || 0}m</Text>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.priceNew}>{offer.price === 0 ? t('offer.free') : `${offer.price} DA`}</Text>
        {offer.original_price > offer.price && (
          <Text style={styles.priceOld}>{offer.original_price} DA</Text>
        )}
        <TouchableOpacity onPress={() => onToggleFav(offer.id)} style={styles.favBtn}>
          <Text style={{ fontSize: 18 }}>{isFav ? '❤️' : '🤍'}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

// ─── FAVORITES SCREEN ───────────────────────────────────────────
export function FavoritesScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getFavorites()
      .then(res => setFavorites(res.data.favorites || []))
      .catch(() => setFavorites([]))
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async (offerId) => {
    await toggleFavorite(offerId);
    setFavorites(prev => prev.filter(f => f.id !== offerId));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>{t('tabs.favorites')}</Text>
      </View>

      {loading
        ? <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
        : (
          <FlatList
            data={favorites}
            keyExtractor={(i) => i.id?.toString()}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={{ fontSize: 52, marginBottom: 16 }}>🤍</Text>
                <Text style={styles.emptyTitle}>{t('tabs.favorites')}</Text>
                <Text style={styles.emptySub}>Sauvegardez vos offres préférées ici</Text>
              </View>
            }
            renderItem={({ item }) => (
              <OfferRow
                offer={item} isFav t={t} isRTL={isRTL}
                onPress={() => navigation.navigate('OfferDetail', { offer: item })}
                onToggleFav={handleToggle}
              />
            )}
          />
        )
      }
    </SafeAreaView>
  );
}

// ─── BROWSE SCREEN (Parcourir) ───────────────────────────────────
export function BrowseScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const [offers, setOffers] = useState([]);
  const [favorites, setFavorites] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('list');

  useEffect(() => {
    Promise.all([
      getOffers({ lat: 36.7538, lng: 3.0588, radius: 5000 }),
      getFavorites(),
    ]).then(([offersRes, favsRes]) => {
      setOffers(offersRes.data.offers || []);
      setFavorites(new Set((favsRes.data.favorites || []).map(f => f.id)));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleToggleFav = async (offerId) => {
    await toggleFavorite(offerId);
    setFavorites(prev => {
      const next = new Set(prev);
      next.has(offerId) ? next.delete(offerId) : next.add(offerId);
      return next;
    });
  };

  const filtered = offers.filter(o =>
    !search || o.shop_name?.toLowerCase().includes(search.toLowerCase()) ||
    o.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Search */}
      <View style={styles.searchBarWrap}>
        <View style={[styles.searchBar, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={{ fontSize: 16 }}>🔍</Text>
          <TextInput
            style={[{ flex: 1, fontSize: 14, color: colors.black }, isRTL && { textAlign: 'right' }]}
            placeholder={t('home.search')}
            placeholderTextColor={colors.textHint}
            value={search} onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={{ fontSize: 16, color: colors.gray }}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity style={styles.filterIconBtn}>
          <Text style={{ fontSize: 18 }}>📍</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.filterIconBtn}>
          <Text style={{ fontSize: 18 }}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* Toggle Liste / Carte */}
      <View style={styles.toggle}>
        {['list', 'map'].map((mode) => (
          <TouchableOpacity key={mode}
            style={[styles.toggleBtn, viewMode === mode && styles.toggleBtnActive]}
            onPress={() => setViewMode(mode)}>
            <Text style={[styles.toggleText, viewMode === mode && styles.toggleTextActive]}>
              {t(`home.${mode}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading
        ? <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
        : (
          <FlatList
            data={filtered}
            keyExtractor={(i) => i.id?.toString()}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={{ fontSize: 52, marginBottom: 16 }}>🔍</Text>
                <Text style={styles.emptyTitle}>{t('home.noOffers')}</Text>
                <Text style={styles.emptySub}>{t('home.noOffersSub')}</Text>
              </View>
            }
            renderItem={({ item }) => (
              <OfferRow
                offer={item} t={t} isRTL={isRTL}
                isFav={favorites.has(item.id)}
                onPress={() => navigation.navigate('OfferDetail', { offer: item })}
                onToggleFav={handleToggleFav}
              />
            )}
          />
        )
      }
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.lightGray },
  pageHeader: { backgroundColor: colors.white, padding: spacing.lg, ...shadow.sm },
  pageTitle: { fontSize: 22, fontWeight: '700', color: colors.black },
  searchBarWrap: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.white, ...shadow.sm },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.lightGray, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  filterIconBtn: { width: 44, height: 44, backgroundColor: colors.lightGray, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  toggle: { flexDirection: 'row', margin: spacing.md, backgroundColor: colors.primaryLight, borderRadius: radius.full, padding: 3 },
  toggleBtn: { flex: 1, padding: spacing.sm, borderRadius: radius.full, alignItems: 'center' },
  toggleBtnActive: { backgroundColor: colors.primaryDark },
  toggleText: { fontSize: 14, fontWeight: '600', color: colors.primaryDark },
  toggleTextActive: { color: colors.white },
  list: { padding: spacing.md, gap: spacing.md },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, flexDirection: 'row', overflow: 'hidden' },
  cardImg: { width: 86, height: 86, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, padding: spacing.md, justifyContent: 'center' },
  shopName: { fontSize: 14, fontWeight: '700', color: colors.black },
  offerType: { fontSize: 12, color: colors.primary, fontWeight: '500', marginTop: 2 },
  offerDist: { fontSize: 11, color: colors.gray, marginTop: 3 },
  cardRight: { padding: spacing.md, alignItems: 'flex-end', justifyContent: 'center', gap: 3 },
  priceNew: { fontSize: 14, fontWeight: '700', color: colors.black },
  priceOld: { fontSize: 11, color: colors.textHint, textDecorationLine: 'line-through' },
  favBtn: { marginTop: 4 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: colors.black },
  emptySub: { fontSize: 13, color: colors.gray, marginTop: 6 },
});

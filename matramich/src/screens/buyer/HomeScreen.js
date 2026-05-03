import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  TextInput, RefreshControl, ActivityIndicator, SafeAreaView
} from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { useOffersStore, useLangStore } from '../../store';
import { getOffers } from '../../services/api';
import { colors, spacing, radius, shadow } from '../../theme';

const CATS = ['all', 'bakery', 'grocery', 'restaurant', 'caterer', 'other'];
const CAT_EMOJI = { all: '🛍', bakery: '🥖', grocery: '🥦', restaurant: '🍽', caterer: '🥘', other: '📦' };
const OFFER_COLORS = ['#FDEEC9', '#FCE8E8', '#E8F0FD', '#E8F8EE', '#F3E8FD'];

function OfferCard({ offer, onPress, isRTL }) {
  const { t } = useTranslation();
  const isDon = offer.price === 0;
  const discount = offer.original_price
    ? Math.round(((offer.original_price - offer.price) / offer.original_price) * 100) : 0;
  const dist = offer.distance_m < 1000
    ? `${Math.round(offer.distance_m)} ${t('offer.m')}`
    : `${(offer.distance_m / 1000).toFixed(1)} ${t('offer.km')}`;
  const bgColor = OFFER_COLORS[offer.id % OFFER_COLORS.length] || OFFER_COLORS[0];

  return (
    <TouchableOpacity style={[styles.card, shadow.sm]} onPress={onPress} activeOpacity={0.88}>
      <View style={[styles.cardImg, { backgroundColor: bgColor }]}>
        <Text style={styles.cardEmoji}>{CAT_EMOJI[offer.category] || '🛍'}</Text>
        {discount > 0 && !isDon && (
          <View style={styles.discBadge}>
            <Text style={styles.discText}>-{discount}%</Text>
          </View>
        )}
        {isDon && (
          <View style={[styles.discBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.discText}>Don</Text>
          </View>
        )}
      </View>
      <View style={[styles.cardBody, isRTL && { alignItems: 'flex-end' }]}>
        <Text style={styles.cardShop} numberOfLines={1}>{offer.shop_name}</Text>
        <Text style={[styles.cardType, { color: colors.primary }]}>{t('offer.reserve')}</Text>
        <View style={[styles.cardMeta, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.cardDist}>⭐ {offer.shop_rating || '4.8'} · {dist}</Text>
        </View>
      </View>
      <View style={styles.cardPrice}>
        <Text style={[styles.priceNew, isDon && { color: colors.primaryDark, fontSize: 13 }]}>
          {isDon ? t('offer.free') : `${offer.price} ${t('common.da')}`}
        </Text>
        {!isDon && offer.original_price > offer.price && (
          <Text style={styles.priceOld}>{offer.original_price} DA</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen({ navigation }) {
  const { t } = useTranslation();
  const { isRTL } = useLangStore();
  const { offers, setOffers, filters, setFilters, viewMode, setViewMode, isLoading, setLoading } = useOffersStore();
  const [location, setLocation] = useState(null);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setLocation(loc.coords);
        load(loc.coords);
      }
    })();
  }, []);

  const load = useCallback(async (coords = location) => {
    if (!coords) return;
    setLoading(true);
    try {
      const res = await getOffers({
        lat: coords.latitude, lng: coords.longitude,
        radius: filters.radius,
        category: filters.category === 'all' ? null : filters.category,
      });
      setOffers(res.data.offers);
    } catch { console.warn('Load offers error'); }
    finally { setLoading(false); setRefreshing(false); }
  }, [location, filters]);

  const filtered = offers.filter(o =>
    !search || o.shop_name?.toLowerCase().includes(search.toLowerCase()) ||
    o.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Search Bar */}
      <View style={styles.searchBar}>
        <View style={[styles.searchInput, isRTL && { flexDirection: 'row-reverse' }]}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchText, isRTL && { textAlign: 'right' }]}
            placeholder={t('home.search')}
            placeholderTextColor={colors.textHint}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity style={styles.filterBtn}>
          <Text style={styles.filterIcon}>⚙️</Text>
        </TouchableOpacity>
      </View>

      {/* Toggle Liste / Carte */}
      <View style={styles.toggleRow}>
        {['list', 'map'].map((mode) => (
          <TouchableOpacity
            key={mode}
            style={[styles.toggleBtn, viewMode === mode && styles.toggleBtnActive]}
            onPress={() => setViewMode(mode)}
          >
            <Text style={[styles.toggleText, viewMode === mode && styles.toggleTextActive]}>
              {t(`home.${mode}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Categories */}
      <FlatList
        horizontal showsHorizontalScrollIndicator={false}
        data={CATS}
        keyExtractor={(i) => i}
        contentContainerStyle={styles.catsContainer}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.cat, filters.category === item && styles.catActive]}
            onPress={() => { setFilters({ category: item }); load(); }}
          >
            <Text style={styles.catEmoji}>{CAT_EMOJI[item]}</Text>
            <Text style={[styles.catText, filters.category === item && styles.catTextActive]}>
              {t(`cats.${item}`)}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* MAP VIEW */}
      {viewMode === 'map' && location ? (
        <MapView
          style={{ flex: 1 }}
          initialRegion={{ latitude: location.latitude, longitude: location.longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
          showsUserLocation
        >
          {filtered.map((offer) => (
            <Marker
              key={offer.id}
              coordinate={{ latitude: offer.lat, longitude: offer.lng }}
              onPress={() => navigation.navigate('OfferDetail', { offer })}
            >
              <View style={styles.mapPin}>
                <Text style={styles.mapPinText}>{offer.price === 0 ? 'Don' : `${offer.price} DA`}</Text>
              </View>
            </Marker>
          ))}
          <Circle center={location} radius={filters.radius} strokeColor={colors.primary} fillColor="rgba(46,204,113,0.08)" />
        </MapView>
      ) : (
        /* LIST VIEW */
        isLoading && !refreshing ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id?.toString()}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
            ListHeaderComponent={
              <View style={[styles.sectionRow, isRTL && { flexDirection: 'row-reverse' }]}>
                <Text style={styles.sectionTitle}>{t('home.nearYou')}</Text>
                <TouchableOpacity><Text style={styles.seeAll}>{t('home.seeAll')}</Text></TouchableOpacity>
              </View>
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={{ fontSize: 48, marginBottom: 16 }}>🔍</Text>
                <Text style={styles.emptyTitle}>{t('home.noOffers')}</Text>
                <Text style={styles.emptySub}>{t('home.noOffersSub')}</Text>
              </View>
            }
            renderItem={({ item }) => (
              <OfferCard offer={item} isRTL={isRTL} onPress={() => navigation.navigate('OfferDetail', { offer: item })} />
            )}
          />
        )
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.lightGray },
  searchBar: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.white, ...shadow.sm },
  searchInput: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.lightGray, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  searchIcon: { fontSize: 16 },
  searchText: { flex: 1, fontSize: 14, color: colors.black },
  filterBtn: { width: 44, height: 44, backgroundColor: colors.lightGray, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  filterIcon: { fontSize: 18 },
  toggleRow: { flexDirection: 'row', margin: spacing.md, backgroundColor: colors.primaryLight, borderRadius: radius.full, padding: 3 },
  toggleBtn: { flex: 1, padding: spacing.sm, borderRadius: radius.full, alignItems: 'center' },
  toggleBtnActive: { backgroundColor: colors.primaryDark },
  toggleText: { fontSize: 14, fontWeight: '600', color: colors.primaryDark },
  toggleTextActive: { color: colors.white },
  catsContainer: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: spacing.sm },
  cat: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, ...shadow.sm },
  catActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catEmoji: { fontSize: 14 },
  catText: { fontSize: 12, fontWeight: '500', color: colors.gray },
  catTextActive: { color: colors.white },
  list: { padding: spacing.md, gap: spacing.md },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.black },
  seeAll: { fontSize: 13, color: colors.primary, fontWeight: '600' },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', flexDirection: 'row' },
  cardImg: { width: 90, height: 90, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cardEmoji: { fontSize: 36 },
  discBadge: { position: 'absolute', bottom: 6, right: 6, backgroundColor: colors.orange, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 },
  discText: { color: colors.white, fontSize: 10, fontWeight: '700' },
  cardBody: { flex: 1, padding: spacing.md, justifyContent: 'center' },
  cardShop: { fontSize: 14, fontWeight: '700', color: colors.black, marginBottom: 2 },
  cardType: { fontSize: 12, fontWeight: '500', marginBottom: 4 },
  cardMeta: { flexDirection: 'row' },
  cardDist: { fontSize: 11, color: colors.gray },
  cardPrice: { padding: spacing.md, justifyContent: 'center', alignItems: 'flex-end' },
  priceNew: { fontSize: 15, fontWeight: '700', color: colors.black },
  priceOld: { fontSize: 11, color: colors.textHint, textDecorationLine: 'line-through' },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.black },
  emptySub: { fontSize: 13, color: colors.gray, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
  mapPin: { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full, ...shadow.md },
  mapPinText: { color: colors.white, fontSize: 11, fontWeight: '700' },
});

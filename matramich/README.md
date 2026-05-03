# 🛍 Matramich — Ne jette plus. Sauve.
## Application anti-gaspi alimentaire · Algérie

---

## 📁 Structure complète du projet

```
matramich/
├── index.js                          ← Point d'entrée React Native
├── app.json                          ← Config Expo (iOS + Android)
├── package.json
├── docker-compose.yml
│
├── src/
│   ├── i18n/
│   │   └── index.js                  ← Traductions FR / AR / EN
│   ├── store/
│   │   └── index.js                  ← Zustand (auth, lang, offers, reservations, profile)
│   ├── services/
│   │   └── api.js                    ← Tous les appels HTTP
│   ├── theme/
│   │   └── index.js                  ← Couleurs, spacing, radius, shadow
│   └── screens/
│       ├── auth/
│       │   ├── LanguageScreen.js     ← Choix FR/AR/EN au 1er lancement
│       │   ├── OnboardingScreen.js   ← 3 slides d'intro
│       │   └── LoginScreen.js        ← Login OTP + Vérification code
│       ├── buyer/
│       │   ├── HomeScreen.js         ← Accueil (Liste + Carte toggle)
│       │   ├── BrowseScreen.js       ← Parcourir + Favoris
│       │   └── OfferDetailScreen.js  ← Détail offre + Confirmation QR
│       ├── seller/
│       │   └── SellerScreens.js      ← PublishOffer + MyOffers
│       └── shared/
│           ├── ProfileScreen.js      ← Profil (stats CO2, économies, invite)
│           └── AccountScreen.js      ← Gestion de compte (style TGTG)
│
└── backend/
    ├── server.js                     ← Express app principale
    ├── schema.sql                    ← PostgreSQL + PostGIS complet
    ├── .env.example                  ← Variables d'environnement
    ├── middleware/
    │   └── auth.js                   ← JWT middleware
    └── routes/
        ├── auth.js                   ← OTP SMS + login
        ├── offers.js                 ← CRUD offres + géolocalisation
        └── all_routes.js             ← Réservations + Users + Favoris
```

---

## 🚀 Démarrage rapide

### 1. Backend (Docker)
```bash
cd matramich
cp backend/.env.example backend/.env
# Éditer les valeurs dans backend/.env

docker-compose up -d
# ✅ PostgreSQL + API disponibles

curl http://localhost:3000/health
# → {"status":"ok","version":"1.0.0","app":"matramich"}
```

### 2. Frontend React Native
```bash
npm install
npx expo start

# Scanner le QR avec Expo Go (iOS / Android)
# ou appuyer sur 'a' pour Android / 'i' pour iOS simulator
```

---

## 📱 Écrans disponibles

| Écran | Description |
|-------|-------------|
| `LanguageScreen` | Choix FR / عربي / EN au premier lancement |
| `OnboardingScreen` | 3 slides d'introduction avec pagination |
| `LoginScreen` | Numéro algérien + choix Acheteur/Vendeur |
| `OTPScreen` | Vérification code SMS 4 chiffres |
| `HomeScreen` | Liste + Carte toggle, filtres par catégorie |
| `BrowseScreen` | Explorer avec search + favoris toggle |
| `OfferDetailScreen` | Photo, prix, vendeur, badges, bouton réserver |
| `ConfirmationScreen` | Code QR de retrait + infos pickup |
| `FavoritesScreen` | Offres sauvegardées |
| `PublishOfferScreen` | Formulaire vendeur complet |
| `MyOffersScreen` | Dashboard vendeur + stats + gestion |
| `ProfileScreen` | Stats CO2, économies, invite amis (style TGTG) |
| `AccountScreen` | Gestion compte complète (style TGTG exact) |

---

## 🌍 Internationalisation (i18n)

L'app supporte **3 langues** avec `react-i18next` :

| Langue | Code | RTL |
|--------|------|-----|
| Français | `fr` | Non |
| العربية | `ar` | **Oui** |
| English | `en` | Non |

```javascript
// Changer la langue
const { setLang } = useLangStore();
setLang('ar'); // Bascule automatiquement en RTL
```

---

## 🔌 API Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/v1/auth/send-otp` | — | Envoie OTP SMS |
| POST | `/v1/auth/verify-otp` | — | Vérifie → JWT 30j |
| GET | `/v1/offers?lat=&lng=&radius=` | — | Offres géolocalisées |
| GET | `/v1/offers/mine` | ✅ | Mes offres (vendeur) |
| POST | `/v1/offers` | ✅ | Créer une offre |
| PATCH | `/v1/offers/:id/status` | ✅ | Pause/active/terminer |
| DELETE | `/v1/offers/:id` | ✅ | Supprimer |
| POST | `/v1/reservations` | ✅ | Réserver |
| GET | `/v1/reservations/mine` | ✅ | Mes réservations |
| PATCH | `/v1/reservations/:id/confirm` | ✅ | Confirmer retrait |
| PATCH | `/v1/reservations/:id/cancel` | ✅ | Annuler |
| GET | `/v1/users/me` | ✅ | Mon profil |
| GET | `/v1/users/me/stats` | ✅ | Stats CO2, économies |
| POST | `/v1/users/:id/reviews` | ✅ | Noter un vendeur |
| GET | `/v1/favorites` | ✅ | Mes favoris |
| POST | `/v1/favorites/toggle` | ✅ | Ajouter/retirer |

---

## 🎨 Charte graphique

| Élément | Valeur |
|---------|--------|
| Couleur principale | `#2ECC71` vert |
| Couleur accent | `#F39C12` orange |
| Typographie | Poppins (mobile) · Noto Sans Arabic (AR) |
| Logo | matra**mich** (bold, "mich" en vert) |
| Slogan | "Ne jette plus. Sauve." |

---

## 🏪 Déploiement App Stores

### iOS (App Store)
```bash
npx eas build --platform ios --profile production
npx eas submit --platform ios
```

### Android (Google Play)
```bash
npx eas build --platform android --profile production
npx eas submit --platform android
```

> Bundle ID: `dz.matramich.app`

---

## 📊 Stack technique

| Composant | Technologie |
|-----------|-------------|
| Frontend | React Native + Expo 51 |
| Navigation | React Navigation 6 |
| State | Zustand |
| i18n | react-i18next (FR/AR/EN + RTL) |
| Cartes | react-native-maps + PostGIS |
| Auth | JWT 30j + OTP SMS Twilio |
| Backend | Node.js + Express |
| Base de données | PostgreSQL 15 + PostGIS |
| Images | Cloudflare R2 + sharp |
| Push | Firebase Cloud Messaging |
| Hébergement | Hetzner VPS / Railway |

---

*Matramich v1.0.0 — Ne jette plus. Sauve. 🛍*

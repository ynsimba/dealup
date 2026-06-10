# DEALUP — Marketplace Platform

DEALUP est une Progressive Web App (PWA) marketplace full-stack permettant d'acheter, vendre et louer des produits en ligne avec vérification d'identité (KYC) obligatoire.

## Stack technique

| Couche | Technologies |
|--------|-------------|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4 |
| UI/UX | Framer Motion, Lucide Icons, Sonner (toasts) |
| State | Zustand, TanStack Query |
| Forms | React Hook Form + Zod |
| Backend | Supabase (PostgreSQL, Auth, Storage, Realtime) |
| PWA | vite-plugin-pwa, Workbox |

## Fonctionnalités

- **Authentification** — Inscription, connexion, reset password, sessions sécurisées
- **KYC obligatoire** — Vérification d'identité avant publication/messagerie
- **Marketplace** — Annonces vente/location avec modération admin
- **Messagerie temps réel** — Chat buyer/seller via Supabase Realtime
- **Recherche & filtres** — Catégorie, prix, localisation, état, tri
- **Favoris & notifications** — Temps réel avec push PWA
- **Admin dashboard** — Modération KYC, annonces, signalements
- **Dark/Light mode** — Thème persistant
- **PWA** — Installable, offline, service workers

## Démarrage rapide

### 1. Installation

```bash
npm install
cp .env.example .env
```

### 2. Configuration Supabase

**Option A — Cloud**

1. Créez un projet sur [supabase.com](https://supabase.com)
2. Copiez l'URL et la clé anon dans `.env`
3. Poussez les migrations : `npx supabase link --project-ref <ref>` puis `npx supabase db push`
4. Activez Realtime pour `messages`, `notifications`, `conversations`
5. Configurez l'authentification (email, Google OAuth) dans le Dashboard

**Option B — Local (Docker)**

```bash
npm run supabase:start
npm run supabase:reset
```

Copiez les clés affichées dans `.env`. Le schéma est défini dans `supabase/migrations/`.

### 3. Lancer le dev server

```bash
npm run dev
```

### 4. Build production

```bash
npm run build
npm run preview
```

## Structure du projet

```
dealup/
├── public/                  # Assets statiques, PWA icons
├── src/
│   ├── components/
│   │   ├── auth/            # ProtectedRoute
│   │   ├── kyc/             # KycBanner, VerifiedOnlyGate
│   │   ├── layout/          # Header, Footer, Layouts
│   │   ├── listings/        # ListingCard, SearchFilters
│   │   └── ui/              # Button, Input, Card, Badge...
│   ├── hooks/               # useAuth, useListings, useMessages
│   ├── lib/                 # supabase, schemas, utils
│   ├── pages/
│   │   ├── admin/           # Dashboard admin, KYC, modération
│   │   ├── auth/            # Login, Register, Forgot password
│   │   ├── dashboard/       # Profil, annonces, favoris, KYC
│   │   └── listings/        # Détail, création
│   ├── services/            # API Supabase (auth, kyc, listings...)
│   ├── store/               # Zustand stores
│   └── types/               # TypeScript interfaces
├── supabase/
│   └── migrations/          # Schema SQL, RLS, Storage
└── vite.config.ts           # Vite + Tailwind + PWA
```

## Architecture base de données

| Table | Description |
|-------|-------------|
| `profiles` | Profils utilisateurs (extends auth.users) |
| `categories` | 11 catégories marketplace |
| `listings` | Annonces vente/location |
| `listing_images` | Images des annonces |
| `conversations` | Conversations buyer/seller |
| `messages` | Messages temps réel |
| `favorites` | Annonces favorites |
| `notifications` | Notifications système |
| `kyc_documents` | Documents de vérification |
| `reports` | Signalements |
| `admin_logs` | Journal d'actions admin |

## Contrôle d'accès (KYC)

| Action | Non vérifié | Vérifié | Admin |
|--------|-------------|---------|-------|
| Parcourir annonces | ✅ | ✅ | ✅ |
| Favoris | ✅ | ✅ | ✅ |
| Publier annonce | ❌ | ✅ | ✅ |
| Messagerie | ❌ | ✅ | ✅ |
| Contact vendeur | ❌ | ✅ | ✅ |
| Modération | ❌ | ❌ | ✅ |

## Storage buckets

| Bucket | Accès | Usage |
|--------|-------|-------|
| `avatars` | Public | Photos de profil |
| `listings` | Public | Images d'annonces |
| `kyc-documents` | Privé | Documents KYC |
| `messages` | Privé | Images dans le chat |

## Créer un admin

Après inscription, exécutez dans Supabase SQL :

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'votre@email.com';
```

## Évolutivité future

L'architecture prépare :
- Paiements en ligne & escrow
- Recommandations IA
- Annonces sponsorisées
- Avis vendeurs
- Multi-langue
- Apps mobiles natives
- Abonnements & publicité

## Licence

Propriétaire — DEALUP © 2026

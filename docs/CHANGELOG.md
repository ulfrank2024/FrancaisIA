# CHANGELOG — FrançaisIA

## [1.6.0] — 2026-12-17 · Paiements fiabilisés et sécurité

### Ajouté
- **Ambassadeurs** : commissions calculées depuis Stripe, routes admin et suivi des parrainages
- **Admin abonnements** : argent réellement encaissé dans Stripe (total et mois en cours, remboursements déduits), frais Stripe, solde disponible / en attente, montants déjà virés ; le « MRR » devient « Prélèvements automatiques prévus / mois »

### Modifié
- Abonnement stocké dans `publicMetadata` Clerk ; services protégés par une clé interne (`INTERNAL_SECRET`)
- Dockerfiles multi-étapes, expéditeur e-mail noreply

### Corrigé
- Webhook Stripe : paiement sans compte connecté retrouvé par e-mail (sinon alerte admin) ; renouvellements, échecs, changements et annulations retrouvés par `stripeCustomerId` ou e-mail ; plan, statut et date de fin synchronisés en base
- Abonnements échus passés en « expired » ; statistiques limitées aux abonnements payants actifs
- Variables d'environnement nettoyées à la lecture (espaces et retours à la ligne cassaient Stripe, Brevo et Clerk)
- Tarifs : visiteur non connecté redirigé vers l'inscription puis vers les tarifs ; e-mail prérempli dans Stripe

### Supprimé
- Espace professeur et « Corrections de professeur en 48h » de l'offre Gold

---

## [1.5.0] — 2026-07-24 · Programme ambassadeur

### Ajouté
- Système ambassadeur : invitations, liens de parrainage avec suivi `ref`, tableau de bord ambassadeur
- Admin : page ambassadeurs (pause / réactivation rapide), liste des filleuls par ambassadeur

---

## [1.4.0] — 2026-07-07 → 07-11 · Mise en production

### Ajouté
- **Stripe en production** : clés live, liens de paiement, webhook, e-mails de confirmation, cron d'expiration
- Clerk en production
- Image OG 1200×630 pour les aperçus WhatsApp / réseaux sociaux

### Corrigé
- Pages formation (CE/EO) publiques pour les visiteurs non connectés
- Séries payantes accessibles aux abonnés
- Favicon (PNG / ICO multi-résolution)

---

## [1.3.0] — 2026-06-13 → 07-04 · Épreuves complètes et déploiement Vercel

### Ajouté
- Épreuves TCF Canada complètes : sessions EE/EO en 3 tâches, audio CO
- Landing repensée, onboarding TCF, pages légales, page paramètres
- Dashboard simplifié (4 épreuves en héros, historique compact, guide pour nouvel utilisateur)
- SEO : sitemap, robots, JSON-LD, métadonnées par page
- Dashboard super admin

### Modifié
- **IA : Anthropic remplacé par Groq** (`llama-3.3-70b-versatile`)
- Tous les services adaptés au déploiement **Vercel**
- Next.js 15 → 16 ; marque **RéussirTCF** (logo à la place de l'avatar Sophie)

### Corrigé
- Vérification de signature svix (raw Buffer), expéditeur Brevo, liens e-mail

---

## [1.2.0] — 2026-06-12 · Clerk + Prisma

### Ajouté
- **Prisma ORM** : schéma unique à la racine (`prisma/schema.prisma`) avec modèles User, Question, Result
- **Clerk Authentication** : remplacement du système JWT custom par Clerk
  - auth-service transformé en webhook handler Clerk (svix) — sync User vers Neon via Prisma
  - api-gateway utilise `@clerk/backend` pour vérifier les tokens Clerk
  - Frontend : `@clerk/nextjs` avec `ClerkProvider`, `clerkMiddleware`, `useSignIn`, `useSignUp`
  - Page register : vérification email par code (Clerk OTP)
  - Middleware Next.js pour protéger les routes automatiquement
- Dockerfiles mis à jour : build context à la racine pour accéder au schema Prisma

### Supprimé
- `bcryptjs`, `jsonwebtoken`, `redis` de auth-service (Clerk gère tout)
- `@neondatabase/serverless` dans tous les services (remplacé par Prisma Client)
- Gestion manuelle des tokens JWT (localStorage, refresh tokens)

---

## [1.1.0] — 2026-06-12 · Migration base de données

### Modifié
- Migration de Supabase vers **Neon** (PostgreSQL serverless)
- Remplacement de `@supabase/supabase-js` par `@neondatabase/serverless` dans les 3 services
- Requêtes SQL templateées (tagged template literals Neon) — plus performant et typé
- Une seule `DATABASE_URL` partagée entre les services (au lieu de 3 connexions Supabase séparées)
- Migrations SQL simplifiées (suppression des politiques RLS Supabase)
- `docker-compose.yml` mis à jour pour injecter `DATABASE_URL` dans chaque service

---

## [1.0.0] — 2026-06-12 · Fondateur Solo

### Ajouté
- Architecture microservices complète (auth, content, ai, progress)
- API Gateway Express.js avec middleware JWT
- Supabase comme base de données (PostgreSQL managé)
- Redis pour blacklist tokens et cache sessions
- Docker Compose pour l'orchestration locale
- **auth-service** : inscription, connexion, refresh token, logout (JWT HS256)
- **content-service** : banque de questions TCF Canada (CO, CE, EE, EO) + seed
- **ai-service** : intégration Claude claude-sonnet-4-6 — correction EE/EO, chat streaming, explications grammaticales
- **progress-service** : enregistrement résultats, dashboard stats, historique
- **Frontend Next.js 16** avec :
  - Page d'accueil animée (Framer Motion)
  - Inscription / Connexion
  - Dashboard avec ScoreRing et progression par section
  - Pages de pratique par compétence (QCM + expression libre avec correction IA)
  - Examen simulé complet (4 sections)
  - Chat en temps réel avec Sophie (streaming SSE)
  - Avatar IA Sophie avec 6 états d'humeur animés
- Migrations SQL Supabase pour les 3 schémas (users, questions, results)
- Sécurité : helmet, rate limiting, validation zod, CORS strict sur tous les services

### Stack
- Frontend : Next.js 16 · TypeScript · Tailwind CSS v4 · Framer Motion · DiceBear
- Backend : Node.js · Express · TypeScript
- Database : Supabase (PostgreSQL) · Redis
- IA : Anthropic Claude claude-sonnet-4-6
- Infra : Docker · Docker Compose

---

## À venir

### Prochaines versions
- [ ] Authentification OAuth (Google)
- [ ] Enregistrement vocal pour Expression Orale (EO)
- [ ] Notifications email (rappels de pratique)
- [ ] Classement communautaire

### [2.0.0] — Prévu 2027
- [ ] Application mobile React Native
- [ ] Parcours d'apprentissage personnalisé par IA
- [ ] Partenariats écoles de langue

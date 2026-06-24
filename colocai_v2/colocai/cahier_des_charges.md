# 📋 Cahier des Charges — Coloc'AI

> **Application web de mise en relation de colocataires assistée par intelligence artificielle**
> Version : 2.0 — Juin 2026

---

## 1. Présentation générale

### 1.1 Contexte et objectif

**Coloc'AI** est une plateforme web qui permet à des particuliers cherchant une colocation de se trouver mutuellement grâce à un système de matching basé sur la compatibilité de mode de vie. L'application s'inspire des applications de rencontres (swipe, like mutuel, messagerie) adaptées au contexte de la cohabitation.

### 1.2 Cibles utilisateurs

| Profil | Description |
|--------|-------------|
| **Chercheur de colocation** | Particulier souhaitant trouver un ou des colocataires compatibles dans une ou plusieurs villes cibles |
| **Administrateur** | Gestionnaire de la plateforme, disposant d'un accès complet à la gestion des utilisateurs, signalements et conversations |

### 1.3 Stack technique

| Couche | Technologie |
|--------|-------------|
| **Frontend** | React 18 + TypeScript + Vite |
| **Styling** | TailwindCSS + CSS custom (glassmorphism, dark mode) |
| **Backend** | Node.js + Express.js (ES Modules) |
| **Base de données** | MongoDB + Mongoose |
| **Authentification** | JWT (JSON Web Token) — expiration 30 jours |
| **Serveur dev** | Vite dev server (port 5173) + Express (port 3001) |

---

## 2. Architecture technique

### 2.1 Structure des dossiers

```
colocai/
├── backend/
│   ├── models/           # Schémas Mongoose (User, Match, Message, Like, Preferences, Report)
│   ├── routes/           # Endpoints Express (auth, matches, messages, admin, reports)
│   ├── middleware/       # authJwt.js, requireAdmin.js
│   └── utils/            # matchingAlgorithm.js, userCard.js, onboardingMap.js
└── src/
    ├── pages/            # Composants de page (10 pages)
    ├── services/         # api.ts (axios, tous les appels API)
    ├── contexts/         # AuthContext.tsx
    └── types/            # index.ts (types TypeScript)
```

### 2.2 Collections MongoDB

| Collection | Rôle |
|------------|------|
| `users` | Comptes utilisateurs, profil public, statut |
| `preferences` | Préférences de vie (12 critères) — 1 document par user |
| `likes` | Likes et passes (swipe) entre utilisateurs |
| `matches` | Matchs mutuels (like croisé confirmé) |
| `messages` | Messages entre deux utilisateurs matchés |
| `reports` | Signalements d'utilisateurs |

---

## 3. Modèle de données détaillé

### 3.1 User

| Champ | Type | Description |
|-------|------|-------------|
| `name` | String (requis) | Prénom et nom |
| `email` | String (requis, unique) | Email de connexion |
| `password` | String (hashé bcrypt) | Mot de passe (min. 6 caractères) |
| `avatar` | String | URL de la photo de profil principale |
| `photos` | [String] | Galerie de photos supplémentaires |
| `city` | String | Ville actuelle |
| `targetCities` | [String] | Villes recherchées pour la colocation |
| `bio` | String | Présentation personnelle |
| `job` | String | Profession |
| `budget` | String | Budget mensuel affiché |
| `age` | Number | Âge |
| `verified` | Boolean | Profil vérifié (par admin) |
| `onboardingDone` | Boolean | Quiz de préférences complété |
| `role` | Enum (`user` / `admin`) | Rôle sur la plateforme |
| `lastLogin` | Date | Date de la dernière connexion |
| `createdAt` | Date | Date d'inscription (automatique) |

### 3.2 Preferences (12 critères de matching)

| Champ | Valeurs possibles |
|-------|-------------------|
| `schedule` | `morning` / `normal` / `night` / `flexible` |
| `smoking` | `no` / `outside` / `yes` / `cannabis` |
| `cleanliness` | `extreme` / `clean` / `average` |
| `animals` | `love` / `ok` / `have` / `no` |
| `noise` | `silent` / `low` / `normal` / `party` |
| `budget` | `400-500` / `500-700` / `700-900` / `900+` |
| `cooking` | `chef` / `share` / `solo` / `never` |
| `guests` | `never` / `rarely` / `sometimes` / `often` |
| `neighborhood` | `quiet` / `center` / `trendy` |
| `workStyle` | `student` / `remote` / `office` / `hybrid` |
| `duration` | `3-6` / `6-12` / `12+` (mois) |
| `priority` | `social` / `privacy` / `clean` / `budget` |

### 3.3 Like

- `like` → User (qui a liké)
- `likedUser` → User (qui a été liké)
- `likedAt` → Date
- `passed` → Boolean (`true` si swipe gauche, `false` si swipe droit)

### 3.4 Match

- `user1`, `user2` → deux User
- `mutual` → Boolean (toujours `true` — un match non-mutuel n'est pas stocké)
- `matchedAt` → Date

### 3.5 Message

- `from`, `to` → deux User
- `text` → String (max. 4000 caractères)
- `createdAt` → Date (auto)

### 3.6 Report

- `reporter`, `reported` → deux User
- `category` → Enum : `Harcèlement` / `Spam` / `Faux profil` / `Arnaque` / `Contenu inapproprié` / `Autre`
- `comment` → String (min. 10 caractères, obligatoire)
- `status` → `pending` / `reviewed` / `dismissed`

---

## 4. Algorithme de matching

L'algorithme calcule un **score de compatibilité de 0 à 99** entre deux utilisateurs, basé sur 4 dimensions pondérées :

| Dimension | Poids | Critères évalués |
|-----------|-------|------------------|
| **Mode de vie** | 40 % | Rythme (morning/night), style de travail, tabac, durée souhaitée |
| **Propreté** | 30 % | Niveau de propreté (extreme → average) |
| **Budget** | 20 % | Chevauchement entre les fourchettes de budget |
| **Social** | 10 % | Tolérance aux invités |

**Règles de filtrage** :
- Seuls les profils avec un score ≥ 40 sont affichés dans le swipe
- Un profil passé (swipe gauche) est exclu du deck jusqu'à un reset manuel
- Un profil déjà liké n'est plus affiché

---

## 5. Fonctionnalités par page

### 5.1 Inscription / Connexion (`Register.tsx` / `Login.tsx`)

- Formulaire d'inscription : nom, email, mot de passe (min. 6 caractères)
- Vérification unicité de l'email
- Connexion avec JWT stocké en `localStorage`
- Enregistrement de la date `lastLogin` à chaque connexion
- Redirection automatique vers l'onboarding si non complété

### 5.2 Onboarding (`Onboarding.tsx`)

- Quiz de 12 questions sur le mode de vie (voir section 3.2)
- Possibilité d'ajouter : âge, bio, photos (galerie), avatar
- Sauvegarde dans la collection `Preferences`
- Marque `onboardingDone = true` après validation
- Accessible depuis le tableau de bord pour mise à jour

### 5.3 Tableau de bord (`Dashboard.tsx`)

- Vue d'ensemble du profil : avatar, nom, bio, villes cibles
- Indicateurs : nombre de matchs, score de compatibilité moyen
- Accès rapide aux différentes sections (Swipe, Matchs, Messagerie)

### 5.4 Swipe (`Swipe.tsx`)

- Affichage des profils compatibles sous forme de cartes
- **Swipe droit** (❤️) = Like
- **Swipe gauche** (✗) = Passer
- Si match mutuel → notification "C'est un match !"
- Filtre par ville cible (dropdown)
- Bouton "Réinitialiser le deck" pour ré-afficher les profils passés
- Score de compatibilité affiché sur chaque carte (ex. : "87% compatible")
- Galerie de photos avec navigation horizontale

### 5.5 Profil détaillé (`ProfileDetail.tsx`)

- Vue complète du profil d'un utilisateur
- Photos, bio, préférences de vie détaillées
- Score de compatibilité personnalisé
- Bouton "Signaler" avec formulaire (catégorie + commentaire obligatoire ≥ 10 caractères)

### 5.6 Messagerie — Liste (`Messages.tsx`)

- Liste de toutes les conversations actives (matchs ayant échangé des messages)
- Aperçu du dernier message, heure, avatar du contact

### 5.7 Messagerie — Chat (`Chat.tsx`)

- Historique de conversation entre deux utilisateurs matchés
- Envoi de messages (uniquement entre matchs mutuels)
- Affichage en bulles de chat (gauche / droite selon l'expéditeur)
- Bouton de **signalement** intégré directement dans le chat

### 5.8 Édition du profil (`EditProfile.tsx`)

- Modification : nom, avatar, photos, bio, ville, villes cibles
- Modification des réponses au quiz de préférences

---

## 6. Espace administrateur

> Accessible uniquement aux comptes avec `role: 'admin'` — URL : `/admin`

### 6.1 Tableau de bord admin — Statistiques

| Indicateur | Description |
|------------|-------------|
| Total utilisateurs | Nombre total de comptes |
| Nouveaux (7 jours) | Comptes créés lors des 7 derniers jours |
| Admins | Nombre de comptes administrateurs |
| Signalements en cours | Signalements au statut `pending` |

### 6.2 Onglet Utilisateurs

**Tableau de bord :**
- Liste complète de tous les utilisateurs (nom, email, rôle, statut, date d'inscription)
- Recherche par nom ou email
- Filtre par rôle (Tous / User / Admin)

**Actions par ligne :**
- 👁 **Voir les détails** → ouvre un modal complet avec :
  - Avatar + dernière connexion
  - Âge, ville, date d'inscription, dernière connexion
  - Bio, villes recherchées
  - Bouton "Voir profil" (ouvre le profil public dans un nouvel onglet)
  - Bouton "Promouvoir Admin" / "Rétrograder en User"
  - Bouton "Supprimer le compte" (avec confirmation)
- 🗑 **Supprimer** directement depuis le tableau

**Protections :**
- Un admin ne peut pas supprimer ou modifier son propre compte depuis ce panneau

### 6.3 Onglet Signalements

**Tableau :**
- Liste tous les signalements (signaleur, signalé, motif, commentaire, date, statut)
- Recherche par nom/email/motif/commentaire
- Filtre par statut (Tous / En attente / Traités / Rejetés)

**Actions par ligne (si `pending`) :**
- ✅ **Marquer comme traité** → passe le statut à `reviewed`
- ✗ **Rejeter** → passe le statut à `dismissed`

**Actions sur le signalé :**
- 👁 **Voir le profil complet** → modal avec toutes ses informations
- 🗑 **Supprimer son compte**

### 6.4 Onglet Conversations

**Tableau :**
- Liste toutes les conversations actives (au moins 1 message échangé)
- Affiche les deux utilisateurs (avatars + noms)
- Dernier message (aperçu + date)
- Nombre total de messages échangés
- Recherche par nom d'utilisateur

**Action :**
- 👁 **Voir la conversation** → modal style messagerie avec l'historique complet :
  - Bulles à gauche (user 1) et droite (user 2)
  - Avatars + horodatage de chaque message

---

## 7. API REST — Endpoints

### 7.1 Authentification (`/api/auth`)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `POST` | `/register` | Créer un compte |
| `POST` | `/login` | Se connecter (enregistre `lastLogin`) |
| `GET` | `/me` | Récupérer le profil connecté |
| `PUT` | `/me` | Mettre à jour son profil |

### 7.2 Matching (`/api/matches`)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/` | Liste des profils compatibles (mode browse ou swipe) |
| `GET` | `/mutual` | Mes matchs mutuels |
| `GET` | `/user/:id` | Profil détaillé d'un utilisateur |
| `POST` | `/like/:id` | Liker un profil |
| `POST` | `/pass/:id` | Passer un profil |
| `POST` | `/preferences` | Sauvegarder les préférences (onboarding) |
| `GET` | `/preferences` | Récupérer ses préférences |
| `POST` | `/reset-deck` | Réinitialiser les profils passés |

### 7.3 Messages (`/api/messages`)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/conversations` | Liste de mes conversations actives |
| `GET` | `/with/:userId` | Historique de messages avec un utilisateur |
| `POST` | `/with/:userId` | Envoyer un message à un match |

### 7.4 Signalements (`/api/reports`)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `POST` | `/` | Créer un signalement |

### 7.5 Admin (`/api/admin`) — Protégé par `requireAdmin`

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/users` | Liste tous les utilisateurs |
| `GET` | `/users/:id` | Détail complet d'un utilisateur |
| `DELETE` | `/users/:id` | Supprimer un compte |
| `PUT` | `/users/:id/role` | Modifier le rôle d'un user |
| `GET` | `/stats` | Statistiques globales |
| `GET` | `/reports` | Liste tous les signalements |
| `PUT` | `/reports/:id/status` | Changer le statut d'un signalement |
| `GET` | `/conversations` | Liste toutes les conversations actives |
| `GET` | `/conversations/:id1/:id2` | Historique de messages entre deux users |

---

## 8. Sécurité

| Mécanisme | Description |
|-----------|-------------|
| **JWT** | Token signé (HMAC SHA-256), expiration 30 jours |
| **bcrypt** | Hash du mot de passe (salt automatique) |
| **requireAdmin** | Middleware vérifiant `role === 'admin'` sur toutes les routes `/admin` |
| **authJwt** | Middleware d'authentification sur toutes les routes protégées |
| **Anti-doublon signalement** | Un user ne peut avoir qu'un signalement `pending` contre la même personne |
| **Protection self-action** | Impossible de se liker, se signaler, ou s'envoyer un message à soi-même |
| **Match requis** | L'envoi de messages est bloqué si les deux users n'ont pas de match mutuel |

---

## 9. Évolutions possibles (roadmap)

| Priorité | Fonctionnalité |
|----------|---------------|
| 🔴 Haute | Notifications en temps réel (WebSocket / Socket.io) pour les messages et matchs |
| 🔴 Haute | Système de vérification d'identité (photo + pièce d'identité) |
| 🟠 Moyenne | Filtre avancé dans le swipe (budget, durée, style de vie) |
| 🟠 Moyenne | Option "Boost" pour apparaître en tête de liste |
| 🟡 Basse | Mode mobile natif (React Native) |
| 🟡 Basse | Annonces de logements (rooms disponibles) en plus des profils |
| 🟡 Basse | Système de réputation / avis après colocation |
| 🟡 Basse | Intégration carte pour visualiser les villes cibles |

---

## 10. Contraintes et règles métier

1. **Onboarding obligatoire** : un utilisateur sans quiz complété n'apparaît pas dans les suggestions d'autres utilisateurs.
2. **Score minimum** : seuls les profils avec un score ≥ 40 % sont proposés dans le deck de swipe.
3. **Match mutuel exclusif** : la messagerie est réservée aux utilisateurs ayant un match mutuel (like croisé).
4. **Commentaire obligatoire** : tout signalement doit inclure un commentaire d'au moins 10 caractères.
5. **Unicité d'email** : deux comptes ne peuvent pas partager le même email.
6. **Protection admin** : l'administrateur ne peut pas modifier ou supprimer son propre compte depuis le panneau d'administration.

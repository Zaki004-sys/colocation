# Coloc'AI 🏠✨

> L'application IA qui trouve ton colocataire parfait en quelques minutes.

## 📸 Pages

- **Login / Register** — Page de connexion et d'inscription premium (dark theme)
- **Onboarding** — Quiz de 12 questions pour créer ton profil
- **Dashboard** — Liste de tes matches avec recherche et filtres
- **Swipe** — Mode Tinder pour swiper les profils
- **Profil** — Vue détaillée d'un colocataire
- **Chat** — Messagerie en temps réel

## 🚀 Démarrage rapide

### Prérequis
- Node.js 18+
- npm ou yarn
- MongoDB (optionnel — mode démo disponible sans)

### Installation

```bash
# 1. Cloner/extraire le projet
cd colocai

# 2. Installer les dépendances frontend
npm install

# 3. Installer les dépendances backend
cd backend && npm install express mongoose cors jsonwebtoken bcryptjs dotenv
cd ..

# 4. Copier le fichier d'environnement
cp .env.example .env
# Édite .env avec tes valeurs
```

### Lancer en développement

```bash
# Terminal 1 — Frontend
npm run dev

# Terminal 2 — Backend (optionnel)
npm run server

# Terminal 3 — Seeder demo (optionnel, nécessite MongoDB)
npm run seed
```

Le frontend démarre sur http://localhost:5173

### Mode démo (sans backend)

Le projet fonctionne entièrement en mode démo sans backend :
1. Lance juste `npm run dev`
2. Sur la page Login, clique **"Essayer en mode démo"**
3. Tu accèdes directement à l'Onboarding puis au Dashboard

## 🛠️ Stack technique

| Couche | Technologies |
|--------|-------------|
| Frontend | React 18 + Vite |
| Styles | Tailwind CSS v3 |
| Animations | Framer Motion |
| Icônes | Lucide React |
| Notifications | React Hot Toast |
| Routing | React Router v6 |
| Backend | Express.js + Node.js |
| Base de données | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |

## 📁 Structure

```
colocai/
├── src/
│   ├── pages/
│   │   ├── Login.jsx          # ✅ Nouveau
│   │   ├── Register.jsx       # ✅ Nouveau
│   │   ├── Onboarding.jsx     # ✅ Amélioré
│   │   ├── Dashboard.jsx      # ✅ Amélioré
│   │   ├── Swipe.jsx          # ✅ Amélioré
│   │   ├── ProfileDetail.jsx  # ✅ Amélioré
│   │   └── Chat.jsx           # ✅ Nouveau
│   ├── components/
│   │   └── Navbar.jsx
│   ├── services/
│   │   ├── api.js
│   │   └── mockData.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── backend/
│   ├── models/User.js
│   ├── routes/auth.js
│   ├── routes/matches.js
│   ├── utils/matchingAlgorithm.js
│   ├── scripts/seed.js
│   └── server.js
├── package.json
├── tailwind.config.js
├── vite.config.js
└── .env.example
```

## 🎨 Design System

- **Couleurs** : Violet (#8B5CF6) + Rose (#EC4899)
- **Police** : Plus Jakarta Sans
- **Style** : Glassmorphism + Gradients + Dark login
- **Animations** : Framer Motion pour toutes les transitions

## 🔐 Sécurité

- Mots de passe hashés avec bcryptjs (12 rounds)
- Authentification JWT (30 jours)
- Routes protégées côté frontend et backend
- Variables d'env pour les secrets

## 📝 Comptes de démo (après seed)

| Email | Mot de passe |
|-------|-------------|
| lea@colocai.fr | demo123 |
| thomas@colocai.fr | demo123 |
| sophie@colocai.fr | demo123 |

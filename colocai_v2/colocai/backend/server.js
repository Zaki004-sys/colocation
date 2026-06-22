import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import authRoutes from './routes/auth.js'
import matchRoutes from './routes/matches.js'
import messageRoutes from './routes/messages.js'
import adminRoutes from './routes/admin.js'
import reportRoutes from './routes/reports.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/colocai'

// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Request logger (dev)
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`)
  next()
})

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/matches', matchRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/reports', reportRoutes)

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: "Coloc'AI API is running 🚀",
    timestamp: new Date().toISOString(),
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  })
})

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ message: 'Route introuvable' })
})

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('❌ Erreur non gérée:', err)
  res.status(err.status || 500).json({
    message: err.message || 'Erreur serveur interne',
  })
})

function startHttpServer(withDb) {
  const suffix = withDb ? '' : ' (sans DB)'
  const server = app.listen(PORT, () => {
    console.log(`🚀 Serveur Coloc'AI démarré sur http://localhost:${PORT}${suffix}`)
  })
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`❌ Le port ${PORT} est déjà utilisé (souvent une ancienne instance de ce serveur).`)
      console.error("   → Ferme l'autre fenêtre PowerShell / terminal qui fait tourner `npm run server`,")
      console.error('   → ou tue le processus, par exemple sous PowerShell :')
      console.error(`      Get-NetTCPConnection -LocalPort ${PORT} | Select-Object OwningProcess`)
      console.error(`      Stop-Process -Id <PID> -Force`)
      console.error(`   → ou lance sur un autre port : $env:PORT=3002; npm run server`)
      console.error('     (dans ce cas mets aussi target: http://localhost:3002 dans vite.config.js → proxy /api)')
    } else {
      console.error('❌ Impossible de démarrer le serveur HTTP :', err.message)
    }
    process.exit(1)
  })
  return server
}

// Connect to MongoDB then start
mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB connecté')
    startHttpServer(true)
  })
  .catch(err => {
    console.error('❌ MongoDB connexion échouée:', err.message)
    console.log('💡 Démarrage sans MongoDB (mode demo)')
    startHttpServer(false)
  })

export default app

import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const JWT_SECRET = process.env.JWT_SECRET || 'colocai_secret_change_in_production'

/**
 * Middleware : vérifie que l'utilisateur est connecté ET a le rôle "admin".
 * Doit être utilisé après authJwt ou en remplacement complet (il refait la vérif JWT).
 */
export async function requireAdmin(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) return res.status(401).json({ message: 'Non authentifié' })

    const decoded = jwt.verify(token, JWT_SECRET)
    const id = decoded?.id != null ? String(decoded.id) : null
    if (!id) return res.status(401).json({ message: 'Token invalide' })

    const user = await User.findById(id)
    if (!user) return res.status(401).json({ message: 'Utilisateur introuvable' })
    if (user.role !== 'admin') return res.status(403).json({ message: 'Accès refusé : admin requis' })

    req.user = { id, role: user.role }
    next()
  } catch {
    res.status(401).json({ message: 'Token invalide' })
  }
}

import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'colocai_secret_change_in_production'

export function authJwt(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) return res.status(401).json({ message: 'Non authentifié' })
    const decoded = jwt.verify(token, JWT_SECRET)
    const id = decoded?.id != null ? String(decoded.id) : null
    if (!id) return res.status(401).json({ message: 'Token invalide' })
    req.user = { ...decoded, id }
    next()
  } catch {
    res.status(401).json({ message: 'Token invalide' })
  }
}

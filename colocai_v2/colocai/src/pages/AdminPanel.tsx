import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  Users, Trash2, Eye, ShieldCheck, ShieldOff, X,
  BarChart3, UserCheck, UserX, TrendingUp, Crown,
  Search, ChevronDown, LogOut, RefreshCw, Flag, Check, AlertTriangle, Clock, ExternalLink, MessageSquare
} from 'lucide-react'
import { adminService, type AdminUser, type AdminStats, type AdminReport, type AdminConversation, type AdminMessage } from '../services/api'

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getInitials(name: string) {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}
function getStatusBadgeClass(status: 'pending' | 'reviewed' | 'dismissed') {
  if (status === 'pending') return 'badge-admin'
  if (status === 'reviewed') return 'badge-verified'
  return 'badge-onboarded'
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color }: {
  label: string; value: number; icon: React.ElementType; color: string
}) {
  return (
    <div className="admin-stat-card">
      <div className={`admin-stat-icon ${color}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="admin-stat-value">{value}</p>
        <p className="admin-stat-label">{label}</p>
      </div>
    </div>
  )
}

// ─── User Detail Modal ────────────────────────────────────────────────────────
function UserDetailModal({ user, onClose, onDelete, onRoleChange }: {
  user: AdminUser
  onClose: () => void
  onDelete: (id: string) => void
  onRoleChange: (id: string, role: 'user' | 'admin') => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const storedUser = JSON.parse(localStorage.getItem('colocai_user') || '{}')
  const isSelf = storedUser?.id === user._id || storedUser?._id === user._id

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={e => e.stopPropagation()}>
        <button className="admin-modal-close" onClick={onClose}><X size={18} /></button>

        {/* Header */}
        <div className="admin-modal-header">
          <div className="flex flex-col items-center gap-1">
            <div className="admin-modal-avatar">
              {user.avatar
                ? <img src={user.avatar} alt={user.name} className="admin-avatar-img" />
                : <span>{getInitials(user.name)}</span>
              }
            </div>
            {/* Dernière connexion sous la photo */}
            <div className="flex items-center gap-1 text-[10px] font-medium mt-0.5">
              <Clock size={9} className={user.lastLogin ? 'text-emerald-400' : 'text-slate-500'} />
              <span className={user.lastLogin ? 'text-emerald-400' : 'text-slate-500'}>
                {user.lastLogin ? `Vu le ${formatDate(user.lastLogin)}` : 'Jamais'}
              </span>
            </div>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="admin-modal-name">{user.name}</h2>
              {/* Bouton vers le profil complet */}
              <a
                href={`/profile/${user._id}`}
                target="_blank"
                rel="noreferrer"
                title="Voir le profil"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-primary-500/10 border border-primary-400/20 text-primary-400 hover:bg-primary-500/20 transition-all text-[11px] font-semibold"
              >
                <ExternalLink size={10} /> Voir profil
              </a>
            </div>
            <p className="admin-modal-email">{user.email}</p>
            <div className="admin-modal-badges">
              <span className={`admin-badge ${user.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                {user.role === 'admin' ? <Crown size={11} /> : <Users size={11} />}
                {user.role}
              </span>
              {user.verified && <span className="admin-badge badge-verified"><UserCheck size={11} /> Vérifié</span>}
              {user.onboardingDone && <span className="admin-badge badge-onboarded">Profil complet</span>}
            </div>
          </div>
        </div>

        {/* Info grid */}
        <div className="admin-info-grid">
          {[
            { label: 'Âge', val: user.age ? `${user.age} ans` : '—' },
            { label: 'Ville', val: user.city || '—' },
            { label: 'Inscrit le', val: formatDate(user.createdAt) },
            { label: 'Dernière connexion', val: user.lastLogin ? formatDate(user.lastLogin) : 'Jamais' },
          ].map(({ label, val }) => (
            <div key={label} className="admin-info-item">
              <span className="admin-info-label">{label}</span>
              <span className="admin-info-val">{val}</span>
            </div>
          ))}
        </div>

        {/* Bio */}
        {user.bio && (
          <div className="admin-bio-block">
            <p className="admin-info-label">Bio</p>
            <p className="admin-bio-text">{user.bio}</p>
          </div>
        )}

        {/* Villes cibles */}
        {user.targetCities && user.targetCities.length > 0 && (
          <div className="admin-bio-block">
            <p className="admin-info-label">Villes recherchées</p>
            <div className="admin-tags">
              {user.targetCities.map(c => <span key={c} className="admin-tag">{c}</span>)}
            </div>
          </div>
        )}

        {/* Actions */}
        {!isSelf && (
          <div className="admin-modal-actions">
            <button
              className={`admin-btn ${user.role === 'admin' ? 'btn-demote' : 'btn-promote'}`}
              onClick={() => onRoleChange(user._id, user.role === 'admin' ? 'user' : 'admin')}
            >
              {user.role === 'admin'
                ? <><ShieldOff size={15} /> Rétrograder en user</>
                : <><ShieldCheck size={15} /> Promouvoir admin</>
              }
            </button>

            {!confirmDelete
              ? <button className="admin-btn btn-delete" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={15} /> Supprimer l'utilisateur
                </button>
              : <div className="admin-confirm-row">
                  <span className="admin-confirm-text">Confirmer la suppression ?</span>
                  <button className="admin-btn btn-delete-confirm" onClick={() => onDelete(user._id)}>Oui, supprimer</button>
                  <button className="admin-btn btn-cancel" onClick={() => setConfirmDelete(false)}>Annuler</button>
                </div>
            }
          </div>
        )}
        {isSelf && (
          <p className="admin-self-note">Vous ne pouvez pas modifier ou supprimer votre propre compte ici.</p>
        )}
      </div>
    </div>
  )
}

// ─── Main AdminPanel ──────────────────────────────────────────────────────────
export default function AdminPanel() {
  const navigate = useNavigate()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [reports, setReports] = useState<AdminReport[]>([])
  const [conversations, setConversations] = useState<AdminConversation[]>([])
  const [activeTab, setActiveTab] = useState<'users' | 'reports' | 'conversations'>('users')
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState<'all' | 'user' | 'admin'>('all')
  const [filterReportStatus, setFilterReportStatus] = useState<'all' | 'pending' | 'reviewed' | 'dismissed'>('all')
  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [selectedConversation, setSelectedConversation] = useState<{ c: AdminConversation, messages: AdminMessage[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [usersRes, statsRes, reportsRes, convsRes] = await Promise.all([
        adminService.getUsers(),
        adminService.getStats(),
        adminService.getReports(),
        adminService.getConversations(),
      ])
      setUsers(usersRes.users)
      setStats(statsRes.stats)
      setReports(reportsRes.reports)
      setConversations(convsRes.conversations)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erreur de chargement'
      setError(msg)
      if (msg.includes('admin requis') || msg.includes('Non authentifié')) {
        toast.error('Accès refusé')
        navigate('/dashboard')
      }
    } finally {
      setLoading(false)
    }
  }, [navigate])

  useEffect(() => { fetchData() }, [fetchData])

  const handleViewUser = async (id: string) => {
    try {
      const res = await adminService.getUser(id)
      setSelected(res.user)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erreur de récupération des informations')
    }
  }

  const handleViewConversation = async (c: AdminConversation) => {
    try {
      const res = await adminService.getConversationMessages(c.user1._id, c.user2._id)
      setSelectedConversation({ c, messages: res.messages })
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erreur de récupération de la conversation')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await adminService.deleteUser(id)
      toast.success(res.message)
      setSelected(null)
      setUsers(prev => prev.filter(u => u._id !== id))
      setReports(prev => prev.filter(r => r.reporter?._id !== id && r.reported?._id !== id))
      // Refetch stats to keep everything perfectly in sync
      const statsRes = await adminService.getStats()
      setStats(statsRes.stats)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erreur de suppression')
    }
  }

  const handleRoleChange = async (id: string, role: 'user' | 'admin') => {
    try {
      const res = await adminService.updateRole(id, role)
      toast.success(res.message)
      setUsers(prev => prev.map(u => u._id === id ? { ...u, role } : u))
      setSelected(prev => prev?._id === id ? { ...prev, role } : prev)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erreur de mise à jour')
    }
  }

  const handleUpdateReportStatus = async (id: string, status: 'reviewed' | 'dismissed') => {
    try {
      const res = await adminService.updateReportStatus(id, status)
      toast.success(res.message)
      setReports(prev => prev.map(r => r._id === id ? { ...r, status } : r))
      
      // Update pending count in stats
      setStats(prev => {
        if (!prev) return prev
        const wasPending = reports.find(r => r._id === id)?.status === 'pending'
        const isNowPending = status === 'pending'
        let diff = 0
        if (wasPending && !isNowPending) diff = -1
        else if (!wasPending && isNowPending) diff = 1
        return {
          ...prev,
          pendingReports: Math.max(0, prev.pendingReports + diff)
        }
      })
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erreur de mise à jour')
    }
  }

  const filteredReports = reports.filter(r => {
    const reporterName = r.reporter?.name || ''
    const reporterEmail = r.reporter?.email || ''
    const reportedName = r.reported?.name || ''
    const reportedEmail = r.reported?.email || ''
    const comment = r.comment || ''
    const category = r.category || ''
    
    const query = search.toLowerCase()
    const matchSearch = 
      reporterName.toLowerCase().includes(query) ||
      reporterEmail.toLowerCase().includes(query) ||
      reportedName.toLowerCase().includes(query) ||
      reportedEmail.toLowerCase().includes(query) ||
      comment.toLowerCase().includes(query) ||
      category.toLowerCase().includes(query)
      
    const matchStatus = filterReportStatus === 'all' || r.status === filterReportStatus
    return matchSearch && matchStatus
  })

  const filteredConversations = conversations.filter(c => {
    const query = search.toLowerCase()
    return c.user1.name.toLowerCase().includes(query) || c.user2.name.toLowerCase().includes(query)
  })

  const filtered = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
    const matchRole = filterRole === 'all' || u.role === filterRole
    return matchSearch && matchRole
  })

  const handleLogout = () => {
    localStorage.removeItem('colocai_token')
    localStorage.removeItem('colocai_user')
    navigate('/login')
  }

  return (
    <div className="admin-root">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-logo">
          <Crown size={22} className="admin-logo-icon" />
          <span>Admin Panel</span>
        </div>
        <nav className="admin-nav">
          <button
            className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={18} /> Utilisateurs
          </button>
          <button
            className={`admin-nav-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <Flag size={18} /> Signalements
            {stats && stats.pendingReports > 0 && (
              <span className="ml-auto bg-red-500 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full animate-pulse">
                {stats.pendingReports}
              </span>
            )}
          </button>
          <button
            className={`admin-nav-item ${activeTab === 'conversations' ? 'active' : ''}`}
            onClick={() => setActiveTab('conversations')}
          >
            <MessageSquare size={18} /> Conversations
          </button>
        </nav>
        <button className="admin-logout" onClick={handleLogout}>
          <LogOut size={16} /> Déconnexion
        </button>
      </aside>

      {/* Main content */}
      <main className="admin-main">
        {/* Top bar */}
        <header className="admin-topbar">
          <div>
            <h1 className="admin-title">
              {activeTab === 'users' ? 'Gestion des utilisateurs' : 
               activeTab === 'reports' ? 'Gestion des signalements' : 'Conversations'}
            </h1>
            <p className="admin-subtitle">
              {activeTab === 'users' 
                ? 'Gérez les comptes, rôles et accès' 
                : activeTab === 'reports' 
                  ? 'Consultez et gérez les signalements des utilisateurs' 
                  : 'Consultez les échanges entre les utilisateurs'}
            </p>
          </div>
          <button className="admin-refresh" onClick={fetchData} title="Actualiser">
            <RefreshCw size={16} />
          </button>
        </header>

        {/* Stats */}
        {stats && (
          <div className="admin-stats-grid">
            <StatCard label="Total utilisateurs" value={stats.total} icon={Users} color="color-purple" />
            <StatCard label="Nouveaux (7j)" value={stats.recentWeek} icon={TrendingUp} color="color-orange" />
            {activeTab === 'users' ? (
              <StatCard label="Admins" value={stats.admins} icon={Crown} color="color-gold" />
            ) : (
              <StatCard label="Signalements en cours" value={stats.pendingReports} icon={Flag} color="color-gold" />
            )}
          </div>
        )}

        {/* Filters */}
        <div className="admin-filters">
          <div className="admin-search-wrap">
            <Search size={16} className="admin-search-icon" />
            <input
              id="admin-search-input"
              className="admin-search"
              placeholder={activeTab === 'users' ? "Rechercher par nom ou email…" : "Rechercher un signalement…"}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {activeTab === 'users' && (
            <div className="admin-filter-select-wrap">
              <select
                id="admin-role-filter"
                className="admin-filter-select"
                value={filterRole}
                onChange={e => setFilterRole(e.target.value as 'all' | 'user' | 'admin')}
              >
                <option value="all">Tous les rôles</option>
                <option value="user">Utilisateurs</option>
                <option value="admin">Admins</option>
              </select>
              <ChevronDown size={14} className="admin-select-arrow" />
            </div>
          )}
          {activeTab === 'reports' && (
            <div className="admin-filter-select-wrap">
              <select
                id="admin-status-filter"
                className="admin-filter-select"
                value={filterReportStatus}
                onChange={e => setFilterReportStatus(e.target.value as 'all' | 'pending' | 'reviewed' | 'dismissed')}
              >
                <option value="all">Tous les statuts</option>
                <option value="pending">En attente</option>
                <option value="reviewed">Traités</option>
                <option value="dismissed">Rejetés</option>
              </select>
              <ChevronDown size={14} className="admin-select-arrow" />
            </div>
          )}
          <span className="admin-count">
            {activeTab === 'users' 
              ? `${filtered.length} résultat${filtered.length !== 1 ? 's' : ''}`
              : activeTab === 'reports'
                ? `${filteredReports.length} résultat${filteredReports.length !== 1 ? 's' : ''}`
                : `${filteredConversations.length} résultat${filteredConversations.length !== 1 ? 's' : ''}`}
          </span>
        </div>

        {/* Error state */}
        {error && (
          <div className="admin-error">
            <UserX size={18} /> {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="admin-loading">
            <div className="admin-spinner" />
            <span>Chargement des données…</span>
          </div>
        )}

        {/* Table */}
        {!loading && !error && activeTab === 'users' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Email</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Inscrit le</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="admin-empty">Aucun utilisateur trouvé</td></tr>
                )}
                {filtered.map(user => (
                  <tr key={user._id} className="admin-row">
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-table-avatar">
                          {user.avatar
                            ? <img src={user.avatar} alt={user.name} className="admin-avatar-img" />
                            : <span>{getInitials(user.name)}</span>
                          }
                        </div>
                        <span className="admin-user-name">{user.name}</span>
                      </div>
                    </td>
                    <td className="admin-email-cell">{user.email}</td>
                    <td>
                      <span className={`admin-badge ${user.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                        {user.role === 'admin' ? <Crown size={11} /> : <Users size={11} />}
                        {user.role}
                      </span>
                    </td>
                    <td>
                      <div className="admin-status-cell">
                        {user.verified && <span className="admin-dot dot-green" title="Vérifié" />}
                        {user.onboardingDone && <span className="admin-dot dot-blue" title="Profil complet" />}
                        {!user.verified && !user.onboardingDone && <span className="admin-dot dot-gray" title="Incomplet" />}
                      </div>
                    </td>
                    <td className="admin-date-cell">{formatDate(user.createdAt)}</td>
                    <td>
                      <div className="admin-action-row">
                        <button
                          id={`view-user-${user._id}`}
                          className="admin-icon-btn btn-view"
                          title="Voir les détails"
                          onClick={() => setSelected(user)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          id={`delete-user-${user._id}`}
                          className="admin-icon-btn btn-del"
                          title="Supprimer"
                          onClick={() => { setSelected(user) }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && activeTab === 'reports' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Signaleur</th>
                  <th>Utilisateur signalé</th>
                  <th>Motif</th>
                  <th>Commentaire &amp; Date</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.length === 0 && (
                  <tr><td colSpan={6} className="admin-empty">Aucun signalement trouvé</td></tr>
                )}
                {filteredReports.map(report => (
                  <tr key={report._id} className="admin-row">
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-table-avatar">
                          {report.reporter?.avatar
                            ? <img src={report.reporter.avatar} alt={report.reporter.name} className="admin-avatar-img" />
                            : <span>{getInitials(report.reporter?.name || 'Inconnu')}</span>
                          }
                        </div>
                        <div className="flex flex-col">
                          <span className="admin-user-name">{report.reporter?.name || 'Utilisateur supprimé'}</span>
                          <span className="text-[10px] text-slate-500">{report.reporter?.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-table-avatar">
                          {report.reported?.avatar
                            ? <img src={report.reported.avatar} alt={report.reported.name} className="admin-avatar-img" />
                            : <span>{getInitials(report.reported?.name || 'Inconnu')}</span>
                          }
                        </div>
                        <div className="flex flex-col">
                          <span className="admin-user-name">{report.reported?.name || 'Utilisateur supprimé'}</span>
                          <span className="text-[10px] text-slate-500">{report.reported?.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
                        {report.category}
                      </span>
                    </td>
                    <td>
                      <div className="flex flex-col max-w-[280px]">
                        <span className="text-slate-300 font-medium text-xs break-words whitespace-pre-wrap">{report.comment}</span>
                        <span className="text-[10px] text-slate-500 mt-1">{formatDate(report.createdAt)}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`admin-badge ${getStatusBadgeClass(report.status)}`}>
                        {report.status === 'pending' && <AlertTriangle size={11} />}
                        {report.status === 'reviewed' && <Check size={11} />}
                        {report.status}
                      </span>
                    </td>
                    <td>
                      <div className="admin-action-row">
                        {report.status === 'pending' && (
                          <>
                            <button
                              id={`resolve-report-${report._id}`}
                              className="admin-icon-btn btn-view"
                              title="Marquer comme traité"
                              onClick={() => handleUpdateReportStatus(report._id, 'reviewed')}
                            >
                              <Check size={15} />
                            </button>
                            <button
                              id={`reject-report-${report._id}`}
                              className="admin-icon-btn btn-del"
                              title="Rejeter le signalement"
                              onClick={() => handleUpdateReportStatus(report._id, 'dismissed')}
                            >
                              <X size={15} />
                            </button>
                          </>
                        )}
                        {report.reported && (
                          <>
                            <button
                              id={`view-reported-user-${report.reported._id}`}
                              className="admin-icon-btn btn-view"
                              title="Voir le profil signalé"
                              onClick={() => handleViewUser(report.reported._id)}
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              id={`delete-reported-user-${report.reported._id}`}
                              className="admin-icon-btn btn-del"
                              title="Supprimer le compte signalé"
                              onClick={() => handleDelete(report.reported._id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && activeTab === 'conversations' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Utilisateur 1</th>
                  <th>Utilisateur 2</th>
                  <th>Dernier message</th>
                  <th>Messages</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredConversations.length === 0 && (
                  <tr><td colSpan={5} className="admin-empty">Aucune conversation trouvée</td></tr>
                )}
                {filteredConversations.map(c => (
                  <tr key={`${c.user1._id}-${c.user2._id}`} className="admin-row">
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-table-avatar">
                          {c.user1.avatar ? <img src={c.user1.avatar} alt={c.user1.name} className="admin-avatar-img" /> : <span>{getInitials(c.user1.name)}</span>}
                        </div>
                        <span className="admin-user-name">{c.user1.name}</span>
                      </div>
                    </td>
                    <td>
                      <div className="admin-user-cell">
                        <div className="admin-table-avatar">
                          {c.user2.avatar ? <img src={c.user2.avatar} alt={c.user2.name} className="admin-avatar-img" /> : <span>{getInitials(c.user2.name)}</span>}
                        </div>
                        <span className="admin-user-name">{c.user2.name}</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex flex-col">
                        <span className="text-slate-300 font-medium text-xs break-words max-w-[200px] truncate">{c.lastMessage?.text || '—'}</span>
                        <span className="text-[10px] text-slate-500 mt-1">{c.lastMessage ? formatDate(c.lastMessage.createdAt) : ''}</span>
                      </div>
                    </td>
                    <td>
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {c.messagesCount} msgs
                      </span>
                    </td>
                    <td>
                      <button
                        className="admin-icon-btn btn-view"
                        title="Voir la conversation"
                        onClick={() => handleViewConversation(c)}
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Modal User */}
      {selected && (
        <UserDetailModal
          user={selected}
          onClose={() => setSelected(null)}
          onDelete={handleDelete}
          onRoleChange={handleRoleChange}
        />
      )}

      {/* Modal Conversation */}
      {selectedConversation && (
        <div className="admin-modal-overlay" onClick={() => setSelectedConversation(null)}>
          <div className="admin-modal" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <button className="admin-modal-close" onClick={() => setSelectedConversation(null)}><X size={18} /></button>
            <div className="admin-modal-header border-b border-white/10 pb-4 mb-4">
              <h2 className="admin-modal-name">Conversation entre {selectedConversation.c.user1.name} et {selectedConversation.c.user2.name}</h2>
            </div>
            <div className="flex flex-col gap-4 max-h-[500px] overflow-y-auto pr-2 scrollbar-hide">
              {selectedConversation.messages.map(m => {
                const isUser1 = typeof m.from === 'string' ? m.from === selectedConversation.c.user1._id : m.from._id === selectedConversation.c.user1._id
                return (
                  <div key={m._id} className={`flex flex-col max-w-[80%] ${isUser1 ? 'self-start' : 'self-end'}`}>
                    <div className="flex items-end gap-2 mb-1">
                      {isUser1 && (
                        <div className="w-6 h-6 rounded-full bg-primary-500/20 flex items-center justify-center text-[10px] font-bold text-white shrink-0 overflow-hidden">
                          {selectedConversation.c.user1.avatar ? <img src={selectedConversation.c.user1.avatar} className="w-full h-full object-cover" /> : getInitials(selectedConversation.c.user1.name)}
                        </div>
                      )}
                      <div className={`px-4 py-2.5 rounded-2xl text-sm ${isUser1 ? 'bg-primary-500 text-white rounded-bl-sm' : 'bg-slate-700/50 text-slate-200 rounded-br-sm'}`}>
                        {m.text}
                      </div>
                      {!isUser1 && (
                        <div className="w-6 h-6 rounded-full bg-secondary-500/20 flex items-center justify-center text-[10px] font-bold text-white shrink-0 overflow-hidden">
                          {selectedConversation.c.user2.avatar ? <img src={selectedConversation.c.user2.avatar} className="w-full h-full object-cover" /> : getInitials(selectedConversation.c.user2.name)}
                        </div>
                      )}
                    </div>
                    <span className={`text-[10px] text-slate-500 ${isUser1 ? 'ml-8' : 'mr-8 self-end'}`}>
                      {new Date(m.createdAt).toLocaleString('fr-FR')}
                    </span>
                  </div>
                )
              })}
              {selectedConversation.messages.length === 0 && (
                <div className="text-center text-slate-500 py-10">Aucun message trouvé.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

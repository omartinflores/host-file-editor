import { useState, useEffect, useMemo } from 'react'
import { parseHosts, HostEntry } from './common/hosts-parser'
import './index.css'

// Type definition for the window.ipcRenderer exposed by preload script
// ipcRenderer is already declared in electron-env.d.ts

function App() {
  const [entries, setEntries] = useState<HostEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [newEntry, setNewEntry] = useState({ ip: '', hostname: '', comment: '', group: '' })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<string>('General')

  const checkPermissions = async () => {
    try {
      const unlocked = await window.ipcRenderer.invoke('check-permissions')
      setIsUnlocked(unlocked)
      return unlocked
    } catch (error) {
      console.error('Permission check failed:', error)
      return false
    }
  }

  const loadHosts = async () => {
    try {
      setLoading(true)
      const content = await window.ipcRenderer.invoke('read-hosts')
      const parsed = parseHosts(content)
      setEntries(parsed)
      await checkPermissions()
    } catch (error) {
      console.error('Failed to load hosts:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHosts()
  }, [])

  const requestUnlock = async () => {
    try {
      setLoading(true)
      await window.ipcRenderer.invoke('request-sudo')
      const unlocked = await checkPermissions()
      if (unlocked) await loadHosts()
    } catch (error) {
      console.error('Unlock failed:', error)
      alert('Error al desbloquear archivo.')
    } finally {
      setLoading(false)
    }
  }

  const saveHosts = async (updatedEntries: HostEntry[]) => {
    try {
      await window.ipcRenderer.invoke('write-hosts', updatedEntries)
      setEntries(updatedEntries)
    } catch (error) {
      console.error('Failed to save hosts:', error)
      checkPermissions()
    }
  }

  const toggleHost = (id: string) => {
    const updated = entries.map(entry => {
      if (entry.id === id) return { ...entry, enabled: !entry.enabled }
      return entry
    })
    saveHosts(updated)
  }

  const deleteHost = (id: string) => {
    const updated = entries.filter(entry => entry.id !== id)
    saveHosts(updated)
  }

  const saveEntry = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEntry.ip || !newEntry.hostname) return

    if (editingId) {
      const updated = entries.map(entry => {
        if (entry.id === editingId) {
          return { ...entry, ip: newEntry.ip, hostname: newEntry.hostname, comment: newEntry.comment, group: newEntry.group || undefined }
        }
        return entry
      })
      saveHosts(updated)
    } else {
      const newHost: HostEntry = {
        id: `host-${Date.now()}`,
        ip: newEntry.ip,
        hostname: newEntry.hostname,
        comment: newEntry.comment,
        enabled: true,
        isCustom: true,
        group: newEntry.group || undefined
      }
      saveHosts([...entries, newHost])
    }

    closeModal()
  }

  const startEdit = (entry: HostEntry) => {
    setEditingId(entry.id)
    setNewEntry({ ip: entry.ip, hostname: entry.hostname, comment: entry.comment, group: entry.group || '' })
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingId(null)
    setNewEntry({ ip: '', hostname: '', comment: '', group: '' })
  }

  const groupedEntries = useMemo(() => {
    const map = new Map<string, HostEntry[]>();
    entries.forEach(entry => {
      if (entry.isCustom || entry.comment.trim() !== '') {
        const g = entry.isCustom ? (entry.group || 'General') : 'General';
        if (!map.has(g)) map.set(g, []);
        map.get(g)!.push(entry);
      }
    });
    const sortedKeys = Array.from(map.keys()).sort((a, b) => {
      if (a === 'General') return -1;
      if (b === 'General') return 1;
      return a.localeCompare(b);
    });
    return sortedKeys.map(key => ({ group: key, items: map.get(key)! }));
  }, [entries]);

  useEffect(() => {
    if (groupedEntries.length > 0 && !groupedEntries.some(g => g.group === activeTab)) {
      setActiveTab('General');
    }
  }, [groupedEntries, activeTab]);

  return (
    <div className="app-container">
      <header>
        <h1>Host Editor</h1>
        <div className="actions">
          {!isUnlocked && (
            <button className="btn-secondary" onClick={requestUnlock} style={{ borderColor: 'var(--warning)', color: 'var(--warning)' }}>
              🔒 Desbloquear
            </button>
          )}
          <button className="btn-primary" onClick={() => setShowModal(true)} disabled={!isUnlocked}>
            + Añadir
          </button>
        </div>
      </header>

      {!loading && groupedEntries.length > 1 && (
        <div className="tabs-container">
          {groupedEntries.map(({ group }) => (
            <button
              key={group}
              className={`tab-btn ${activeTab === group ? 'active' : ''}`}
              onClick={() => setActiveTab(group)}
            >
              {group}
            </button>
          ))}
        </div>
      )}

      <main className="hosts-list-container">
        {!isUnlocked && !loading && (
          <div className="unlock-banner" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
            El archivo está en modo lectura. Desbloquea para editar.
          </div>
        )}
        
        {loading ? (
          <div style={{ textAlign: 'center', marginTop: '20px', color: 'var(--text-muted)' }}>Cargando...</div>
        ) : (
          <>
            
            <div className="group-list">
              {groupedEntries.find(g => g.group === activeTab)?.items.map(entry => (
                <div key={entry.id} className={`host-item ${!entry.enabled && entry.isCustom ? 'disabled' : ''}`}>
                  {!entry.isCustom ? (
                    <div className="comment">{entry.comment}</div>
                  ) : (
                    <>
                      <div className="host-info">
                        <div className="host-main">
                          <span className="ip">{entry.ip}</span>
                          <span className="hostname">{entry.hostname}</span>
                        </div>
                        {entry.comment && <div className="comment">{entry.comment}</div>}
                      </div>
                      <div className="actions">
                        <button className="icon-btn edit-btn" onClick={() => startEdit(entry)} disabled={!isUnlocked} title="Editar">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                        </button>
                        <button className="icon-btn delete-btn" onClick={() => deleteHost(entry.id)} disabled={!isUnlocked} title="Eliminar">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/></svg>
                        </button>
                        <label className="toggle-switch">
                          <input type="checkbox" checked={entry.enabled} onChange={() => toggleHost(entry.id)} disabled={!isUnlocked} />
                          <span className="slider"></span>
                        </label>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{editingId ? 'Editar Ruta' : 'Nueva Ruta'}</h2>
            <form onSubmit={saveEntry}>
              <div className="form-group"><label>IP</label><input type="text" value={newEntry.ip} onChange={e => setNewEntry({ ...newEntry, ip: e.target.value })} required /></div>
              <div className="form-group"><label>Hostname</label><input type="text" value={newEntry.hostname} onChange={e => setNewEntry({ ...newEntry, hostname: e.target.value })} required /></div>
              <div className="form-group"><label>Grupo (opcional)</label><input type="text" value={newEntry.group} onChange={e => setNewEntry({ ...newEntry, group: e.target.value })} placeholder="Ej. Desarrollo" /></div>
              <div className="form-group"><label>Comentario</label><input type="text" value={newEntry.comment} onChange={e => setNewEntry({ ...newEntry, comment: e.target.value })} /></div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={closeModal}>Cancelar</button>
                <button type="submit" className="btn-primary">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default App

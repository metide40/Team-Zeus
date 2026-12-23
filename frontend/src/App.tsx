import { useEffect, useState } from 'react'
import { fetchHeritageSites } from './features/heritage/heritageService'
import { fetchPins } from './features/pins/pinService'
import type { HeritageSite, PinCategory, PinItem, PinStatus } from './services/apiTypes'
import './App.css'

export function App() {
  const [pins, setPins] = useState<PinItem[]>([])
  const [heritageSites, setHeritageSites] = useState<HeritageSite[]>([])
  const [category, setCategory] = useState<PinCategory | 'all'>('all')
  const [status, setStatus] = useState<PinStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [metaSource, setMetaSource] = useState<'mock' | 'api'>('mock')

  useEffect(() => {
    let cancelled = false

    async function loadData() {
      setLoading(true)
      setError(null)
      try {
        const [pinsRes, heritageRes] = await Promise.all([
          fetchPins({ category, status, query }),
          fetchHeritageSites(),
        ])
        if (!cancelled) {
          setPins(pinsRes.data)
          setHeritageSites(heritageRes.data)
          setMetaSource(pinsRes.meta.source ?? 'mock')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadData()
    return () => {
      cancelled = true
    }
  }, [category, status, query])

  return (
    <div className="echo-shell">
      <header className="echo-header">
        <div>
          <h1>EchoMap Jimma</h1>
          <p className="echo-subtitle">
            Public Community Reports &amp; Heritage Discovery (Data source: {metaSource})
          </p>
        </div>
      </header>

      <main className="echo-main">
        <section className="echo-filters" aria-label="Filter community pins">
          <input
            type="search"
            placeholder="Search pins or neighborhoods..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as PinCategory | 'all')}
          >
            <option value="all">All categories</option>
            <option value="road">Road</option>
            <option value="water">Water</option>
            <option value="electricity">Electricity</option>
            <option value="waste">Waste</option>
            <option value="heritage">Heritage</option>
            <option value="safety">Safety</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as PinStatus | 'all')}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </section>

        {error && <p className="echo-error">Error: {error}</p>}

        <section className="echo-section">
          <h2>Community Pins ({pins.length})</h2>
          {loading ? (
            <p>Loading pins...</p>
          ) : pins.length === 0 ? (
            <p>No pins match your current filters.</p>
          ) : (
            <div className="echo-grid">
              {pins.map((pin) => (
                <article key={pin.id} className="echo-card">
                  <div className="echo-card-meta">
                    <span className="echo-badge">{pin.category}</span>
                    <span className="echo-status">{pin.status.replace('_', ' ')}</span>
                  </div>
                  <h3>{pin.title}</h3>
                  <p>{pin.description}</p>
                  <p className="echo-card-footer">
                    {pin.neighborhood} • {pin.confirmations} confirmations
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="echo-section">
          <h2>Heritage Discovery ({heritageSites.length})</h2>
          <div className="echo-grid">
            {heritageSites.map((site) => (
              <article key={site.id} className="echo-card">
                <div className="echo-card-meta">
                  <span className="echo-badge">{site.era}</span>
                  <span className="echo-status">{site.locationLabel}</span>
                </div>
                <h3>{site.name}</h3>
                <p>{site.summary}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App

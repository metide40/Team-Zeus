import { useEffect, useState } from 'react';
import './App.css';
import { fetchHeritageSites } from './features/heritage/heritageService';
import { fetchPins } from './features/pins/pinService';
import type {
  AdministrativeStatus,
  CommunityVerificationState,
  HeritageSite,
  PinCategoryCode,
  PinItem,
} from './services/apiTypes';
import { mockPinCategories } from './services/mockData';

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function App() {
  const [pins, setPins] = useState<PinItem[]>([]);
  const [heritageSites, setHeritageSites] = useState<HeritageSite[]>([]);
  const [dataSource, setDataSource] = useState<'mock' | 'api'>('mock');
  const [category, setCategory] = useState<PinCategoryCode | 'all'>('all');
  const [administrativeStatus, setAdministrativeStatus] = useState<
    AdministrativeStatus | 'all'
  >('all');
  const [communityVerificationState, setCommunityVerificationState] = useState<
    CommunityVerificationState | 'all'
  >('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      fetchPins({
        category,
        administrativeStatus,
        communityVerificationState,
        query,
      }),
      fetchHeritageSites(),
    ])
      .then(([pinsRes, heritageRes]) => {
        if (!active) return;
        setPins(pinsRes.data);
        setHeritageSites(heritageRes.data);
        setDataSource(pinsRes.meta?.source ?? 'api');
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, administrativeStatus, communityVerificationState, query]);

  return (
    <main className="echo-shell">
      <header className="echo-header">
        <h1>EchoMap Jimma</h1>
        <p className="echo-subtitle">
          Community reporting &amp; cultural heritage — Data source: {dataSource}
        </p>
      </header>

      <section className="echo-filters" aria-label="Filter pins">
        <input
          type="search"
          placeholder="Search pins or neighborhoods..."
          value={query}
          onChange={(e) => {
            setLoading(true);
            setQuery(e.target.value);
          }}
        />
        <select
          value={category}
          onChange={(e) => {
            setLoading(true);
            setCategory(e.target.value);
          }}
        >
          <option value="all">All categories</option>
          {mockPinCategories.map((cat) => (
            <option key={cat.code} value={cat.code}>
              {cat.label}
            </option>
          ))}
        </select>
        <select
          value={administrativeStatus}
          onChange={(e) => {
            setLoading(true);
            setAdministrativeStatus(
              e.target.value as AdministrativeStatus | 'all'
            );
          }}
        >
          <option value="all">All admin statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <select
          value={communityVerificationState}
          onChange={(e) => {
            setLoading(true);
            setCommunityVerificationState(
              e.target.value as CommunityVerificationState | 'all'
            );
          }}
        >
          <option value="all">All verification states</option>
          <option value="COMMUNITY_CONFIRMED">Community Confirmed</option>
          <option value="UNCONFIRMED">Unconfirmed</option>
        </select>
      </section>

      {error && <p className="echo-error">{error}</p>}

      <section className="echo-section">
        <h2>Community Pins ({pins.length})</h2>
        {loading ? (
          <p>Loading pins...</p>
        ) : (
          <div className="echo-grid">
            {pins.map((pin) => (
              <article key={pin.id} className="echo-card">
                <div className="echo-card-meta">
                  <span className="echo-badge">{formatLabel(pin.category)}</span>
                  <span className="echo-status">
                    Status: {formatLabel(pin.administrativeStatus)}
                  </span>
                </div>
                <h3>{pin.title}</h3>
                <p>{pin.description}</p>
                <div className="echo-card-footer">
                  {pin.neighborhood} • Community:{' '}
                  {formatLabel(pin.communityVerificationState)} •{' '}
                  {pin.confirmations} confirmations
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="echo-section">
        <h2>Heritage Places ({heritageSites.length})</h2>
        <div className="echo-grid">
          {heritageSites.map((site) => (
            <article key={site.id} className="echo-card">
              <div className="echo-card-meta">
                <span className="echo-badge">Heritage</span>
                <span className="echo-status">{site.era}</span>
              </div>
              <h3>{site.name}</h3>
              <p>{site.summary}</p>
              <div className="echo-card-footer">{site.locationLabel}</div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default App;

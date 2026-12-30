export function SettingsView() {
  const apiBaseUrl =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

  return (
    <div>
      <p>Dashboard environment configuration and integration status.</p>

      <div className="metrics-grid" style={{ marginTop: '1rem' }}>
        <div className="metric-card">
          <div className="metric-label">API Base URL</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: '6px', wordBreak: 'break-all' }}>
            {apiBaseUrl}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Data Mode</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: '6px' }}>
            Sample Mode (Offline Mock Data)
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Auth Strategy</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: '6px' }}>
            credentials: &apos;include&apos; (Ready for cookie session)
          </div>
        </div>
      </div>
    </div>
  );
}
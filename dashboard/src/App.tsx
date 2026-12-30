import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { mockFlagsResponse, mockOverviewResponse } from './data/mockDashboard';
import { PinsView } from './features/pins/PinsView';
import { SettingsView } from './features/settings/SettingsView';
import type { DashboardPage } from './types/api';

const PAGE_TITLES: Record<DashboardPage, string> = {
  overview: 'Overview',
  moderation: 'Moderation Queue',
  pins: 'Pins',
  heritage: 'Heritage Review',
  users: 'Users & Roles',
  'audit-logs': 'Audit Logs',
  settings: 'Settings',
};

export function App() {
  const [activePage, setActivePage] = useState<DashboardPage>('overview');
  const overview = mockOverviewResponse.data;
  const flags = mockFlagsResponse.data;

  return (
    <div className="dashboard-layout">
      <Sidebar activePage={activePage} onSelectPage={setActivePage} />
      <Topbar pageTitle={PAGE_TITLES[activePage]} />
      <main className="main-content">
        <section className="page-card">
          <h1>{PAGE_TITLES[activePage]}</h1>

          {activePage === 'overview' && (
            <>
              <p>Sample metrics using the documented API response format.</p>
              <div className="metrics-grid">
                <div className="metric-card">
                  <div className="metric-label">Total Pins</div>
                  <div className="metric-value">{overview.totalPins}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-label">Open Problems</div>
                  <div className="metric-value">{overview.openProblems}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-label">Open Flags</div>
                  <div className="metric-value">{overview.openFlags}</div>
                </div>
                <div className="metric-card">
                  <div className="metric-label">Pending Heritage</div>
                  <div className="metric-value">{overview.pendingHeritage}</div>
                </div>
              </div>
            </>
          )}

          {activePage === 'moderation' && (
            <>
              <p>Sample flagged pins (separate from backend until endpoints are ready).</p>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Pin Title</th>
                    <th scope="col">Type</th>
                    <th scope="col">Reason</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {flags.map((flag) => (
                    <tr key={flag.id}>
                      <td>{flag.pinTitle}</td>
                      <td>{flag.pinType}</td>
                      <td>{flag.reason}</td>
                      <td>{flag.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {activePage === 'pins' && <PinsView />}

          {activePage === 'settings' && <SettingsView />}

          {activePage !== 'overview' &&
            activePage !== 'moderation' &&
            activePage !== 'pins' &&
            activePage !== 'settings' && (
              <p>Shell ready. Full workflow will be added in later phases once APIs are ready.</p>
            )}
        </section>
      </main>
    </div>
  );
}

export default App;
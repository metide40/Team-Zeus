import { useState } from 'react';
import { mockFlagsResponse } from '../../data/mockDashboard';

const ADMIN_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'] as const;
const VISIBILITY_OPTIONS = ['PUBLIC', 'HIDDEN', 'REMOVED'] as const;

export function PinsView() {
  const [search, setSearch] = useState('');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<string>('OPEN');
  const [visibility, setVisibility] = useState<string>('PUBLIC');
  const [reason, setReason] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const pins = mockFlagsResponse.data.filter((item) =>
    item.pinTitle.toLowerCase().includes(search.toLowerCase())
  );

  const selectedPin = pins.find((p) => p.pinId === selectedPinId) ?? null;

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setStatusMessage('Please provide a reason for the status change.');
      return;
    }
    setStatusMessage(
      `Sample mode: would set ${selectedPin?.pinId} to ${newStatus} (${visibility}) — reason: "${reason.trim()}"`
    );
    setReason('');
  };

  return (
    <div>
      <p>Search and inspect pins (sample mode until Backend API endpoints are live).</p>

      <div style={{ marginTop: '1rem', marginBottom: '1rem' }}>
        <input
          type="search"
          placeholder="Search by title or Jimma neighborhood..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: '8px 12px',
            width: '100%',
            maxWidth: '360px',
            border: '1px solid var(--border)',
            borderRadius: '6px',
          }}
        />
      </div>

      <table>
        <thead>
          <tr>
            <th scope="col">Pin ID</th>
            <th scope="col">Title</th>
            <th scope="col">Type</th>
            <th scope="col">Flag Status</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {pins.map((pin) => (
            <tr key={pin.pinId}>
              <td>{pin.pinId}</td>
              <td>{pin.pinTitle}</td>
              <td>{pin.pinType}</td>
              <td>{pin.status}</td>
              <td>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPinId(pin.pinId);
                    setStatusMessage(null);
                  }}
                >
                  Inspect
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {selectedPin && (
        <form
          onSubmit={handleUpdate}
          style={{
            marginTop: '1.5rem',
            padding: '1rem',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            background: 'var(--bg-page)',
          }}
        >
          <h2>Inspect: {selectedPin.pinTitle}</h2>
          <p style={{ marginBottom: '0.75rem' }}>
            Note: visibility and administrativeStatus are managed separately.
          </p>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <label>
              Admin Status:{' '}
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                {ADMIN_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>

            <label>
              Visibility:{' '}
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                {VISIBILITY_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ marginBottom: '0.75rem' }}>
            <label>
              Reason (required):<br />
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Verified by moderator"
                style={{
                  marginTop: '4px',
                  padding: '8px 10px',
                  width: '100%',
                  maxWidth: '420px',
                  border: '1px solid var(--border)',
                  borderRadius: '6px',
                }}
              />
            </label>
          </div>

          <button type="submit">Save Status Change (Sample)</button>

          {statusMessage && (
            <p style={{ marginTop: '0.75rem', color: 'var(--primary)' }}>{statusMessage}</p>
          )}
        </form>
      )}
    </div>
  );
}
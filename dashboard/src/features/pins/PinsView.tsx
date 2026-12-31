import { useState } from 'react';
import { mockPinsResponse, type PinType } from '../../data/mockDashboard';

const ALLOWED_STATUSES_BY_TYPE: Record<PinType, readonly string[]> = {
  PROBLEM: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'],
  COMMUNITY_UPDATE: ['OPEN', 'ARCHIVED'],
  CULTURAL_PLACE: ['OPEN', 'ARCHIVED'],
};

const VISIBILITY_OPTIONS = ['PUBLIC', 'HIDDEN', 'REMOVED'] as const;

export function PinsView() {
  const [search, setSearch] = useState('');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<string>('OPEN');
  const [visibility, setVisibility] = useState<string>('PUBLIC');
  const [reason, setReason] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const query = search.trim().toLowerCase();
  const pins = mockPinsResponse.data.filter(
    (item) =>
      item.title.toLowerCase().includes(query) ||
      item.neighborhood.toLowerCase().includes(query)
  );

  const selectedPin = pins.find((p) => p.id === selectedPinId) ?? null;
  const allowedStatuses = selectedPin
    ? ALLOWED_STATUSES_BY_TYPE[selectedPin.pinType]
    : ALLOWED_STATUSES_BY_TYPE.PROBLEM;

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setStatusMessage('Please provide a reason for the status change.');
      return;
    }
    setStatusMessage(
      `Sample mode: would set ${selectedPin?.id} (${selectedPin?.pinType}) to ${newStatus} (visibility: ${visibility}) — reason: "${reason.trim()}"`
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
            <th scope="col">Neighborhood</th>
            <th scope="col">Type</th>
            <th scope="col">Admin Status</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {pins.map((pin) => (
            <tr key={pin.id}>
              <td>{pin.id}</td>
              <td>{pin.title}</td>
              <td>{pin.neighborhood}</td>
              <td>{pin.pinType}</td>
              <td>{pin.administrativeStatus}</td>
              <td>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPinId(pin.id);
                    setNewStatus(pin.administrativeStatus);
                    setVisibility(pin.visibility);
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
          <h2>Inspect: {selectedPin.title}</h2>
          <p style={{ marginBottom: '0.75rem' }}>
            Type: <strong>{selectedPin.pinType}</strong> — visibility and administrativeStatus are managed separately.
          </p>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <label>
              Admin Status:{' '}
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                {allowedStatuses.map((s) => (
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

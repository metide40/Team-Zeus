import type { DashboardPage } from '../types/api';

interface SidebarProps {
  activePage: DashboardPage;
  onSelectPage: (page: DashboardPage) => void;
}

const NAV_ITEMS: { id: DashboardPage; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'moderation', label: 'Moderation Queue' },
  { id: 'pins', label: 'Pins' },
  { id: 'heritage', label: 'Heritage Review' },
  { id: 'users', label: 'Users & Roles' },
  { id: 'audit-logs', label: 'Audit Logs' },
  { id: 'settings', label: 'Settings' },
];

export function Sidebar({ activePage, onSelectPage }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">EchoMap Admin</div>
      <nav className="sidebar-nav" aria-label="Dashboard navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${activePage === item.id ? 'active' : ''}`}
            onClick={() => onSelectPage(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}

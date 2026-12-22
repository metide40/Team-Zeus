interface TopbarProps {
  pageTitle: string;
}

export function Topbar({ pageTitle }: TopbarProps) {
  return (
    <header className="topbar">
      <span className="topbar-title">{pageTitle}</span>
      <div className="topbar-user">Role: Moderator (Sample Mode)</div>
    </header>
  );
}

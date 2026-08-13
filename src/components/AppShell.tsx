import { NavLink, Outlet } from 'react-router-dom';

const items = [
  { to: '/app', label: '工作台', end: true, mark: '01' },
  { to: '/app/inbox', label: '收件箱', mark: '02' },
  { to: '/app/library', label: '知识库', mark: '03' },
  { to: '/app/topics', label: '专题', mark: '04' },
  { to: '/app/outputs', label: '输出中心', mark: '05' },
  { to: '/app/trash', label: '回收站', mark: '06' },
  { to: '/app/settings', label: '设置', mark: '07' },
];

export default function AppShell() {
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar-brand"><span>JK</span><div><strong>Knowledge OS</strong><small>Jax 私人工作台</small></div></div>
        <nav aria-label="知识工作台导航">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <span>{item.mark}</span>{item.label}
            </NavLink>
          ))}
        </nav>
        <div className="app-sidebar-foot">
          <NavLink to="/">查看公开花园 ↗</NavLink>
          <small>Private workspace · Access protected</small>
        </div>
      </aside>
      <main className="app-main">
        <header className="app-topbar">
          <div><span className="status-dot" />私有空间已连接</div>
          <NavLink to="/app/inbox" className="quick-capture">＋ 快速收集</NavLink>
        </header>
        <div className="app-content"><Outlet /></div>
      </main>
    </div>
  );
}

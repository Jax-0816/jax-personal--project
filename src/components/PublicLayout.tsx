import { NavLink, Outlet } from 'react-router-dom';
import avatarImage from '../assets/avatar.jpg';

const navItems = [
  { to: '/', label: '首页', end: true },
  { to: '/knowledge', label: '知识' },
  { to: '/topics', label: '专题' },
  { to: '/projects', label: '项目' },
  { to: '/about', label: '关于' },
];

export default function PublicLayout() {
  return (
    <div className="public-shell">
      <header className="public-header">
        <NavLink to="/" className="public-brand" aria-label="回到知识花园首页">
          <img src={avatarImage} alt="" />
          <span><strong>Jax Knowledge</strong><small>个人知识花园</small></span>
        </NavLink>
        <nav aria-label="公开导航">
          {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end}>{item.label}</NavLink>)}
        </nav>
        <NavLink className="workspace-entry" to="/app">进入工作台</NavLink>
      </header>
      <main className="public-main"><Outlet /></main>
      <footer className="public-footer">
        <div><strong>Jax Knowledge</strong><span>把零散信息整理成可复用的长期知识。</span></div>
        <NavLink to="/about">关于与联系</NavLink>
      </footer>
    </div>
  );
}

import { useState } from 'react';
import {
  FileText,
  GitCompareArrows,
  History,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { NavKey } from '../types';
import { Logo } from './Logo';

interface SidebarProps {
  activeNav: NavKey;
  personA: string;
  personB: string;
  completed: boolean;
  onNavigate: (nav: NavKey) => void;
  onReset: () => void;
  modeLabel?: string;
}

const NAV_ITEMS: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'history', label: 'Rating History', icon: History },
  { key: 'comparison', label: 'Comparison', icon: GitCompareArrows },
  { key: 'report', label: 'Taste Report', icon: FileText },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ activeNav, personA, personB, completed, onNavigate, onReset, modeLabel }: SidebarProps) {
  const [open, setOpen] = useState(false);

  const navigate = (key: NavKey) => {
    onNavigate(key);
    setOpen(false);
  };

  return (
    <>
      <button className="sidebar__mobile-toggle" onClick={() => setOpen((v) => !v)} aria-label="Toggle navigation">
        {open ? <X size={20} /> : <Menu size={20} />}
        <span>{NAV_ITEMS.find((item) => item.key === activeNav)?.label}</span>
      </button>
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar__logo"><Logo /></div>

        <div className="sidebar__session">
          <span className="sidebar__session-label"><ShieldCheck size={13} /> Active comparison</span>
          <div className="sidebar__avatars">
            <span className="avatar avatar--a">{personA.slice(0, 1).toUpperCase()}</span>
            <span className="sidebar__vs">VS</span>
            <span className="avatar avatar--b">{personB.slice(0, 1).toUpperCase()}</span>
          </div>
          <p>{personA} &amp; {personB}</p>
          <span className="sidebar__status"><i className={completed ? 'dot dot--green' : 'dot dot--orange'} /> {completed ? 'Both sessions complete' : 'In progress'}</span>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          <span className="sidebar__nav-title">Workspace</span>
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`sidebar__link ${activeNav === key ? 'is-active' : ''}`}
              onClick={() => navigate(key)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {activeNav === key && <i className="sidebar__active-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar__bottom">
          <button className="sidebar__reset" onClick={onReset}>
            <RotateCcw size={16} /> Reset Comparison
          </button>
          <p>TasteSync · PS06 Taste Test</p>
          {modeLabel && <p className="sidebar__mode">{modeLabel}</p>}
        </div>
      </aside>
    </>
  );
}

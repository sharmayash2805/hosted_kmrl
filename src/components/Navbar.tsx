import React from 'react';
import { UserAccount } from '../types/kmrl';

export type WorkspaceTab = 'dashboard' | 'optimizer' | 'engineering' | 'branding' | 'access';

interface NavbarProps {
  currentTab: WorkspaceTab;
  setCurrentTab: (tab: WorkspaceTab) => void;
  currentUser: UserAccount;
  onOpenAuthModal: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  currentUser,
  onOpenAuthModal,
}) => {
  const navLinks: { id: WorkspaceTab; label: string }[] = [
    { id: 'dashboard', label: 'Fleet Overview' },
    { id: 'optimizer', label: 'Schedule & Simulator' },
    { id: 'engineering', label: 'Engineering & Safety' },
    { id: 'branding', label: 'Commercial & SLA' },
    { id: 'access', label: 'Access & Security' },
  ];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 h-14 bg-[#0B0F17] border-b border-[#1E293B]">
      {/* Zone 1: Single text element wordmark */}
      <button
        type="button"
        onClick={() => setCurrentTab('dashboard')}
        className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] hover:text-[#38BDF8] transition-colors duration-150 whitespace-nowrap shrink-0 text-left"
      >
        KMRL RISE
      </button>

      {/* Zone 2: 5 concise single-line text navigation links */}
      <nav aria-label="Primary operational navigation" className="hidden md:flex items-center gap-7 h-full">
        {navLinks.map(link => {
          const isActive = currentTab === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => setCurrentTab(link.id)}
              className={`h-full inline-flex items-center text-sm font-medium border-b-2 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-[#0284C7] text-[#F8FAFC]'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action (Active Role & Account Switcher) */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenAuthModal}
          className="px-3.5 py-1.5 text-xs font-medium text-[#F8FAFC] bg-[#111827] border border-[#334155] hover:border-[#0284C7] hover:bg-[#1E293B] rounded-sm transition-colors duration-150 whitespace-nowrap shrink-0 font-mono tabular-nums"
        >
          {currentUser.name} · {currentUser.role} · Switch User
        </button>
      </div>
    </header>
  );
};

import {
  LayoutDashboard,
  Search,
  ScanEye,
  PenTool,
  ImagePlus,
  Images,
  Link2,
  BookOpenText,
  Scale,
  Swords,
  ScrollText,
  FolderKanban,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { Language, NavSection } from '../types';
import { getTranslations, NAV_LABELS } from '../lib/i18n';
import { InkoraLogo } from './InkoraLogo';

interface NavEntry {
  id: NavSection;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  stage?: '2' | '3' | '4';
}

interface SidebarProps {
  lang: Language;
  activeSection: NavSection;
  collapsed: boolean;
  mobileOpen: boolean;
  onSelect: (section: NavSection) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  lang,
  activeSection,
  collapsed,
  mobileOpen,
  onSelect,
  onToggleCollapse,
  onCloseMobile,
}: SidebarProps) {
  const t = getTranslations(lang);

  const groups: { title: string; items: NavEntry[] }[] = [
    {
      title: t.navGroups.workspace,
      items: [
        { id: 'dashboard', icon: LayoutDashboard },
        { id: 'projects', icon: FolderKanban },
      ],
    },
    {
      title: t.navGroups.references,
      items: [
        { id: 'image-library', icon: Images },
        { id: 'link-library', icon: Link2 },
        { id: 'reference-finder', icon: Search },
        { id: 'image-analyzer', icon: ScanEye },
      ],
    },
    {
      title: t.navGroups.visualStudio,
      items: [
        { id: 'sketch-to-reference', icon: PenTool },
        { id: 'image-generator', icon: ImagePlus },
      ],
    },
    {
      title: t.navGroups.storytelling,
      items: [
        { id: 'manga-writer', icon: BookOpenText },
        { id: 'story-critic', icon: Scale },
        { id: 'fight-creator', icon: Swords },
        { id: 'script-writer', icon: ScrollText },
      ],
    },
    {
      title: t.navGroups.system,
      items: [{ id: 'settings', icon: Settings }],
    },
  ];

  const handleNavClick = (id: NavSection) => {
    onSelect(id);
    onCloseMobile();
  };

  const navContent = (isMobileDrawer: boolean) => {
    const isNarrow = collapsed && !isMobileDrawer;
    return (
      <div className="flex flex-col h-full bg-[#0F0F13] border-e border-white/[0.08]">
        {/* Brand Header */}
        <div className={`h-16 flex items-center ${isNarrow ? 'justify-center px-2' : 'justify-between px-4'} border-b border-white/[0.06] shrink-0`}>
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center focus-visible:rounded-md"
            aria-label="INKORA"
          >
            <InkoraLogo compact={isNarrow} />
          </button>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t.common.close}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.05] transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            !isNarrow && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={t.common.collapseSidebar}
                className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#787784] hover:text-[#F4F3EF] hover:bg-white/[0.05] transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              </button>
            )
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
          {groups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isNarrow && (
                <h2 className="px-2.5 pb-1.5 text-[11px] font-medium text-[#787784] truncate">
                  {group.title}
                </h2>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const label = NAV_LABELS[item.id][lang];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    title={isNarrow ? label : undefined}
                    className={`w-full flex items-center ${
                      isNarrow ? 'justify-center px-0' : 'justify-between px-2.5'
                    } h-9 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E03E52]/14 text-[#F4F3EF]'
                        : 'text-[#A1A0AC] hover:text-[#F4F3EF] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${active ? 'text-[#E03E52]' : 'text-[#787784]'}`}
                        aria-hidden="true"
                      />
                      {!isNarrow && <span className="truncate">{label}</span>}
                    </span>
                    {!isNarrow && item.stage && (
                      <span className="text-[10px] font-mono tabular-nums text-[#787784] shrink-0">
                        S{item.stage}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer expand button when collapsed */}
        {isNarrow && (
          <div className="p-2.5 border-t border-white/[0.06] flex justify-center shrink-0">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={t.common.expandSidebar}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#787784] hover:text-[#F4F3EF] hover:bg-white/[0.05] transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {navContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] h-full">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

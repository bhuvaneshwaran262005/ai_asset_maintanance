import { NavLink } from 'react-router-dom';
import { MoreHorizontal } from 'lucide-react';

/**
 * Fixed bottom tab bar for mobile phones (< md).
 * Shows up to 4 primary routes and a "More" trigger when additional routes exist.
 */
const MobileBottomNav = ({ links, onOpenMore }) => {
  const hasOverflow = links.length > 4;
  const primaryLinks = hasOverflow ? links.slice(0, 4) : links;

  return (
    <nav
      aria-label="Mobile Navigation"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 safe-pb"
    >
      <div className="flex items-stretch justify-around h-16 px-1">
        {primaryLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition ${
                  isActive
                    ? 'text-brand-600'
                    : 'text-slate-500 active:text-slate-900'
                }`
              }
            >
              {Icon && <Icon className="w-5 h-5" />}
              <span className="truncate max-w-[72px]">{item.label}</span>
            </NavLink>
          );
        })}

        {hasOverflow && (
          <button
            type="button"
            onClick={onOpenMore}
            className="flex-1 flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium text-slate-500 active:text-slate-900"
          >
            <MoreHorizontal className="w-5 h-5" />
            <span>More</span>
          </button>
        )}
      </div>
    </nav>
  );
};

export default MobileBottomNav;

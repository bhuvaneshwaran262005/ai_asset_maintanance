import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';

const Sidebar = ({ links, isOpen, onClose }) => {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-40 md:hidden"
          onClick={onClose}
        />

      )}

      <aside
        className={`no-print fixed md:static inset-y-0 left-0 z-50 w-64 md:w-56 lg:w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-200 md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="md:hidden flex items-center justify-between px-4 h-16 border-b border-slate-200">
          <span className="font-bold text-slate-800">Navigation</span>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>

        </div>

        <nav className="flex-1 p-3 lg:p-4 space-y-1 overflow-y-auto">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 border border-brand-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {Icon && <Icon className="w-4 h-4 flex-shrink-0" />}
                <span className="flex-1">{item.label}</span>

                {item.badge > 0 && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-brand-600 text-white">
                    {item.badge}
                  </span>

                )}
              </NavLink>

            );
          })}
        </nav>

      </aside>

    </>

  );
};

export default Sidebar;

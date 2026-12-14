const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'blue',
  onClick,
  active = false,
}) => {
  const colorMap = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600',
    rose: 'bg-rose-50 text-rose-600',
    indigo: 'bg-indigo-50 text-indigo-600',
  };

  const baseClass = `w-full text-left bg-white rounded-2xl border p-5 shadow-sm transition ${
    active
      ? 'border-brand-500 ring-2 ring-brand-200 shadow-md'
      : 'border-slate-200 hover:shadow-md'
  } ${onClick ? 'cursor-pointer hover:border-brand-300' : ''}`;

  const content = (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </p>

        <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>

        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        )}
      </div>

      {Icon && (
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
            colorMap[accent] || colorMap.blue
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
};

export default StatCard;

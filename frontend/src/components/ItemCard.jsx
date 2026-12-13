import { ArrowRight } from 'lucide-react';
import { getItemIconComponent } from '../utils/helpers';

const ItemCard = ({ item, onSelect }) => {
  const Icon = getItemIconComponent(item.icon || item.name);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group text-left bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-brand-300 transition flex flex-col justify-between h-full"
    >
      <div>
        <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center group-hover:bg-brand-600 group-hover:text-white transition">
          <Icon className="w-6 h-6" />
        </div>

        <h3 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-brand-700 transition">
          {item.name}
        </h3>

        <p className="mt-1.5 text-sm text-slate-500 line-clamp-2">
          {item.description || `Book certified technician repair for ${item.name}`}
        </p>

      </div>

      <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
        Book Repair
        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </div>

    </button>

  );
};

export default ItemCard;

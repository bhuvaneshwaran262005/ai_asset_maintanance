import { ArrowRight } from 'lucide-react';
import { DEFAULT_ITEM_IMAGE, getItemImageUrl } from '../utils/helpers';

const ItemCard = ({ item, onSelect }) => {
  const imageSrc = getItemImageUrl(item);

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-brand-300 transition flex flex-col justify-between h-full"
    >
      <div>
        <div className="h-40 w-full bg-slate-100 overflow-hidden">
          <img
            src={imageSrc}
            alt={item.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = DEFAULT_ITEM_IMAGE;
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        <div className="p-5 pb-0">
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-brand-700 transition">
            {item.name}
          </h3>

          <p className="mt-1.5 text-sm text-slate-500 line-clamp-2">
            {item.description || `Book certified technician repair for ${item.name}`}
          </p>
        </div>
      </div>

      <div className="p-5 pt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
        Book Repair
        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </div>
    </button>
  );
};

export default ItemCard;

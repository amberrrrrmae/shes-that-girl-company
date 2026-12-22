import React, { useState, useMemo } from "react";
import { useStore } from "../../lib/store";
import { Search, X, Sparkles, ArrowRight } from "lucide-react";
import { Product } from "../../types/database";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose, onSelectProduct }) => {
  const { products } = useStore();
  const [query, setQuery] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>([
    "Croc Leather",
    "Bullet Journal",
    "Gratitude",
    "Prompt Book",
    "Bamboo Paper",
  ]);

  const filteredProducts = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.product_type.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex justify-center items-start">
      <div className="fixed inset-0 bg-[#5E0A0A]/40 backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="relative bg-[#FEF5EE] border-3 border-[#5E0A0A] rounded-3xl shadow-[8px_8px_0_#5E0A0A] max-w-2xl w-full p-6 z-10 font-lilex text-[#5E0A0A]">
        {/* Search Input Bar */}
        <div className="relative flex items-center border-b-2 border-[#5E0A0A] pb-4">
          <Search className="w-6 h-6 text-[#5E0A0A] mr-3" />
          <input
            type="text"
            autoFocus
            placeholder="Search by journal style, leather color, SKU, or keywords..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-xl font-lilex text-[#5E0A0A] placeholder:text-[#5E0A0A]/40 focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery("")} className="p-1 hover:bg-[#FFF9C7] rounded-full mr-2">
              <X className="w-5 h-5 text-[#5E0A0A]" />
            </button>
          )}
          <button onClick={onClose} className="p-1 hover:bg-[#FFF9C7] rounded-full text-[#5E0A0A]">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Recent queries chips */}
        {!query && (
          <div className="mt-5 space-y-3">
            <div className="text-xs font-bold text-[#5E0A0A]/70 uppercase tracking-wider">
              Popular & Recent Searches
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <button
                  key={term}
                  onClick={() => setQuery(term)}
                  className="bg-[#FFF9C7] hover:bg-[#C0E6FF] border border-[#5E0A0A] px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors flex items-center gap-1.5 shadow-[1px_1px_0_#5E0A0A]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#375AA4]" />
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Autocomplete Results */}
        {query && (
          <div className="mt-5 space-y-3 max-h-96 overflow-y-auto">
            <div className="text-xs font-bold text-[#5E0A0A]/70 uppercase tracking-wider">
              Matches ({filteredProducts.length})
            </div>
            {filteredProducts.length === 0 ? (
              <p className="text-sm text-[#5E0A0A]/70 py-6 text-center">
                No journals found matching "{query}". Try searching "Bullet", "Gratitude", or "Croc".
              </p>
            ) : (
              <div className="space-y-2">
                {filteredProducts.map((p) => (
                  <div
                    key={p.product_id}
                    onClick={() => {
                      onSelectProduct(p);
                      onClose();
                    }}
                    className="p-3 bg-[#FFF9C7]/50 hover:bg-[#FFF9C7] border-2 border-[#5E0A0A] rounded-2xl flex items-center gap-4 cursor-pointer transition-transform hover:translate-x-1 shadow-[2px_2px_0_#5E0A0A]"
                  >
                    <img
                      src={p.image_primary}
                      alt={p.name}
                      className="w-14 h-16 object-contain bg-[#FEF5EE] border border-[#5E0A0A]/30 rounded-lg p-1"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-bold text-[#375AA4] block uppercase">
                        {p.product_type}
                      </span>
                      <h4 className="font-yuji text-lg font-bold text-[#5E0A0A] truncate">
                        {p.name}
                      </h4>
                      <p className="text-xs text-[#5E0A0A]/70 truncate">{p.description}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-yuji text-lg font-bold text-[#5E0A0A] block">
                        ₱{p.price.toLocaleString()}
                      </span>
                      <span className="text-[11px] text-[#5E0A0A]/60 font-mono">{p.sku}</span>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#5E0A0A]/50" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

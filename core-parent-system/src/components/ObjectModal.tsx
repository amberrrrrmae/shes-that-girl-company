import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight } from 'lucide-react';
import type { EditObject } from '../data/siteData';
import { MonogramGLogo } from './BrandLogos';

interface ObjectModalProps {
  item: EditObject | null;
  onClose: () => void;
}

export const ObjectModal: React.FC<ObjectModalProps> = ({ item, onClose }) => {
  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1216]/70 backdrop-blur-sm p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', damping: 24, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-3xl grid-cols-1 md:grid-cols-2 overflow-hidden rounded-3xl border border-[#AF1718]/25 bg-[#FFF6F2] shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail"
              className="absolute top-3 right-3 z-10 rounded-full bg-[#FFF6F2]/90 p-2 text-[#AF1718] shadow hover:bg-[#FFDCE8] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative bg-[#FFDCE8] aspect-[4/5] md:aspect-auto">
              <img
                src={item.image}
                alt={item.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute bottom-3 left-3 rounded-full bg-[#FFF6F2]/90 p-1.5 shadow">
                <MonogramGLogo className="w-6 h-6" />
              </div>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-subheading tracking-[0.18em] text-[#AF1718]">
                  <span>{item.house}</span>
                  <span>·</span>
                  <span>{item.kind}</span>
                </div>
                <h3 className="mt-2 font-heading text-3xl font-semibold text-[#2A1216]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#2A1216]/80">
                  {item.modalDesc}
                </p>

                <dl className="mt-5 grid grid-cols-3 gap-2 border-y border-[#AF1718]/15 py-3">
                  {item.specs.map((s) => (
                    <div key={s.label}>
                      <dt className="text-[10px] font-subheading tracking-widest text-[#2A1216]/55">
                        {s.label}
                      </dt>
                      <dd className="mt-0.5 text-xs font-semibold text-[#2A1216]">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  to={`/contact?house=${encodeURIComponent(item.house)}&piece=${encodeURIComponent(item.title)}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-full bg-[#AF1718] px-5 py-2.5 text-xs font-subheading tracking-widest text-[#FFF1EC] hover:bg-[#8E1213] transition"
                >
                  <span>Enquire about this piece</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to={item.houseSlug}
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-full border border-[#AF1718]/30 bg-[#FFDCE8]/60 px-4 py-2.5 text-xs font-semibold text-[#2A1216] hover:bg-[#FFDCE8] transition"
                >
                  Go to {item.house}
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

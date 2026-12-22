import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';

interface AnimatedSearchBarProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export const AnimatedSearchBar: React.FC<AnimatedSearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search…',
  className = 'w-64 sm:w-72',
}) => {
  const [focused, setFocused] = useState(false);

  return (
    <motion.div
      animate={{ scale: focused ? 1.015 : 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      className={`relative flex items-center rounded-full border bg-white px-2 py-1 transition-all ${
        focused
          ? 'border-[#AF1718] ring-3 ring-[#FFDCE8]'
          : 'border-[#AF1718]/25 hover:border-[#AF1718]/50'
      } ${className}`}
    >
      <motion.span
        animate={{ rotate: focused ? 90 : 0 }}
        transition={{ duration: 0.35 }}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFDCE8] text-[#AF1718]"
      >
        <Search className="w-3 h-3" />
      </motion.span>
      <input
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent px-2.5 text-xs text-[#2A1216] placeholder:text-[#6E5A5E]/65 focus:outline-none"
      />
      <AnimatePresence>
        {value && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#AF1718] hover:bg-[#FFDCE8] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

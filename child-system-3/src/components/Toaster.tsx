'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  title?: string;
  description: string;
  duration?: number;
}

interface ToastContextType {
  toast: (options: { title?: string; description: string; duration?: number }) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback(({ title, description, duration = 3500 }: { title?: string; description: string; duration?: number }) => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts((prev) => [...prev, { id, title, description, duration }]);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <Toaster toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Graceful fallback if invoked outside ToastProvider
    return {
      toast: ({ title, description }: { title?: string; description: string }) => {
        console.log(`[Toast] ${title ? title + ': ' : ''}${description}`);
      }
    };
  }
  return ctx;
}

export function Toaster({
  toasts = [],
  onDismiss
}: {
  toasts?: ToastMessage[];
  onDismiss?: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => onDismiss?.(t.id)} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss
}: {
  toast: ToastMessage;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, toast.duration || 3500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div
      role="status"
      className="pointer-events-auto bg-alabaster border border-espresso/20 p-4 shadow-[0_12px_24px_-10px_rgba(44,34,30,0.2)] flex items-start justify-between gap-3 min-w-[280px] animate-in fade-in slide-in-from-bottom-2 duration-200"
    >
      <div className="flex-1">
        {toast.title && (
          <p className="label-xs text-terracotta mb-1 tracking-[0.2em]">
            {toast.title}
          </p>
        )}
        <p className="text-[13px] text-espresso leading-snug font-normal">
          {toast.description}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="p-1 text-espresso/40 hover:text-espresso transition-colors shrink-0 -mr-1 -mt-1"
        aria-label="Dismiss notification"
      >
        <X className="w-3.5 h-3.5" strokeWidth={1.4} />
      </button>
    </div>
  );
}

'use client';

import { useState, useCallback, useRef } from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

const toastConfig = {
  success: {
    bg: 'bg-green-500/10',
    border: 'border-green-500/30',
    text: 'text-green-400',
    icon: <CheckCircle2 size={20} />,
  },
  error: {
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    text: 'text-red-400',
    icon: <AlertCircle size={20} />,
  },
  info: {
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    text: 'text-blue-400',
    icon: <Info size={20} />,
  },
  warning: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-400',
    icon: <AlertTriangle size={20} />,
  },
};

let toastId = 0;
const toastCallbacks: ((message: ToastMessage) => void)[] = [];

export function useToast() {
  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `toast-${toastId++}`;
    const toast: ToastMessage = { id, message, type };
    toastCallbacks.forEach((callback) => callback(toast));
  }, []);

  return { showToast };
}

export function Toast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timeoutRefs = useRef<{ [key: string]: NodeJS.Timeout }>({});

  const addToast = useCallback((toast: ToastMessage) => {
    setToasts((prev) => [...prev, toast]);

    if (timeoutRefs.current[toast.id]) {
      clearTimeout(timeoutRefs.current[toast.id]);
    }

    timeoutRefs.current[toast.id] = setTimeout(() => {
      removeToast(toast.id);
    }, 5000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timeoutRefs.current[id]) {
      clearTimeout(timeoutRefs.current[id]);
      delete timeoutRefs.current[id];
    }
  }, []);

  // Register callback on mount
  React.useEffect(() => {
    toastCallbacks.push(addToast);
    return () => {
      const index = toastCallbacks.indexOf(addToast);
      if (index > -1) {
        toastCallbacks.splice(index, 1);
      }
    };
  }, [addToast]);

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-3 max-w-md">
      {toasts.map((toast) => {
        const config = toastConfig[toast.type];
        return (
          <div
            key={toast.id}
            className={`${config.bg} ${config.border} border rounded-lg p-4 flex items-start gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300`}
          >
            <div className={config.text}>{config.icon}</div>
            <p className={`${config.text} text-sm flex-1`}>{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className={`${config.text} hover:opacity-75 transition flex-shrink-0`}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

// Add React import for useEffect
import React from 'react';

import React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error";
  testId?: string;
}

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

/**
 * Reusable floating toast notification viewport rendered in `document.body`
 * so toasts never shift page layout or clip inside transformed containers.
 */
export const ToastViewport: React.FC<ToastViewportProps> = ({ toasts, onDismiss }) => {
  const shouldReduceMotion = useReducedMotion();

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-20 md:bottom-5 right-4 z-[120] flex flex-col gap-2 items-end pointer-events-none max-w-[calc(100vw-2rem)]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isSuccess = toast.type === "success";
          return (
            <motion.div
              key={toast.id}
              role={isSuccess ? "status" : "alert"}
              data-testid={toast.testId || "toast-notification"}
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 14, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 8, scale: 0.96 }
              }
              transition={{
                duration: shouldReduceMotion ? 0 : 0.24,
                ease: [0.25, 1, 0.5, 1],
              }}
              className="pointer-events-auto relative overflow-hidden flex items-center gap-2.5 pl-3.5 pr-2 py-2.5 rounded-full bg-surface-canvas/95 backdrop-blur-xl border border-border-subtle shadow-[0_12px_32px_-10px_rgba(23,23,23,0.18),0_2px_6px_rgba(23,23,23,0.06)] dark:shadow-[0_14px_34px_-10px_rgba(0,0,0,0.68),0_2px_6px_rgba(0,0,0,0.4)] max-w-sm"
            >
              <span
                className={`shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full ${
                  isSuccess
                    ? "bg-[var(--color-match-bg)] text-[var(--color-match-text)]"
                    : "bg-[var(--color-gap-bg)] text-[var(--color-gap-text)]"
                }`}
              >
                {isSuccess ? <CheckCircle2 size={13} strokeWidth={2} /> : <AlertTriangle size={13} strokeWidth={2} />}
              </span>

              <span className="text-[13px] font-medium text-content-primary leading-tight pr-1">
                {toast.message}
              </span>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 h-6 w-6 rounded-full inline-flex items-center justify-center text-content-muted hover:text-content-primary hover:bg-surface-subtle transition-colors"
              >
                <X size={13} strokeWidth={1.8} />
              </button>

              {!shouldReduceMotion && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 3.2, ease: "linear" }}
                  className={`absolute bottom-0 left-3 right-3 h-[1.5px] origin-left rounded-full ${
                    isSuccess ? "bg-status-success/60" : "bg-status-error/60"
                  }`}
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>,
    document.body
  );
};

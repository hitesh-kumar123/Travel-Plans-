import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-xl",
}) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);
  if (!isOpen) return null;
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={
        "fixed m-auto w-[92vw] max-h-[90dvh] bg-surface rounded-2xl shadow-xl backdrop:bg-black/60 backdrop:backdrop-blur-sm " +
        maxWidth
      }
    >
      <div>
        <div className="flex items-start justify-between p-4 sm:p-6 border-b border-[#E5E2E1] bg-[#FFFFFF]/70">
          <div>
            {title && (
              <h3 className="font-serif text-2xl font-bold text-[#1C1B1B]">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-[#54433A] mt-1 font-sans">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#877369] hover:text-[#1C1B1B] p-3 rounded-full hover:bg-[#F0EDED] transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </dialog>
  );
};

export default Modal;

"use client";

import { type MouseEvent, type ReactNode, useEffect, useId, useRef } from "react";
import { cn } from "../lib/cn";

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  closeLabel,
  children,
  footer,
  className,
}: ModalProps) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      trigger.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      element.showModal();
      if (!element.querySelector("[autofocus]")) heading.current?.focus();
    } else if (!open && element.open) element.close();
  }, [open]);

  useEffect(
    () => () => {
      if (trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
    },
    [],
  );

  function close() {
    onOpenChange(false);
  }

  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      close();
  }

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Native dialog cancel handles Escape; this click handler is only for the backdrop.
    <dialog
      ref={dialog}
      className={cn("lk-modal", className)}
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClose={() => {
        if (dialog.current?.open) return;
        if (open) onOpenChange(false);
        if (trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
      }}
      onClick={onBackdropClick}
    >
      <div className="lk-modal-inner">
        <div className="lk-modal-header">
          <div>
            <h2 ref={heading} tabIndex={-1} id={`${id}-title`} className="lk-modal-title">
              {title}
            </h2>
            {description && (
              <p id={`${id}-description`} className="lk-modal-description">
                {description}
              </p>
            )}
          </div>
          <button type="button" className="lk-modal-close" aria-label={closeLabel} onClick={close}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="lk-modal-body">{children}</div>
        {footer && <div className="lk-modal-footer">{footer}</div>}
      </div>
    </dialog>
  );
}

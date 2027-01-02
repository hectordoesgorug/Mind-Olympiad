"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const holdDuration = 1500;

export function HoldResetButton({ title, disabled, onHolding, onConfirm, descriptionId = "reset-instructions", icon }: {
  title: string;
  disabled: boolean;
  onHolding?: (holding: boolean) => void;
  descriptionId?: string;
  icon?: ReactNode;
  onConfirm: () => void;
}) {
  const [holding, setHolding] = useState(false);
  const press = useRef<{ at: number; confirm: () => void; input: string } | null>(null);

  function cancel() {
    if (!press.current) return;
    press.current = null;
    setHolding(false);
    onHolding?.(false);
  }

  function start(input: string) {
    if (disabled || press.current) return;
    press.current = { at: performance.now(), confirm: onConfirm, input };
    setHolding(true);
    onHolding?.(true);
  }

  function release(input: string, inside = true) {
    const active = press.current;
    if (!active || active.input !== input) return;
    cancel();
    if (!disabled && inside && performance.now() - active.at >= holdDuration) active.confirm();
  }

  useEffect(() => {
    const interrupted = () => {
      if (!press.current) return;
      press.current = null;
      setHolding(false);
      onHolding?.(false);
    };
    window.addEventListener("blur", interrupted);
    document.addEventListener("visibilitychange", interrupted);
    return () => {
      window.removeEventListener("blur", interrupted);
      document.removeEventListener("visibilitychange", interrupted);
    };
  }, [onHolding]);

  return <button type="button" className="danger-button hold-reset" data-holding={holding || undefined}
    aria-label={title} aria-describedby={descriptionId} disabled={disabled}
    onPointerDown={(event) => {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      start(String(event.pointerId));
    }}
    onPointerUp={(event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      release(String(event.pointerId), event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom);
    }}
    onPointerMove={(event) => {
      if (!press.current) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) cancel();
    }}
    onPointerCancel={cancel} onLostPointerCapture={cancel} onBlur={cancel}
    onContextMenu={(event) => event.preventDefault()}
    onKeyDown={(event) => {
      if (event.key === "Escape") { cancel(); return; }
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) start(event.key);
    }}
    onKeyUp={(event) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      release(event.key);
    }}>
    {icon}<span>{title}</span>
  </button>;
}

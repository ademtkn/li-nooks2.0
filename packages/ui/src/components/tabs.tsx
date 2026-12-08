"use client";

import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";
import { cn } from "../lib/cn";

export interface TabItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}
export interface TabsProps {
  label: string;
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: "horizontal" | "vertical";
  className?: string;
}

export function Tabs({
  label,
  items,
  value,
  defaultValue,
  onValueChange,
  orientation = "horizontal",
  className,
}: TabsProps) {
  const id = useId();
  const [localValue, setLocalValue] = useState(defaultValue);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const enabled = items.filter((item) => !item.disabled);
  const requested = value ?? localValue;
  const active = enabled.find((item) => item.value === requested)?.value ?? enabled[0]?.value;

  function select(next: string) {
    if (value === undefined) setLocalValue(next);
    onValueChange?.(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: string) {
    const currentIndex = enabled.findIndex((item) => item.value === current);
    let nextIndex: number;
    if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = enabled.length - 1;
    else if (event.key === (orientation === "horizontal" ? "ArrowRight" : "ArrowDown"))
      nextIndex = (currentIndex + 1) % enabled.length;
    else if (event.key === (orientation === "horizontal" ? "ArrowLeft" : "ArrowUp"))
      nextIndex = (currentIndex - 1 + enabled.length) % enabled.length;
    else return;
    const next = enabled[nextIndex];
    if (!next) return;
    event.preventDefault();
    select(next.value);
    buttons.current.get(next.value)?.focus();
  }

  return (
    <div className={cn("lk-tabs", className)}>
      <div
        role="tablist"
        aria-label={label}
        aria-orientation={orientation}
        className={cn("lk-tabs-list", orientation === "vertical" && "lk-tabs-list-vertical")}
      >
        {items.map((item, index) => (
          <button
            type="button"
            role="tab"
            key={item.value}
            id={`${id}-tab-${index}`}
            aria-selected={item.value === active}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={item.value === active ? 0 : -1}
            disabled={item.disabled}
            className="lk-tab"
            ref={(element) => {
              if (element) buttons.current.set(item.value, element);
              else buttons.current.delete(item.value);
            }}
            onClick={() => select(item.value)}
            onKeyDown={(event) => onKeyDown(event, item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item, index) => (
        <div
          key={item.value}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: APG tab panels are focusable so keyboard users can reach panel content.
          tabIndex={0}
          hidden={item.value !== active}
          className="lk-tab-panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

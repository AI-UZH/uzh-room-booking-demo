import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A large, plainly labelled tick box. Preferred over toggle switches here:
 * "tick the box" is familiar to everyone, switches often aren't.
 */
export function CheckboxField({
  id,
  checked,
  onChange,
  children,
  hint,
  className,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-6 shrink-0 cursor-pointer accent-uzh-blue"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      <div className="leading-snug">
        <label htmlFor={id} className="cursor-pointer text-base font-semibold text-uzh-ink">
          {children}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="mt-0.5 text-sm text-uzh-body">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

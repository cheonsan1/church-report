import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options: { label: string; value: string }[];
  placeholder?: string;
  /** Classes for the outer wrapper (width / placement). */
  className?: string;
  /** Classes for the native select element. */
  selectClassName?: string;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, selectClassName, options, placeholder, value, ...props }, ref) => {
    const isEmpty = placeholder !== undefined && (value === "" || value === undefined);
    return (
      <div className={cn("relative w-full", className)}>
        <select
          ref={ref}
          value={value}
          className={cn(
            "h-11 w-full appearance-none truncate rounded-xl border border-line bg-white pl-3.5 pr-10 text-sm shadow-xs outline-none transition",
            "hover:border-line-strong",
            "focus-visible:border-brand-400 focus-visible:ring-4 focus-visible:ring-brand-500/12",
            "disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted disabled:opacity-70",
            isEmpty ? "text-faint" : "text-ink",
            selectClassName
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value} className="text-ink">
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
          strokeWidth={2.2}
        />
      </div>
    );
  }
);
Select.displayName = "Select";

export { Select };

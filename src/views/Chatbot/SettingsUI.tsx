import { useState } from "react";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { ChevronDown, ChevronUp, Plus, X, Info } from "lucide-react";
import { cn } from "src/lib/utils";
import { Switch } from "src/components/ui/switch";

/*
  Building blocks for the Chatbot Settings page, mirroring the PIXOXIQ admin
  (PageHeader, Section, Field, Toggle, ListEditor, Notice) but built on Ostik's
  own theme tokens and shadcn components.
*/

type IconType = ComponentType<{ className?: string; size?: number }>;

const enter = (delay = 0): { className: string; style: CSSProperties } => ({
  className: "animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both",
  style: { animationDelay: `${delay}s` },
});

export const PageHeader = ({
  icon: Icon,
  title,
  subtitle,
  actions,
}: {
  icon?: IconType;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) => (
  <div className="mb-6 flex flex-col justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-500 sm:flex-row sm:items-end">
    <div className="flex items-center gap-4">
      {Icon && (
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-gradient-to-br from-primary/25 to-primary/5">
          <Icon className="h-6 w-6 text-primary" />
        </div>
      )}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ld md:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Section = ({
  icon: Icon,
  title,
  subtitle,
  children,
  delay = 0,
  action,
  className,
}: {
  icon?: IconType;
  title: string;
  subtitle?: string;
  children: ReactNode;
  delay?: number;
  action?: ReactNode;
  className?: string;
}) => {
  const a = enter(delay);
  return (
    <section className={cn("rounded-xl border border-ld bg-white p-5 shadow-none dark:bg-dark sm:p-6", a.className, className)} style={a.style}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Icon className="h-5 w-5 text-primary" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="font-semibold text-ld">{title}</h2>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
};

export const Field = ({
  label,
  hint,
  required,
  htmlFor,
  className,
  children,
}: {
  label?: string;
  hint?: ReactNode;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}) => (
  <div className={className}>
    {label && (
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ld">
        {label} {required && <span className="text-primary">*</span>}
      </label>
    )}
    {children}
    {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
  </div>
);

export const Toggle = ({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}) => (
  <label className={cn("flex items-center justify-between gap-4", disabled ? "opacity-50" : "cursor-pointer")}>
    {(label || description) && (
      <span>
        {label && <span className="block text-sm font-medium text-ld">{label}</span>}
        {description && <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>}
      </span>
    )}
    <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} className="h-6 w-11 [&>span]:size-5" />
  </label>
);

export const ListEditor = ({
  value,
  onChange,
  placeholder = "Add item and press Enter",
  max = 30,
  maxLength = 120,
  disabled,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  max?: number;
  maxLength?: number;
  disabled?: boolean;
}) => {
  const [draft, setDraft] = useState("");
  const full = value.length >= max;

  const add = () => {
    const item = draft.trim();
    if (!item || full || value.includes(item)) return;
    onChange([...value, item]);
    setDraft("");
  };

  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          placeholder={full ? `Maximum of ${max} reached` : placeholder}
          maxLength={maxLength}
          disabled={disabled || full}
          className="flex h-10 w-full rounded-lg border border-ld bg-transparent px-3 py-2 text-sm text-ld placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-0 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="button"
          onClick={add}
          disabled={disabled || full || !draft.trim()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors hover:bg-primary hover:text-white disabled:pointer-events-none disabled:opacity-50"
          aria-label="Add item"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <ul className="space-y-1.5">
        {value.map((item, index) => (
          <li
            key={`${item}-${index}`}
            className="group flex items-center gap-2 rounded-lg border border-ld bg-muted/60 px-3 py-2 text-sm text-ld animate-in fade-in slide-in-from-left-2 duration-300 dark:bg-white/5"
          >
            <div className="-my-1 flex flex-col text-muted-foreground">
              <button type="button" onClick={() => move(index, index - 1)} disabled={disabled || index === 0} className="leading-none hover:text-primary disabled:opacity-30" aria-label="Move up">
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => move(index, index + 1)}
                disabled={disabled || index === value.length - 1}
                className="leading-none hover:text-primary disabled:opacity-30"
                aria-label="Move down"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="min-w-0 flex-1 break-words">{item}</span>
            <button
              type="button"
              onClick={() => remove(index)}
              disabled={disabled}
              className="text-muted-foreground opacity-60 transition hover:text-red-500 group-hover:opacity-100"
              aria-label={`Remove ${item}`}
            >
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const Notice = ({
  tone = "info",
  icon: Icon = Info,
  children,
  className,
}: {
  tone?: "info" | "warn" | "error" | "ok";
  icon?: IconType;
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
      tone === "warn" && "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-200",
      tone === "error" && "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-200",
      tone === "info" && "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-200",
      tone === "ok" && "border-primary/30 bg-primary/10 text-primary",
      className
    )}
  >
    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
    <div className="min-w-0 flex-1">{children}</div>
  </div>
);

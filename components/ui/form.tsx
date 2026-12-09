import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Picto } from "./Picto";

/*
 * Form grammar: every field is a ruled row (2px rule on top) — small medium label, then the control
 * set in the UI voice with no box. Wrap fields in <FieldGroup> to get the closing rule.
 * layout="row" puts the label in the left half and the control in the right half from 768px.
 * All components are hook-light and work both in Server Components (uncontrolled) and Client ones.
 */

type Layout = "stack" | "row";

type FieldCommon = {
  label: ReactNode;
  /** Help text under the control. */
  hint?: ReactNode;
  /** Error message. When set: aria-invalid + aria-describedby are wired and <FieldError> is rendered. */
  error?: ReactNode;
  /** Appends "(opcional)" to the label. */
  optional?: boolean;
  layout?: Layout;
  /** Class for the outer ruled row. */
  wrapClassName?: string;
};

const CONTROL =
  "voice-ui block w-full min-w-0 appearance-none border-0 bg-transparent py-[max(0.3em,8px)] text-current placeholder:text-soft disabled:opacity-50";

/** Closes a stack of fields with the bottom rule. Renders a `<div>` (or `<fieldset>` when `legend` is set). */
export function FieldGroup({ legend, className, children }: { legend?: ReactNode; className?: string; children: ReactNode }) {
  if (legend) {
    return (
      <fieldset className={cn("m-0 min-w-0 border-0 border-b-2 p-0", className)}>
        <legend className="voice-ui mb-[0.6em] p-0">{legend}</legend>
        {children}
      </fieldset>
    );
  }
  return <div className={cn("border-b-2", className)}>{children}</div>;
}

export type FieldErrorProps = { children?: ReactNode; className?: string } & Omit<ComponentPropsWithoutRef<"p">, "children" | "className">;

/** Error line: burst picto + medium small text, ink on paper (no red in this palette). Renders nothing when empty. */
export function FieldError({ children, className, ...rest }: FieldErrorProps) {
  if (!children) return null;
  return (
    <p className={cn("text-small flex items-baseline gap-[0.5em] pb-3 font-medium", className)} {...rest}>
      <Picto name="burst" className="h-[0.9em] translate-y-[0.12em]" />
      <span>{children}</span>
    </p>
  );
}

function FieldShell({
  id,
  label,
  hint,
  error,
  optional,
  layout = "stack",
  wrapClassName,
  children,
}: FieldCommon & { id: string; children: ReactNode }) {
  return (
    <div className={cn("border-t-2 pt-[10px]", layout === "row" && "md:grid md:grid-cols-2 md:gap-x-gutter md:pt-0", wrapClassName)}>
      <label
        htmlFor={id}
        className={cn("text-small block pb-1.5 font-medium", layout === "row" && "md:voice-ui md:py-[max(0.3em,8px)] md:font-normal")}
      >
        {label}
        {optional ? <span className="text-soft font-normal"> (opcional)</span> : null}
      </label>
      <div className="min-w-0">
        {children}
        {hint ? (
          <p id={`${id}-hint`} className="text-small text-soft pb-3">
            {hint}
          </p>
        ) : null}
        <FieldError id={`${id}-error`}>{error}</FieldError>
      </div>
    </div>
  );
}

function describedBy(id: string, hint: ReactNode, error: ReactNode, extra?: string) {
  return [extra, hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
}

/* -------------------------------- Input ----------------------------------- */

export type InputProps = FieldCommon & Omit<ComponentPropsWithoutRef<"input">, "children"> & { ref?: React.Ref<HTMLInputElement> };

export function Input({ label, hint, error, optional, layout, wrapClassName, id, className, ref, ...rest }: InputProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} optional={optional} layout={layout} wrapClassName={wrapClassName}>
      <input
        ref={ref}
        id={fid}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, hint, error, rest["aria-describedby"])}
        className={cn(CONTROL, className)}
        {...rest}
      />
    </FieldShell>
  );
}

/* ------------------------------- Textarea --------------------------------- */

export type TextareaProps = FieldCommon & ComponentPropsWithoutRef<"textarea"> & { ref?: React.Ref<HTMLTextAreaElement> };

export function Textarea({ label, hint, error, optional, layout, wrapClassName, id, className, rows = 3, ref, ...rest }: TextareaProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} optional={optional} layout={layout} wrapClassName={wrapClassName}>
      <textarea
        ref={ref}
        id={fid}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fid, hint, error, rest["aria-describedby"])}
        className={cn(CONTROL, "min-h-[4lh] resize-none [field-sizing:content]", className)}
        {...rest}
      />
    </FieldShell>
  );
}

/* -------------------------------- Select ---------------------------------- */

export type SelectOption = { value: string; label: string; disabled?: boolean };
export type SelectProps = FieldCommon &
  Omit<ComponentPropsWithoutRef<"select">, "children"> & {
    /** Options, or pass `<option>` children instead. */
    options?: readonly (SelectOption | string)[];
    /** First, empty option ("Selecione…"). */
    placeholder?: string;
    children?: ReactNode;
    ref?: React.Ref<HTMLSelectElement>;
  };

export function Select({ label, hint, error, optional, layout, wrapClassName, id, className, options, placeholder, children, ref, ...rest }: SelectProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hint={hint} error={error} optional={optional} layout={layout} wrapClassName={wrapClassName}>
      <div className="relative">
        <select
          ref={ref}
          id={fid}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, hint, error, rest["aria-describedby"])}
          className={cn(CONTROL, "truncate pr-[1.6em] [&>option]:bg-paper [&>option]:text-ink", className)}
          {...rest}
        >
          {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
          {options?.map((o) => {
            const opt = typeof o === "string" ? { value: o, label: o } : o;
            return (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            );
          })}
          {children}
        </select>
        <Picto name="arrow-down" className="voice-ui pointer-events-none absolute right-0 top-1/2 h-[0.62em] -translate-y-1/2" />
      </div>
    </FieldShell>
  );
}

/* ------------------------------- Checkbox --------------------------------- */

export type CheckboxProps = {
  /** The visible label (may contain links). */
  children: ReactNode;
  error?: ReactNode;
  className?: string;
  ref?: React.Ref<HTMLInputElement>;
} & Omit<ComponentPropsWithoutRef<"input">, "type" | "children" | "className">;

/** Single checkbox (consent). Native input, custom 2px box; checked = lime fill + ink tick. */
export function Checkbox({ children, error, className, id, ref, ...rest }: CheckboxProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={fid} className="text-body relative flex min-h-11 cursor-pointer items-start gap-[0.8em] py-[10px]">
        <input
          ref={ref}
          id={fid}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fid, null, error, rest["aria-describedby"])}
          className="peer sr-only"
          {...rest}
        />
        <span
          aria-hidden="true"
          className="mt-[0.1em] grid size-[1.3em] shrink-0 place-items-center border-2 outline-offset-3 outline-(--focus) peer-checked:bg-lime peer-focus-visible:outline-2 peer-disabled:opacity-50 [&>svg]:text-ink [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
        >
          <Picto name="check" className="h-[0.8em] align-baseline" />
        </span>
        <span className="min-w-0">{children}</span>
      </label>
      <FieldError id={`${fid}-error`}>{error}</FieldError>
    </div>
  );
}

/* ---------------------------- Choice rows --------------------------------- */

export type ChoiceOption = {
  value: string;
  label: ReactNode;
  /** Small print under the label. */
  hint?: ReactNode;
  disabled?: boolean;
  /** data-testid for the native input. */
  testId?: string;
};

type ChoiceCommon = {
  legend: ReactNode;
  /** Visually hide the legend (it stays available to assistive tech). */
  legendHidden?: boolean;
  name: string;
  options: readonly ChoiceOption[];
  error?: ReactNode;
  hint?: ReactNode;
  className?: string;
  /** Lay options out in two columns from 768px. */
  columns?: 1 | 2;
  id?: string;
};

function ChoiceRows({
  kind,
  legend,
  legendHidden,
  name,
  options,
  error,
  hint,
  className,
  columns = 1,
  id,
  isChecked,
  onToggle,
  uncontrolledDefault,
  required,
}: ChoiceCommon & {
  kind: "radio" | "checkbox";
  isChecked?: (value: string) => boolean;
  uncontrolledDefault?: (value: string) => boolean;
  onToggle?: (value: string, checked: boolean) => void;
  required?: boolean;
}) {
  const auto = useId();
  const gid = id ?? auto;
  return (
    <fieldset
      id={gid}
      aria-describedby={describedBy(gid, hint, error)}
      aria-invalid={error ? true : undefined}
      className={cn("m-0 min-w-0 border-0 p-0", className)}
    >
      <legend className={cn("text-small mb-[10px] p-0 font-medium", legendHidden && "sr-only")}>{legend}</legend>
      <div className={cn("border-b-2", columns === 2 && "md:grid md:grid-cols-2 md:gap-x-gutter")}>
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "group/choice voice-ui relative flex min-h-11 cursor-pointer items-baseline justify-between gap-gutter border-t-2 py-[max(0.34em,9px)]",
              "transition-[padding] duration-500 ease-echo hover:pl-[0.4em] has-[:checked]:pl-[0.4em] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--focus)",
            )}
          >
            <input
              type={kind}
              name={name}
              value={o.value}
              disabled={o.disabled}
              required={required}
              data-testid={o.testId}
              className="peer sr-only"
              {...(isChecked
                ? { checked: isChecked(o.value), onChange: (e) => onToggle?.(o.value, e.target.checked) }
                : { defaultChecked: uncontrolledDefault?.(o.value) })}
            />
            <span className="min-w-0">
              {o.label}
              {o.hint ? <span className="text-small text-soft mt-1 block">{o.hint}</span> : null}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "size-[0.62em] shrink-0 translate-y-[-0.02em] border-2 peer-checked:bg-lime",
                kind === "radio" ? "" : "grid place-items-center",
              )}
            />
          </label>
        ))}
      </div>
      {hint ? (
        <p id={`${gid}-hint`} className="text-small text-soft pt-3">
          {hint}
        </p>
      ) : null}
      <FieldError id={`${gid}-error`} className="pt-3">
        {error}
      </FieldError>
    </fieldset>
  );
}

export type RadioRowsProps = ChoiceCommon & {
  /** Controlled value. Omit (and use `defaultValue`) for an uncontrolled group. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
};

/** Single choice as ruled rows (fieldset + native radios). The chosen row indents and its marker fills lime. */
export function RadioRows({ value, defaultValue, onValueChange, ...rest }: RadioRowsProps) {
  return (
    <ChoiceRows
      kind="radio"
      isChecked={value !== undefined ? (v) => v === value : undefined}
      uncontrolledDefault={(v) => v === defaultValue}
      onToggle={(v, checked) => checked && onValueChange?.(v)}
      {...rest}
    />
  );
}

export type CheckRowsProps = ChoiceCommon & {
  /** Controlled values. Omit (and use `defaultValues`) for an uncontrolled group. */
  values?: readonly string[];
  defaultValues?: readonly string[];
  onValuesChange?: (values: string[]) => void;
};

/** Multiple choice as ruled rows (fieldset + native checkboxes). */
export function CheckRows({ values, defaultValues, onValuesChange, ...rest }: CheckRowsProps) {
  return (
    <ChoiceRows
      kind="checkbox"
      isChecked={values !== undefined ? (v) => values.includes(v) : undefined}
      uncontrolledDefault={(v) => !!defaultValues?.includes(v)}
      onToggle={(v, checked) => {
        if (!values) return;
        onValuesChange?.(checked ? [...values.filter((x) => x !== v), v] : values.filter((x) => x !== v));
      }}
      {...rest}
    />
  );
}

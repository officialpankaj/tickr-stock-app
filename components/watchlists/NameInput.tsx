"use client";

import { useId, useRef, useState } from "react";

type Props = {
  label: string;
  initial?: string;
  /** Returns an error message to show, or null when the name was accepted. */
  onSubmit: (name: string) => string | null;
  onCancel: () => void;
};

/** Inline name field: Enter saves, Esc cancels, clicking away saves a valid change or cancels. */
const NameInput = ({ label, initial = "", onSubmit, onCancel }: Props) => {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const finished = useRef(false);
  const errorId = useId();

  const finish = (action: () => void) => {
    if (finished.current) return;
    finished.current = true;
    action();
  };

  const submit = () => {
    const message = onSubmit(value);
    if (message) setError(message);
    else finished.current = true;
  };

  return (
    <div className="grid gap-1">
      <input
        autoFocus
        value={value}
        aria-label={label}
        aria-invalid={error !== null}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          if (e.key === "Escape") finish(onCancel);
        }}
        onBlur={() => {
          if (finished.current) return;
          if (value.trim() === initial || onSubmit(value) !== null) finish(onCancel);
          else finished.current = true;
        }}
        className="w-40 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[12px] outline-none focus:border-mut aria-invalid:border-dn"
      />
      {error && (
        <p id={errorId} role="alert" className="text-[11px] text-dn">
          {error}
        </p>
      )}
    </div>
  );
};
export default NameInput;

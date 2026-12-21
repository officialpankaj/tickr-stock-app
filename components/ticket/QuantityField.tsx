"use client";

export const QUANTITY_ID = "ticket-quantity";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onStep: (delta: 1 | -1) => void;
  error: string | null;
  errorId: string;
};

const STEP = "w-10 border border-line text-[16px] leading-none transition-colors";

/** A text field, not type="number", so "1e3", "1.5" and "-2" reach validation and get a clear message. */
const QuantityField = ({ value, onChange, onStep, error, errorId }: Props) => (
  <div className="grid gap-1.5">
    <label htmlFor={QUANTITY_ID} className="text-[10px] font-semibold tracking-[.08em] text-mut uppercase">
      Quantity
    </label>
    <div className="flex">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onStep(-1)}
        className={`${STEP} rounded-l-lg border-r-0 bg-dn/12 text-dn hover:bg-dn/22`}
      >
        −
      </button>
      <input
        id={QUANTITY_ID}
        value={value}
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={error !== null}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        className="min-w-0 flex-1 border border-line bg-bg px-2 py-2 text-center num text-[14px] outline-none focus:border-mut aria-invalid:border-dn max-sm:text-[16px]"
      />
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onStep(1)}
        className={`${STEP} rounded-r-lg border-l-0 bg-up/12 text-up hover:bg-up/22`}
      >
        +
      </button>
    </div>
  </div>
);
export default QuantityField;

import type { ComponentProps } from "react";

/** Square icon-only button; `label` is its accessible name and tooltip. */
const IconButton = ({
  label,
  className = "",
  type = "button",
  ...props
}: Omit<ComponentProps<"button">, "aria-label"> & { label: string }) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={`grid size-7 place-items-center rounded-[7px] border border-transparent text-mut transition-colors hover:border-line hover:text-tx disabled:opacity-40 ${className}`}
    {...props}
  />
);
export default IconButton;

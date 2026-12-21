import type { ComponentProps } from "react";

type Variant = "default" | "primary" | "danger";

const BASE =
  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-colors disabled:cursor-default disabled:opacity-40";

const VARIANTS: Record<Variant, string> = {
  default: "border-line bg-panel2 text-mut hover:border-mut hover:text-tx",
  primary: "border-up bg-up/15 text-tx hover:bg-up/25",
  danger: "border-dn/60 bg-dn/12 text-dn hover:bg-dn/22",
};

/** Class string too, for parts that bring their own element (e.g. a dialog's close button). */
export const buttonClass = (variant: Variant = "default") => `${BASE} ${VARIANTS[variant]}`;

const Button = ({
  variant,
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) => (
  <button type={type} className={`${buttonClass(variant)} ${className}`} {...props} />
);
export default Button;

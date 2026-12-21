import type { ComponentProps } from "react";

const Panel = ({ className = "", ...props }: ComponentProps<"section">) => (
  <section className={`rounded-2xl border border-line bg-panel p-3.5 ${className}`} {...props} />
);
export default Panel;

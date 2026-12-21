import type { ComponentProps, ReactNode } from "react";

type Props = ComponentProps<"section"> & { heading?: string; note?: ReactNode; actions?: ReactNode };

const Panel = ({ heading, note, actions, className = "", children, ...props }: Props) => (
  <section className={`rounded-2xl border border-line bg-panel p-3.5 ${className}`} {...props}>
    {heading && (
      <header className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="font-tick text-[13px] font-bold tracking-[.06em] uppercase">{heading}</h2>
        {note && <span className="text-[11.5px] text-mut">{note}</span>}
        {actions && <div className="ml-auto self-center">{actions}</div>}
      </header>
    )}
    {children}
  </section>
);
export default Panel;

"use client";

import { useMemo } from "react";
import AlertForm from "@/components/alerts/AlertForm";
import { ActiveAlerts, TriggeredAlerts } from "@/components/alerts/AlertLists";
import Panel from "@/components/ui/Panel";
import { splitAlerts } from "@/lib/alerts/model";
import { useAlerts } from "@/lib/alerts/useAlerts";

// Shown until saved alerts are read, so a returning user never sees a flash of "no alerts".
const ListsSkeleton = () => (
  <>
    {[0, 1].map((i) => (
      <Panel key={i} aria-busy="true" aria-label="Loading alerts">
        <div className="grid gap-2">
          {Array.from({ length: 3 }, (_, row) => (
            <div key={row} className="h-8 animate-pulse rounded bg-line/50" />
          ))}
        </div>
      </Panel>
    ))}
  </>
);

const AlertsView = () => {
  const alerts = useAlerts();
  const split = useMemo(() => (alerts ? splitAlerts(alerts) : null), [alerts]);

  return (
    <div className="grid items-start gap-3.5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <AlertForm />
      <div className="grid gap-3.5">
        {split ? (
          <>
            <ActiveAlerts alerts={split.active} />
            <TriggeredAlerts alerts={split.triggered} />
          </>
        ) : (
          <ListsSkeleton />
        )}
      </div>
    </div>
  );
};
export default AlertsView;

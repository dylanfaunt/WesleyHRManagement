interface ClockStatusCardProps {
  employeeName: string;
  eventType: "clock_in" | "clock_out";
  occurredAt: string;
}

export function ClockStatusCard({ employeeName, eventType, occurredAt }: ClockStatusCardProps) {
  const time = new Date(occurredAt).toLocaleTimeString("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-brand-muted px-8 py-10 text-center">
      <p className="text-2xl font-bold text-brand-dark">{employeeName}</p>
      <p className="text-xl text-brand-dark">
        {eventType === "clock_in" ? "Clocked in" : "Clocked out"} at {time}
      </p>
    </div>
  );
}

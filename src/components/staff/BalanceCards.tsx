interface BalanceCardsProps {
  personalBalanceDays: number;
  sickBalanceDays: number;
}

export function BalanceCards({ personalBalanceDays, sickBalanceDays }: BalanceCardsProps) {
  const items = [
    { label: "Personal", days: personalBalanceDays },
    { label: "Sick", days: sickBalanceDays },
  ];

  return (
    <div className="grid w-full grid-cols-2 gap-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col items-center gap-1 rounded-lg bg-brand-muted px-2 py-4"
        >
          <span className="text-2xl font-bold text-brand-dark">{item.days}</span>
          <span className="text-sm text-brand-dark">{item.label} days remaining</span>
        </div>
      ))}
    </div>
  );
}

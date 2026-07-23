import Link from "next/link";

export default function AdminHomePage() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-8">
      <Link href="/dashboard" className="text-brand underline">
        ← Dashboard
      </Link>

      <h1 className="text-2xl font-bold text-brand-dark">Admin</h1>

      <div className="flex flex-col gap-3">
        <Link
          href="/admin/requests"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Pending requests
        </Link>
        <Link
          href="/admin/hours"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          All hours
        </Link>
        <Link
          href="/admin/employees"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Manage employees
        </Link>
        <Link
          href="/admin/schedule"
          className="rounded-lg border border-brand-muted px-4 py-4 text-center font-medium text-brand-dark"
        >
          Schedule &amp; holidays
        </Link>
      </div>
    </div>
  );
}

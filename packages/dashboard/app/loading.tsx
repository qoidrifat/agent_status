import { DashboardSkeleton } from "@/components/dashboard-skeleton";

export default function Loading() {
  return (
    <div className="h-full p-5">
      <DashboardSkeleton />
    </div>
  );
}

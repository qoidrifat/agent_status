import { PageSkeleton } from "@/components/page-skeleton";

export default function Loading() {
  return (
    <div className="p-5">
      <PageSkeleton stats={3} rows={8} />
    </div>
  );
}

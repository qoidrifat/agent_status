import { PageSkeleton } from "@/components/page-skeleton";

export default function Loading() {
  return (
    <div className="p-5">
      <PageSkeleton stats={4} rows={6} />
    </div>
  );
}

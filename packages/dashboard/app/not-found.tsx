import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-danger/10">
          <AlertCircle aria-hidden="true" className="h-8 w-8 text-danger" />
        </div>
        <h1 className="mb-2 text-4xl font-bold text-text-primary">404</h1>
        <p className="mb-6 text-text-secondary">
          The page you are looking for does not exist.
        </p>
        <Link
          href="/"
          className="inline-flex items-center rounded-lg bg-accent-primary px-4 py-2 text-sm font-medium text-deep-space transition-colors duration-150 hover:bg-accent-hover"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

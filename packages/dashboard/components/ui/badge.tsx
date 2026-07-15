import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-accent-primary focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-border-subtle bg-slate-dark text-text-secondary",
        success:
          "border-success/30 bg-success-bg text-success",
        warning:
          "border-warning/30 bg-warning-bg text-warning",
        danger:
          "border-danger/30 bg-danger-bg text-danger",
        info:
          "border-info/30 bg-info-bg text-info",
        accent:
          "border-accent-primary/30 bg-accent-primary/10 text-accent-primary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            variant === "success" && "bg-success",
            variant === "warning" && "bg-warning",
            variant === "danger" && "bg-danger",
            variant === "info" && "bg-info",
            variant === "accent" && "bg-accent-primary",
            variant === "default" && "bg-text-muted"
          )}
        />
      )}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };
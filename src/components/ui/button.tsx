import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "stitch-btn-sweep inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-label font-medium disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-primary text-on-primary-action shadow-glow hover:shadow-glow-primary",
        destructive:
          "bg-danger text-white hover:bg-danger/90 hover:shadow-[0_8px_20px_-4px_rgba(239,68,68,0.45)]",
        outline:
          "border border-outline bg-surface-elevated/80 text-on-surface hover:bg-surface hover:border-primary/40",
        secondary:
          "border border-outline/60 bg-surface-elevated text-on-surface hover:bg-surface",
        ghost: "hover:bg-surface-elevated/80 text-muted-text hover:text-on-surface",
        link: "text-secondary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-sm px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/**
 * UZH Frontend Style Guide buttons: full-radius pills, 600 weight, generous
 * hit areas (≥ 44px for the default size — this demo is used by people who
 * aren't always confident with a mouse or touch screen).
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-2 border-transparent text-base font-semibold whitespace-nowrap transition-colors outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uzh-blue disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-uzh-blue text-white hover:bg-uzh-blue-4",
        outline: "border-uzh-blue bg-white text-uzh-blue hover:bg-uzh-tint",
        secondary: "bg-uzh-tint text-uzh-blue hover:bg-uzh-blue-1",
        ghost: "text-uzh-blue hover:bg-uzh-tint",
        destructive: "border-uzh-orange-4 bg-white text-uzh-orange-4 hover:bg-uzh-orange-1",
        "destructive-solid": "bg-uzh-orange-4 text-white hover:bg-uzh-orange-5",
        success: "bg-uzh-apple-5 text-white hover:underline underline-offset-2",
        "on-dark": "bg-white text-uzh-blue hover:bg-uzh-blue-1",
        link: "rounded-none border-0 px-0 text-uzh-link underline underline-offset-2 hover:text-uzh-blue",
      },
      size: {
        default: "min-h-12 px-6 py-2",
        sm: "min-h-10 px-4 py-1.5 text-sm [&_svg:not([class*='size-'])]:size-4",
        xs: "min-h-8 px-3 py-1 text-sm [&_svg:not([class*='size-'])]:size-4",
        lg: "min-h-14 px-8 py-3 text-lg",
        icon: "size-12",
        "icon-sm": "size-10 [&_svg:not([class*='size-'])]:size-4",
        "icon-xs": "size-8 [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

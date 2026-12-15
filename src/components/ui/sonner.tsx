"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { UiClock, UiError, UiSuccess } from "@/components/uzh-icons"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <UiSuccess className="size-5 text-uzh-apple-5" />,
        info: <UiError className="size-5 rotate-180 text-uzh-blue" />,
        warning: <UiError className="size-5 text-uzh-gold-5" />,
        error: <UiError className="size-5 text-uzh-orange-4" />,
        loading: <UiClock className="size-5 animate-pulse text-uzh-blue" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast !text-base !shadow-card",
          title: "!text-base !font-semibold !text-uzh-ink",
          description: "!text-sm !text-uzh-body",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }

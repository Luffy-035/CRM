"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

const Tabs = React.forwardRef(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("flex flex-wrap gap-2", className)}
      {...props}
    />
  )
})
Tabs.displayName = "Tabs"

const TabItem = React.forwardRef(({ className, active, ...props }, ref) => {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
        active ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/40 hover:bg-muted",
        className
      )}
      {...props}
    />
  )
})
TabItem.displayName = "TabItem"

export { Tabs, TabItem }
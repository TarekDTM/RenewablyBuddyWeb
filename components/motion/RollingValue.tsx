"use client"

import type { ReactNode } from "react"

/**
 * Shows a value that changes over time (live readings). Each new value
 * rolls up into place, like iOS numeric text transitions; an unchanged
 * value doesn't move.
 */
export default function RollingValue({ value, children }: { value: string | number | null; children?: ReactNode }) {
  return (
    <span key={String(value)} className="rb-roll">
      {children ?? value}
    </span>
  )
}

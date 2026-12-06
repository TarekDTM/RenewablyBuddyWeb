"use client"

import { ViewTransition, type ReactNode } from "react"

/**
 * Animates a page in and out on navigation, by the link's transition type:
 * nav-forward pushes the new page in from the right, nav-back pops it, and
 * nav-tab crossfades (switching sections). Other updates don't animate.
 * See app/motion.css.
 */
const BY_TYPE = { "nav-forward": "nav-forward", "nav-back": "nav-back", "nav-tab": "nav-tab", default: "none" }

export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={BY_TYPE} exit={BY_TYPE} default="none">
      <div>{children}</div>
    </ViewTransition>
  )
}

/** Link transition types, for NextLink's transitionTypes prop. */
export const FORWARD = ["nav-forward"]
export const BACK = ["nav-back"]
export const TAB = ["nav-tab"]

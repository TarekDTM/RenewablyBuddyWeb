"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { Box, chakra } from "@chakra-ui/react"

interface Option<T extends string | number> {
  value: T
  label: string
}

/**
 * An iOS-style segmented control: a raised thumb slides to the chosen
 * segment with a spring. Keyboard: arrow keys move the choice.
 */
export default function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  label: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null)
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[index]
      if (el) setThumb({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    const observer = new ResizeObserver(measure)
    refs.current.forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [index, options.length])

  const move = (to: number) => {
    const next = (to + options.length) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <Box
      role="radiogroup"
      aria-label={label}
      position="relative"
      display="inline-flex"
      p="2px"
      rounded="lg"
      bg="bg.muted"
      maxW="full"
    >
      {thumb && (
        <Box
          aria-hidden
          position="absolute"
          top="2px"
          bottom="2px"
          left={0}
          rounded="md"
          bg="app.surface"
          shadow="0 1px 2px rgb(0 0 0 / 0.08), 0 3px 8px rgb(0 0 0 / 0.08)"
          style={{
            width: thumb.width,
            transform: `translateX(${thumb.left}px)`,
            transition: "transform 420ms var(--ease-spring), width 420ms var(--ease-ios)",
          }}
        />
      )}
      {options.map((o, i) => {
        const selected = i === index
        return (
          <chakra.button
            key={String(o.value)}
            ref={(el: HTMLButtonElement | null) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => {
              // In right-to-left pages the options run right to left, so the arrows swap.
              const rtl = getComputedStyle(e.currentTarget).direction === "rtl"
              const forward = rtl ? "ArrowLeft" : "ArrowRight"
              const backward = rtl ? "ArrowRight" : "ArrowLeft"
              if (e.key === forward || e.key === "ArrowDown") {
                e.preventDefault()
                move(i + 1)
              } else if (e.key === backward || e.key === "ArrowUp") {
                e.preventDefault()
                move(i - 1)
              }
            }}
            position="relative"
            zIndex={1}
            px={3}
            py="5px"
            fontSize="sm"
            fontWeight={selected ? "semibold" : "medium"}
            color={selected ? "app.foreground" : "app.muted"}
            whiteSpace="nowrap"
            rounded="md"
            cursor="pointer"
            _focusVisible={{ outline: "2px solid", outlineColor: "brand.500", outlineOffset: "1px" }}
          >
            {o.label}
          </chakra.button>
        )
      })}
    </Box>
  )
}

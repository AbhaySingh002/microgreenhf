export const EASE_OUT = [0.22, 1, 0.36, 1] as const

export const PRESS_TRANSITION = {
  duration: 0.15,
  ease: EASE_OUT,
} as const

export const REVEAL_TRANSITION = {
  duration: 0.2,
  ease: EASE_OUT,
} as const

export const STEP_REVEAL_PROPS = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: REVEAL_TRANSITION,
} as const

export const CARD_REVEAL_PROPS = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: REVEAL_TRANSITION,
} as const

export const MEDIA_REVEAL_PROPS = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  transition: REVEAL_TRANSITION,
} as const

export const TAP_FEEDBACK_PROPS = {
  whileTap: { scale: 0.99, transition: PRESS_TRANSITION },
} as const

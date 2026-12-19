import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link, type LinkProps } from '@tanstack/react-router'

type FillState = 'idle' | 'in' | 'out'

type FillLinkProps = {
  to: LinkProps['to']
  children: ReactNode
  /** The button's normal look (size, border, colors, shadow, radius). */
  className?: string
  /** Text color classes applied while the fill is open. */
  activeTextClassName?: string
  /** Color of the circle that grows out from the middle of the text. */
  fillColor?: string
  /** How much the label grows while filled. */
  textScale?: number
}

export function FillLink({
  to,
  children,
  className = '',
  activeTextClassName = '',
  fillColor,
  textScale = 1.08,
}: FillLinkProps) {
  const [state, setState] = useState<FillState>('idle')
  const isIn = state === 'in'

  return (
    <Link
      to={to}
      data-fill={state}
      onMouseEnter={() => setState('in')}
      onMouseLeave={() => setState('out')}
      onFocus={() => setState('in')}
      onBlur={() => setState('out')}
      className={`nav-cell relative inline-flex items-center overflow-hidden transition-[transform,box-shadow,border-color,color] duration-700 motion-reduce:transition-none ${className} ${
        isIn ? activeTextClassName : ''
      }`}
    >
      <span
        aria-hidden="true"
        className="nav-fill"
        style={fillColor ? ({ '--fill': fillColor } as CSSProperties) : undefined}
        onAnimationEnd={(e) => {
          if (e.animationName === 'nav-out') setState('idle')
        }}
      />
      <span
        className="relative z-10 inline-block transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: isIn ? `scale(${textScale})` : 'scale(1)' }}
      >
        {children}
      </span>
    </Link>
  )
}
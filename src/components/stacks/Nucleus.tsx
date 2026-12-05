/**
 * The map's center (see nucleusLayout.ts for the geometry). SVG rings, CSS
 * electrons, and a core whose blurred fill blends every stack's color. The
 * count sits on top in dark ink, which reads at 6:1 or better on every stack
 * color and every blend of them (tests/stacks-page.test.ts checks it).
 */
import type { CSSProperties } from 'react'
import { cn } from '@/components/ui'
import type { StackColor } from '@/types/stack'
import {
  itemCountLabel,
  NUCLEUS_BOX,
  NUCLEUS_CORE,
  nucleusElectrons,
  nucleusFill,
  nucleusRings,
  stackColorVar,
} from './nucleusLayout'

export function Nucleus({
  colors,
  total,
  selected,
  onOpen,
  onFocus,
}: {
  colors: readonly StackColor[]
  total: number
  selected: boolean
  onOpen: () => void
  onFocus: () => void
}) {
  const rings = nucleusRings(colors.length)
  const electrons = nucleusElectrons(colors)
  const fill = nucleusFill(colors)
  const c = NUCLEUS_BOX / 2
  return (
    <div
      className="st-node st-nucleus"
      style={{ width: NUCLEUS_BOX, height: NUCLEUS_BOX }}
    >
      {/* The glow the core throws on the map. */}
      <span
        aria-hidden="true"
        className="st-nucleus-halo"
        style={{ background: fill }}
      />
      <svg
        aria-hidden="true"
        width={NUCLEUS_BOX}
        height={NUCLEUS_BOX}
        className="absolute inset-0 overflow-visible"
      >
        {rings.map((ring, index) => (
          <ellipse
            key={index}
            cx={c}
            cy={c}
            rx={ring.rx}
            ry={ring.ry}
            transform={`rotate(${ring.tilt} ${c} ${c})`}
            fill="none"
            stroke="var(--st-text)"
            strokeOpacity={0.22}
            strokeWidth={1}
          />
        ))}
      </svg>
      {electrons.map((electron, index) => {
        const ring = rings[electron.ring]
        const sweep = `${electron.period / 2}s`
        return (
          <span
            key={index}
            aria-hidden="true"
            className="st-orbit"
            style={{ transform: `rotate(${ring.tilt}deg)` }}
          >
            <span
              className="st-orbit-x"
              style={
                {
                  '--rx': `${ring.rx}px`,
                  transform: `translateX(${electron.x}px)`,
                  animationDuration: sweep,
                  animationDelay: `${electron.delayX}s`,
                } as CSSProperties
              }
            >
              <span
                className="st-orbit-y"
                style={
                  {
                    '--ry': `${ring.ry}px`,
                    transform: `translateY(${electron.y}px)`,
                    animationDuration: sweep,
                    animationDelay: `${electron.delayY}s`,
                  } as CSSProperties
                }
              >
                <span
                  className="st-electron"
                  style={
                    {
                      '--electron': stackColorVar(electron.color),
                    } as CSSProperties
                  }
                />
              </span>
            </span>
          </span>
        )
      })}
      <button
        type="button"
        data-node
        onClick={onOpen}
        onFocus={onFocus}
        aria-label={`Your AgentLemon library, ${itemCountLabel(total)}. Open the board.`}
        className={cn(
          'st-node st-nucleus-core',
          selected &&
            'outline-2 outline-offset-4 outline-dashed outline-[var(--st-lemon)]',
        )}
        style={{
          left: '50%',
          top: '50%',
          width: NUCLEUS_CORE,
          height: NUCLEUS_CORE,
        }}
      >
        <span
          aria-hidden="true"
          className="st-nucleus-blend"
          style={{ background: fill }}
        />
        <span aria-hidden="true" className="st-nucleus-gloss" />
        <span className="relative grid place-items-center text-center leading-none">
          {total > 0 ? (
            <>
              <span className="block text-[32px] font-bold tabular-nums">
                {total}
              </span>
              <span className="mt-1 block text-[13px] font-semibold">
                {total === 1 ? 'item' : 'items'}
              </span>
            </>
          ) : (
            <span className="block text-[13px] leading-4 font-semibold whitespace-nowrap">
              No items yet
            </span>
          )}
        </span>
      </button>
    </div>
  )
}

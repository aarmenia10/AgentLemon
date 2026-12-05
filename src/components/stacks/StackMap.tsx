/**
 * The mission-control map (ST-3): the library at the center, one reticle hub
 * per stack on an ellipse, items orbiting their hub, split councils on the
 * orbit, and glass overlays with metrics, a live feed and a 24-hour
 * timeline. Every number comes from the activity log. The layout is
 * computed (mapLayout.ts); there is no graph library.
 */
import { Maximize2, Minus, Plus } from 'lucide-react'
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { cn } from '@/components/ui'
import {
  activityMetrics,
  APP_LABELS,
  capabilityChecks,
  councilParts,
  coverage,
  feedRows,
  hourlyBuckets,
  itemKey,
  itemsOn,
  loadsByStack,
  monogram,
  parseItemKey,
  splitWarnings,
  stackById,
  stackName,
  type FeedRow,
} from '@/lib/stacks'
import { Link } from '@/router/Router'
import type {
  ActivityEvent,
  ActivityType,
  ItemKey,
  ItemKind,
  Stack,
  StacksDoc,
} from '@/types/stack'
import {
  computeLayout,
  CORE,
  layoutBounds,
  line,
  UNSORTED_RADIUS,
  WORLD,
  type CouncilArc,
  type HubNode,
  type ItemNode,
  type MapLayout,
  type MoreNode,
} from './mapLayout'
import {
  KIND_LABEL,
  readStatus,
  relativeTime,
  Sparkline,
  stackColor,
  type MoveTarget,
} from './parts'
import { hasDragPayload, readDragPayload, setDragPayload } from './StackBoard'
import { LIVE_LABEL, type LiveStatus } from './live'
import { itemCountLabel, NUCLEUS_CAPTION_TOP } from './nucleusLayout'
import { Nucleus } from './Nucleus'
import { isCouncil, type LoadedItem, type RecentMove } from './useStacks'

export interface MapActions {
  openMove: (target: MoveTarget) => void
  move: (key: ItemKey, from: string | null, to: string, copy: boolean) => void
  openSplit: (councilId: string, preset?: Record<string, string>) => void
  newStack: () => void
  rules: () => void
  showBoard: (focus?: string | null) => void
}

type Filter = 'skill' | 'agent' | 'council' | 'unsorted' | 'shared' | 'live'
type FeedFilter = 'all' | 'load' | 'save' | 'move' | 'handoff'

const LIVE_WINDOW = 5 * 60 * 1000
const PING_WINDOW = 60 * 1000

const TAG_COLOR: Record<ActivityType, string> = {
  load: 'var(--st-agent)',
  read: 'var(--st-c-teal)',
  handoff: 'var(--st-lemon)',
  save: 'var(--st-council)',
  split: 'var(--st-council)',
  move: 'var(--st-muted)',
  warn: 'var(--st-warn)',
}

const KIND_CORE: Record<ItemKind, string> = {
  skill: 'var(--st-lemon)',
  agent: 'var(--st-agent)',
  council: 'var(--st-council)',
}

const age = (event: ActivityEvent, now: number) => now - Date.parse(event.at)

/* ---------- Ground ---------- */

function seeded(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

const STARS = (() => {
  const random = seeded(7)
  const stars = Array.from({ length: 64 }, () => ({
    x: random() * 1000,
    y: random() * 640,
    r: 0.6 + random() * 1.1,
  }))
  const links: [number, number][] = []
  stars.forEach((a, i) => {
    let made = 0
    stars.forEach((b, j) => {
      if (j <= i || made >= 2) return
      if (Math.hypot(a.x - b.x, a.y - b.y) < 80) {
        links.push([i, j])
        made++
      }
    })
  })
  return { stars, links }
})()

function Ground() {
  return (
    <div aria-hidden="true">
      <div className="st-haze" />
      <svg className="st-hexgrid size-full" aria-hidden="true">
        <defs>
          <pattern
            id="st-hex-pattern"
            width="56"
            height="48.5"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M14 0 L42 0 L56 24.25 L42 48.5 L14 48.5 L0 24.25 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#st-hex-pattern)" />
      </svg>
      <svg
        className="st-stars size-full"
        viewBox="0 0 1000 640"
        preserveAspectRatio="xMidYMid slice"
      >
        {STARS.links.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={STARS.stars[a].x}
            y1={STARS.stars[a].y}
            x2={STARS.stars[b].x}
            y2={STARS.stars[b].y}
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="0.5"
          />
        ))}
        {STARS.stars.map((star, index) => (
          <circle
            key={index}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill="currentColor"
          />
        ))}
      </svg>
      <div
        className="st-bokeh"
        style={{
          left: '-4%',
          top: '8%',
          width: 260,
          height: 260,
          backgroundColor: 'var(--st-agent)',
        }}
      />
      <div
        className="st-bokeh"
        style={{
          right: '-3%',
          bottom: '10%',
          width: 320,
          height: 320,
          backgroundColor: 'var(--st-c-teal)',
          animationDelay: '-12s',
        }}
      />
      <div
        className="st-bokeh"
        style={{
          right: '22%',
          top: '-6%',
          width: 180,
          height: 180,
          backgroundColor: 'var(--st-lemon)',
          opacity: 0.18,
          animationDelay: '-24s',
        }}
      />
    </div>
  )
}

/* ---------- Nodes ---------- */

function arcPath(r: number, c: number, start: number, end: number) {
  const s = ((start - 90) * Math.PI) / 180
  const e = ((end - 90) * Math.PI) / 180
  const large = end - start > 180 ? 1 : 0
  return `M${c + r * Math.cos(s)} ${c + r * Math.sin(s)} A${r} ${r} 0 ${large} 1 ${c + r * Math.cos(e)} ${c + r * Math.sin(e)}`
}

/**
 * Where a hub's status pill sits: toward the core, where items never orbit,
 * with its near edge just outside the ring.
 */
function pillSpot(hub: HubNode, c: number, label: string) {
  const dx = CORE.x - hub.x
  const dy = CORE.y - hub.y
  const length = Math.hypot(dx, dy) || 1
  const ux = dx / length
  const uy = dy / length
  // 10px mono caps with letter spacing, plus padding and the live dot.
  const halfWidth = (label.length * 6.9 + 34) / 2
  const reach = c + 6 + Math.abs(ux) * halfWidth + Math.abs(uy) * 12
  return { left: c + ux * reach, top: c + uy * reach }
}

function Hub({
  hub,
  mix,
  loads,
  now,
  dim,
  selected,
  over,
  onSelect,
  onHover,
  onDragOver,
  onDragLeave,
  onDrop,
}: {
  hub: HubNode
  mix: { skill: number; agent: number; council: number }
  loads: number
  now: number
  dim: boolean
  selected: boolean
  over: boolean
  onSelect: () => void
  onHover: (on: boolean) => void
  onDragOver: (event: DragEvent) => void
  onDragLeave: () => void
  onDrop: (event: DragEvent) => void
}) {
  const { stack, size } = hub
  const c = size / 2
  const color = stackColor(stack.color)
  const read = stack.last_read_at ? now - Date.parse(stack.last_read_at) : null
  const live = read !== null && read < 2 * 60 * 1000
  const status = live
    ? `READING NOW · ${loads} LOADS`
    : read !== null
      ? `ACTIVE ${relativeTime(stack.last_read_at, now).replace(' ago', '').toUpperCase()} AGO · ${loads} LOADS`
      : 'NOT CHECKED IN YET'
  const total = mix.skill + mix.agent + mix.council
  const segments: [string, number][] = [
    ['var(--st-lemon)', mix.skill],
    ['var(--st-agent)', mix.agent],
    ['var(--st-council)', mix.council],
  ]
  let cursor = 0
  const ticks = Array.from({ length: 60 }, (_, index) => {
    const angle = (index * 6 * Math.PI) / 180
    const long = index % 5 === 0
    const r1 = c - 3
    const r2 = c - (long ? 12 : 8)
    return (
      <line
        key={index}
        x1={c + r1 * Math.sin(angle)}
        y1={c - r1 * Math.cos(angle)}
        x2={c + r2 * Math.sin(angle)}
        y2={c - r2 * Math.cos(angle)}
        stroke={color}
        strokeOpacity={long ? 0.8 : 0.4}
        strokeWidth={long ? 1.5 : 1}
      />
    )
  })
  return (
    <div
      className={cn('st-node', dim && 'st-dim')}
      style={{ left: hub.x, top: hub.y, width: size, height: size }}
    >
      {selected && <span className="st-selected" />}
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        className="st-spin-slow absolute inset-0"
        style={{ opacity: read === null ? 0.5 : 1 }}
      >
        {ticks}
        <circle
          cx={c}
          cy={c}
          r={c - 17}
          fill="none"
          stroke={color}
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeDasharray="60 14 8 14"
        />
        <path d={`M${c - 5} 1 L${c + 5} 1 L${c} 9 Z`} fill={color} />
      </svg>
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        className="absolute inset-0"
      >
        {total === 0 ? (
          <circle
            cx={c}
            cy={c}
            r={c - 28}
            fill="none"
            stroke="var(--st-line)"
            strokeWidth="4"
          />
        ) : (
          segments.map(([fill, count]) => {
            if (!count) return null
            const share = (count / total) * 360
            const start = cursor + 3
            const end = cursor + share - 3
            cursor += share
            return end > start ? (
              <path
                key={fill}
                d={arcPath(c - 28, c, start, end)}
                fill="none"
                stroke={fill}
                strokeWidth="4"
                strokeLinecap="round"
              />
            ) : null
          })
        )}
      </svg>
      <button
        type="button"
        data-node
        className="st-node grid place-items-center text-center"
        style={{
          left: '50%',
          top: '50%',
          width: size - 76,
          height: size - 76,
          backgroundColor: 'var(--st-espresso)',
          border: `2px solid ${color}`,
          boxShadow: over
            ? `0 0 0 6px color-mix(in srgb, ${color} 45%, transparent), inset 0 0 24px color-mix(in srgb, ${color} 45%, transparent)`
            : `inset 0 0 22px color-mix(in srgb, ${color} ${read === null ? 18 : 35}%, transparent), 0 0 30px color-mix(in srgb, ${color} ${read === null ? 10 : 25}%, transparent)`,
          color,
        }}
        aria-label={`${stack.name} stack, ${APP_LABELS[stack.app]}. ${readStatus(stack, now)}. ${loads} loads in 24 hours.`}
        onClick={onSelect}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {live && <span className="st-pulse" />}
        <span>
          <span
            className="block font-mono text-2xl font-semibold"
            style={{ color: 'var(--st-text)' }}
          >
            {monogram(stack.name)}
          </span>
          <span className="st-label block max-w-24 truncate text-[10px] tracking-[0.12em] uppercase">
            {stack.name}
          </span>
        </span>
      </button>
      <span
        className="st-chip absolute whitespace-nowrap"
        style={{
          // On the core side of the hub, where items never orbit.
          ...pillSpot(hub, c, status),
          transform: 'translate(-50%, -50%)',
          borderStyle: read === null ? 'dashed' : 'solid',
          borderColor: read === null ? 'var(--st-line)' : color,
          backgroundColor: 'var(--st-glass)',
          fontSize: 10,
        }}
      >
        {live && <span className="st-live-dot" aria-hidden="true" />}
        {status}
      </span>
    </div>
  )
}

function KindCore({ kind, faded }: { kind: ItemKind; faded?: boolean }) {
  const color = KIND_CORE[kind]
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block',
        kind === 'skill' && 'size-3 rounded-full',
        kind === 'agent' && 'st-diamond size-2.5 rounded-[2px]',
        kind === 'council' && 'st-hex size-3.5',
      )}
      style={{
        backgroundColor: color,
        boxShadow: `0 0 10px ${color}`,
        opacity: faded ? 0.55 : 1,
      }}
    />
  )
}

function Label({
  side,
  children,
  offset = 22,
}: {
  side: 'left' | 'right'
  children: ReactNode
  offset?: number
}) {
  return (
    <span
      className="st-label absolute top-1/2 -translate-y-1/2"
      style={side === 'right' ? { left: offset } : { right: offset }}
    >
      {children}
    </span>
  )
}

function ItemDot({
  node,
  color,
  dim,
  selected,
  ping,
  onSelect,
  onOpen,
  onHover,
}: {
  node: ItemNode
  color: string | null
  dim: boolean
  selected: boolean
  ping: boolean
  onSelect: () => void
  onOpen: (anchor: { x: number; y: number }) => void
  onHover: (on: boolean) => void
}) {
  const unsorted = node.stack === null
  return (
    <button
      type="button"
      data-node
      draggable
      onDragStart={(event) =>
        setDragPayload(event, { key: node.key, from: node.stack })
      }
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return
        event.preventDefault()
        const rect = event.currentTarget.getBoundingClientRect()
        onOpen({ x: rect.right + 8, y: rect.top })
      }}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      onFocus={() => onHover(true)}
      onBlur={() => onHover(false)}
      aria-label={`${node.name}, ${KIND_LABEL[node.kind]}, ${unsorted ? 'on the bench' : 'on this stack'}. Press Enter to move it.`}
      className={cn(
        'st-node grid size-[30px] cursor-grab place-items-center active:cursor-grabbing',
        dim && 'st-dim',
      )}
      style={{
        left: node.x,
        top: node.y,
        border: `2px ${unsorted ? 'dashed' : 'solid'} ${color ?? 'var(--st-lemon)'}`,
        backgroundColor: 'var(--st-ground)',
        boxShadow: unsorted
          ? undefined
          : `0 0 12px color-mix(in srgb, ${color} 40%, transparent)`,
      }}
    >
      {ping && <span className="st-ping" />}
      {selected && <span className="st-selected" />}
      <KindCore kind={node.kind} faded={unsorted} />
      <Label side={node.labelSide}>{node.name}</Label>
    </button>
  )
}

function MoreDot({
  node,
  color,
  onOpen,
}: {
  node: MoreNode
  color: string
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      data-node
      onClick={onOpen}
      aria-label={`${node.count} more items. Open the board.`}
      className="st-node grid h-[30px] min-w-[30px] place-items-center px-2 font-mono text-[11px]"
      style={{
        left: node.x,
        top: node.y,
        border: `2px dashed ${color}`,
        backgroundColor: 'var(--st-ground)',
        color: 'var(--st-text)',
      }}
    >
      +{node.count}
      <Label side={node.labelSide} offset={30}>
        MORE
      </Label>
    </button>
  )
}

function CouncilNode({
  arc,
  doc,
  dim,
  selected,
  ping,
  onSelect,
  onOpen,
  onHover,
}: {
  arc: CouncilArc
  doc: StacksDoc
  dim: boolean
  selected: boolean
  ping: boolean
  onSelect: () => void
  onOpen: (anchor: { x: number; y: number }) => void
  onHover: (on: boolean) => void
}) {
  const pills = arc.stages
    .map(
      (stage) =>
        `${stage.order} ${stage.stacks.map((id) => stackName(doc, id).toUpperCase()).join('+') || '—'}`,
    )
    .join(' → ')
  return (
    <>
      <button
        type="button"
        data-node
        draggable
        onDragStart={(event) =>
          setDragPayload(event, { key: arc.key, from: arc.from })
        }
        onClick={onSelect}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          const rect = event.currentTarget.getBoundingClientRect()
          onOpen({ x: rect.right + 8, y: rect.top })
        }}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
        aria-label={`${arc.name}, council split across ${pills.replace(/→/g, 'then')}. ${arc.memberCount} members.`}
        className={cn(
          'st-node grid size-10 place-items-center rounded-none',
          dim && 'st-dim',
        )}
        style={{ left: arc.x, top: arc.y }}
      >
        {ping && <span className="st-ping" />}
        {selected && <span className="st-selected" />}
        <span
          aria-hidden="true"
          className="st-hex grid size-10 place-items-center font-mono text-xs font-bold"
          style={{
            backgroundColor: 'var(--st-council)',
            color: 'var(--st-tile-ink)',
            filter: 'drop-shadow(0 0 10px var(--st-council))',
          }}
        >
          {arc.memberCount}
        </span>
      </button>
      <span
        aria-hidden="true"
        className={cn('st-label absolute text-center', dim && 'st-dim')}
        style={{
          left: arc.labelX,
          top: arc.labelY,
          transform: 'translate(-50%, -50%)',
        }}
      >
        <span className="block">{arc.name}</span>
        <span
          className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] tracking-[0.08em]"
          style={{
            border: '1px solid var(--st-council)',
            backgroundColor: 'var(--st-glass)',
          }}
        >
          {pills}
        </span>
      </span>
    </>
  )
}

/* ---------- Lines ---------- */

function Lines({
  layout,
  doc,
  related,
  hidden,
}: {
  layout: MapLayout
  doc: StacksDoc
  related: Set<string> | null
  hidden: Set<Filter>
}) {
  const dim = (id: string) => (related && !related.has(id) ? 0.4 : 1)
  const hub = (id: string) => layout.hubs.find((item) => item.id === id)
  return (
    <svg
      aria-hidden="true"
      width={WORLD.width}
      height={WORLD.height}
      className="pointer-events-none absolute inset-0 overflow-visible"
    >
      <defs>
        <filter id="st-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        {layout.hubs.map((item) => (
          <linearGradient
            key={item.id}
            id={`st-spoke-${item.id}`}
            gradientUnits="userSpaceOnUse"
            x1={CORE.x}
            y1={CORE.y}
            x2={item.x}
            y2={item.y}
          >
            <stop offset="0" stopColor="var(--st-lemon)" />
            <stop offset="1" stopColor={stackColor(item.stack.color)} />
          </linearGradient>
        ))}
        {layout.councils.map((arc) => {
          const a = hub(arc.from)
          const b = hub(arc.to)
          if (!a || !b) return null
          return (
            <linearGradient
              key={arc.id}
              id={`st-arc-${arc.name}`}
              gradientUnits="userSpaceOnUse"
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
            >
              <stop offset="0" stopColor={stackColor(a.stack.color)} />
              <stop offset="0.5" stopColor="var(--st-council)" />
              <stop offset="1" stopColor={stackColor(b.stack.color)} />
            </linearGradient>
          )
        })}
      </defs>
      <path
        d={layout.orbit}
        fill="none"
        stroke="var(--st-line)"
        strokeWidth="1.5"
        strokeDasharray="2 8"
      />
      {!hidden.has('unsorted') && layout.unsorted.length > 0 && (
        <circle
          cx={CORE.x}
          cy={CORE.y}
          r={UNSORTED_RADIUS}
          fill="none"
          stroke="var(--st-lemon)"
          strokeOpacity="0.45"
          strokeDasharray="4 6"
        />
      )}
      {layout.hubs.map((item) => (
        <g key={item.id} opacity={dim(item.id)}>
          <path
            d={line(CORE, item)}
            stroke={`url(#st-spoke-${item.id})`}
            strokeWidth="6"
            opacity="0.35"
            filter="url(#st-glow)"
          />
          <path
            d={line(CORE, item)}
            stroke={`url(#st-spoke-${item.id})`}
            strokeWidth="1.5"
          />
        </g>
      ))}
      {layout.items.map((node) => {
        if (hidden.has(node.kind)) return null
        const owner = hub(node.stack ?? '')
        if (!owner) return null
        return (
          <path
            key={node.id}
            d={line(owner, node)}
            stroke={stackColor(owner.stack.color)}
            strokeOpacity="0.45"
            strokeWidth="1"
            opacity={dim(node.id)}
          />
        )
      })}
      {!hidden.has('shared') &&
        layout.councils.map((arc) => (
          <g key={arc.id} opacity={dim(arc.id)}>
            <path
              d={arc.path}
              fill="none"
              stroke={`url(#st-arc-${arc.name})`}
              strokeWidth="8"
              opacity="0.35"
              filter="url(#st-glow)"
            />
            <path
              d={arc.path}
              fill="none"
              stroke={`url(#st-arc-${arc.name})`}
              strokeWidth="2.5"
            />
            <path
              d={arc.path}
              fill="none"
              stroke="var(--st-text)"
              strokeOpacity="0.8"
              strokeWidth="1.2"
              className="st-flow"
            />
          </g>
        ))}
      {doc.stacks.length === 0 && (
        <text
          x={CORE.x}
          y={CORE.y + 190}
          textAnchor="middle"
          fill="var(--st-muted)"
          fontSize="13"
        >
          No stacks yet. Use New stack to add the AIs you use.
        </text>
      )}
    </svg>
  )
}

function Particle({
  path,
  color,
  once,
  delay = 0,
}: {
  path: string
  color: string
  once?: boolean
  delay?: number
}) {
  return (
    <span
      aria-hidden="true"
      className={cn('st-particle', once && 'st-particle-once')}
      style={
        {
          offsetPath: `path('${path}')`,
          backgroundColor: color,
          boxShadow: `0 0 10px ${color}, 0 0 4px ${color}`,
          animationDelay: `${delay}s`,
        } as CSSProperties
      }
    />
  )
}

/* ---------- Overlays ---------- */

function MetricTile({
  label,
  value,
  spark,
  children,
}: {
  label: string
  value: ReactNode
  spark?: readonly number[]
  children?: ReactNode
}) {
  return (
    <div className="st-glass st-tile min-w-0 px-3 py-2.5">
      <dt className="st-muted font-mono text-[10px] leading-4 tracking-[0.12em]">
        {label}
      </dt>
      <dd className="mt-1">
        <div className="flex items-end justify-between gap-2">
          <span className="shrink-0 text-xl leading-7 font-semibold tabular-nums">
            {value}
          </span>
          {spark && (
            <Sparkline
              values={spark}
              color="var(--st-lemon)"
              className="h-7 w-16 min-w-0 shrink"
            />
          )}
        </div>
        {children}
      </dd>
    </div>
  )
}

function laneCellColor(stack: Stack, intensity: number) {
  return `color-mix(in srgb, ${stackColor(stack.color)} ${Math.round(18 + intensity * 72)}%, transparent)`
}

function Timeline({
  doc,
  events,
  now,
}: {
  doc: StacksDoc
  events: readonly ActivityEvent[]
  now: number
}) {
  const buckets = hourlyBuckets(events, doc.stacks, now)
  const max = Math.max(
    1,
    ...Object.values(buckets).flatMap((list) => list.map((b) => b.total)),
  )
  const hourLabel = (index: number) => {
    const at = new Date(now - (23 - index) * 60 * 60 * 1000)
    return `${String(at.getHours()).padStart(2, '0')}:00`
  }
  return (
    <section
      aria-label="Activity in the last 24 hours"
      className="st-glass px-3 py-2.5"
    >
      <div className="flex items-baseline justify-between">
        <p className="st-muted font-mono text-[10px] tracking-[0.12em]">
          LAST 24 HOURS
        </p>
        <p className="st-muted font-mono text-[10px]">
          <span
            className="mr-1 inline-block size-2 rounded-full"
            style={{ backgroundColor: 'var(--st-council)' }}
          />
          SAVE
          <span
            className="mr-1 ml-3 inline-block size-2 rotate-45"
            style={{ backgroundColor: 'var(--st-lemon)' }}
          />
          HANDOFF
        </p>
      </div>
      <div className="mt-2 max-h-36 space-y-1 overflow-y-auto pr-1">
        {doc.stacks.map((stack) => {
          const lane = buckets[stack.id] ?? []
          const empty = lane.every((bucket) => bucket.total === 0)
          return (
            <div key={stack.id} className="flex items-center gap-2">
              <span className="st-label w-20 shrink-0 truncate text-[10px] uppercase">
                {stack.name}
              </span>
              <div className="relative flex h-4 flex-1 gap-px">
                {empty ? (
                  <span className="st-muted text-[11px] leading-4">
                    No activity in 24 hours
                  </span>
                ) : (
                  lane.map((bucket, index) => (
                    <span
                      key={index}
                      title={`${hourLabel(index)}: ${bucket.loads} loads, ${bucket.saves} saves`}
                      className="relative flex-1 rounded-[2px]"
                      style={{
                        backgroundColor: bucket.total
                          ? laneCellColor(stack, bucket.total / max)
                          : 'color-mix(in srgb, var(--st-text) 5%, transparent)',
                      }}
                    >
                      {bucket.saves > 0 && (
                        <span
                          className="absolute -bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full"
                          style={{ backgroundColor: 'var(--st-council)' }}
                        />
                      )}
                      {bucket.handoffs > 0 && (
                        <span
                          className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rotate-45"
                          style={{ backgroundColor: 'var(--st-lemon)' }}
                        />
                      )}
                    </span>
                  ))
                )}
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -bottom-1 right-0 w-px"
                  style={{ backgroundColor: 'var(--st-lemon)' }}
                />
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-1 flex gap-2">
        <span className="w-20 shrink-0" />
        <div className="st-muted flex flex-1 justify-between font-mono text-[10px]">
          <span>{hourLabel(0)}</span>
          <span>{hourLabel(6)}</span>
          <span>{hourLabel(12)}</span>
          <span>{hourLabel(18)}</span>
          <span style={{ color: 'var(--st-lemon)' }}>NOW</span>
        </div>
      </div>
    </section>
  )
}

/**
 * Keys of rows that arrived after the feed first showed, so only those
 * settle in. Rows already there on load, or back after a filter change, hold
 * still.
 */
function useNewRows(rows: readonly FeedRow[]) {
  const seen = useRef<Set<string> | null>(null)
  const fresh = useRef<Set<string>>(new Set())
  if (seen.current === null) {
    seen.current = new Set(rows.map((row) => row.key))
  } else {
    for (const row of rows)
      if (!seen.current.has(row.key)) {
        seen.current.add(row.key)
        fresh.current.add(row.key)
      }
  }
  return fresh.current
}

function Feed({
  rows,
  filter,
  setFilter,
  onPick,
  live,
}: {
  rows: FeedRow[]
  filter: FeedFilter
  setFilter: (filter: FeedFilter) => void
  onPick: (row: FeedRow) => void
  live: LiveStatus
}) {
  const fresh = useNewRows(rows)
  const filters: [FeedFilter, string][] = [
    ['all', 'All'],
    ['load', 'Loads'],
    ['save', 'Saves'],
    ['move', 'Moves'],
    ['handoff', 'Handoffs'],
  ]
  const shown = rows.filter((row) =>
    filter === 'all'
      ? true
      : filter === 'move'
        ? row.type === 'move' || row.type === 'split'
        : row.type === filter,
  )
  return (
    <section
      aria-labelledby="st-feed-heading"
      className="st-glass flex min-h-0 flex-1 flex-col p-3"
    >
      <div className="flex items-center justify-between">
        <h2
          id="st-feed-heading"
          className="font-mono text-[11px] tracking-[0.12em]"
        >
          ACTIVITY
        </h2>
        <span className="st-muted inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.12em] uppercase">
          <span
            aria-hidden="true"
            className={cn(
              'size-2 rounded-full',
              live === 'live' && 'st-live-dot',
            )}
            style={{
              backgroundColor:
                live === 'live'
                  ? 'var(--st-council)'
                  : live === 'offline'
                    ? 'var(--st-warn)'
                    : 'var(--st-muted)',
            }}
          />
          {LIVE_LABEL[live]}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {filters.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className="st-chip"
            style={{ fontSize: 10 }}
          >
            {label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="st-muted mt-3 text-xs">
          {rows.length === 0
            ? 'Quiet so far. Loads, saves and moves show up here as they happen.'
            : 'Nothing of this kind yet.'}
        </p>
      ) : (
        <ol className="st-fade-bottom mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 pb-6">
          {shown.map((row) => (
            <li
              key={row.key}
              className={fresh.has(row.key) ? 'st-row-in' : undefined}
            >
              <button
                type="button"
                onClick={() => onPick(row)}
                className="flex w-full items-start gap-2 rounded-lg px-1.5 py-1 text-left text-xs hover:bg-[var(--st-line)] focus-visible:outline-2 focus-visible:outline-[var(--st-lemon)]"
              >
                <span className="st-muted shrink-0 font-mono text-[10px] leading-5">
                  {new Date(row.at).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span
                  className="shrink-0 rounded px-1 font-mono text-[10px] leading-5 font-semibold"
                  style={{
                    color: TAG_COLOR[row.type],
                    border: `1px solid ${TAG_COLOR[row.type]}`,
                  }}
                >
                  {row.tag}
                </span>
                <span className="min-w-0 leading-5">{row.text}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

const LEGEND: { id: Filter; label: string; mark: ReactNode }[] = [
  {
    id: 'skill',
    label: 'Skill',
    mark: <KindCore kind="skill" />,
  },
  {
    id: 'agent',
    label: 'Agent',
    mark: <KindCore kind="agent" />,
  },
  {
    id: 'council',
    label: 'Council',
    mark: <KindCore kind="council" />,
  },
  {
    id: 'unsorted',
    label: 'On the bench',
    mark: (
      <span
        className="block size-3 rounded-full border border-dashed"
        style={{ borderColor: 'var(--st-lemon)' }}
      />
    ),
  },
  {
    id: 'shared',
    label: 'Shared council',
    mark: (
      <span
        className="block h-0.5 w-4 rounded-full"
        style={{
          background:
            'linear-gradient(90deg, var(--st-c-orange), var(--st-council), var(--st-c-teal))',
        }}
      />
    ),
  },
  {
    id: 'live',
    label: 'Live activity',
    mark: (
      <span
        className="block size-2 rounded-full"
        style={{
          backgroundColor: 'var(--st-lemon)',
          boxShadow: '0 0 6px var(--st-lemon)',
        }}
      />
    ),
  },
]

/* ---------- Inspector ---------- */

function MiniLanes({
  doc,
  council,
}: {
  doc: StacksDoc
  council: LoadedItem & { members: NonNullable<LoadedItem['members']> }
}) {
  const parts = councilParts(doc, council)
  const lanes = parts.by_stack
    .map(({ stack }) => stackById(doc, stack))
    .filter((stack): stack is Stack => !!stack)
  const handoffAfter = new Set(
    parts.handoffs.map(({ from_stage }) => from_stage),
  )
  return (
    <div className="mt-3 overflow-x-auto">
      <div
        className="grid gap-1 text-[10px]"
        style={{
          gridTemplateColumns: `4.5rem ${parts.stages.map((stage) => (handoffAfter.has(stage.order) ? 'minmax(4rem,1fr) 1.5rem' : 'minmax(4rem,1fr)')).join(' ')}`,
        }}
      >
        <span />
        {parts.stages.map((stage) => (
          <span key={stage.order} className="contents">
            <span className="st-muted font-mono tracking-[0.1em]">
              STAGE {stage.order}
            </span>
            {handoffAfter.has(stage.order) && <span />}
          </span>
        ))}
        {lanes.map((stack) => (
          <span key={stack.id} className="contents">
            <span className="st-label truncate uppercase">{stack.name}</span>
            {parts.stages.map((stage) => {
              const roles = stage.members
                .filter((member) => member.stack === stack.id)
                .map(({ role }) => role)
              return (
                <span key={stage.order} className="contents">
                  <span
                    className="rounded px-1.5 py-1 leading-tight"
                    style={{
                      backgroundColor: roles.length
                        ? `color-mix(in srgb, ${stackColor(stack.color)} 30%, transparent)`
                        : 'transparent',
                      border: roles.length
                        ? `1px solid ${stackColor(stack.color)}`
                        : '1px dashed var(--st-line)',
                    }}
                  >
                    {roles.join(', ') || '·'}
                  </span>
                  {handoffAfter.has(stage.order) && (
                    <span className="grid place-items-center">
                      {stack.id === lanes[0]?.id && (
                        <svg width="22" height="10" aria-hidden="true">
                          <path
                            d="M1 5 L17 5"
                            stroke="var(--st-lemon)"
                            strokeWidth="2"
                            className="st-flow"
                          />
                          <path
                            d="M15 1 L21 5 L15 9 Z"
                            fill="var(--st-lemon)"
                          />
                        </svg>
                      )}
                    </span>
                  )}
                </span>
              )
            })}
          </span>
        ))}
      </div>
      {parts.handoffs.length > 0 && (
        <p
          className="mt-2 font-mono text-[10px] tracking-[0.1em]"
          style={{ color: 'var(--st-lemon)' }}
        >
          HANDOFF{' '}
          {parts.handoffs
            .map(
              (handoff) =>
                `${stackName(doc, handoff.from_stack).toUpperCase()} → ${stackName(doc, handoff.to_stack).toUpperCase()}`,
            )
            .join(' · ')}
        </p>
      )}
    </div>
  )
}

const glassButton =
  'inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-semibold transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--st-lemon)]'

function Inspector({
  selected,
  doc,
  items,
  layout,
  now,
  loads,
  actions,
}: {
  selected: string | null
  doc: StacksDoc
  items: readonly LoadedItem[]
  layout: MapLayout
  now: number
  loads: Record<string, number>
  actions: MapActions
}) {
  const { covered, total } = coverage(doc, items)
  let body: ReactNode
  if (!selected || selected === 'core') {
    body = (
      <>
        <p className="st-muted font-mono text-[10px] tracking-[0.12em]">
          YOUR LIBRARY
        </p>
        <p className="mt-1 text-lg font-semibold">{itemCountLabel(total)}</p>
        <p className="st-muted mt-1 text-xs leading-5">
          {total === 0
            ? 'Save a skill, agent or council from a chat, or upload one, and it shows up here.'
            : `${covered} on a stack, ${total - covered} on the bench. Select a hub, an item or a council to see it here.`}
        </p>
        <button
          type="button"
          onClick={() => actions.showBoard()}
          className={cn(glassButton, 'mt-3 border border-[var(--st-line)]')}
        >
          Open the board
        </button>
      </>
    )
  } else if (selected.startsWith('hub:')) {
    const stack = stackById(doc, selected.slice(4))
    if (stack) {
      const on = itemsOn(doc, stack.id, items)
      const count = (kind: ItemKind) =>
        on.filter((item) => item.kind === kind).length
      body = (
        <>
          <p className="st-muted font-mono text-[10px] tracking-[0.12em]">
            STACK · {APP_LABELS[stack.app].toUpperCase()}
          </p>
          <p className="mt-1 text-lg font-semibold">{stack.name}</p>
          <p className="st-muted text-xs">{readStatus(stack, now)}</p>
          <p className="mt-2 text-xs">
            {count('skill')} skills · {count('agent')} agents ·{' '}
            {count('council')} councils · {loads[stack.id] ?? 0} loads in 24 h
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              to={`/stacks/${stack.id}`}
              className={glassButton}
              style={{
                backgroundColor: 'var(--st-lemon)',
                color: 'var(--st-tile-ink)',
              }}
            >
              What {stack.name} reads
            </Link>
            <button
              type="button"
              onClick={() => actions.showBoard(stack.id)}
              className={cn(glassButton, 'border border-[var(--st-line)]')}
            >
              Board column
            </button>
          </div>
        </>
      )
    }
  } else if (selected.startsWith('council|')) {
    const arc = layout.councils.find((item) => item.id === selected)
    const council = items
      .filter(isCouncil)
      .find((item) => item.id === arc?.name)
    if (arc && council) {
      const parts = councilParts(doc, council)
      const texts = Object.fromEntries(
        items.map((item) => [itemKey(item.kind, item.id), item.text]),
      )
      const placement = doc.placements[arc.key]
      const warnings = splitWarnings(council, placement, doc.stacks, texts)
      const checks = capabilityChecks(council, placement, doc.stacks, texts)
      body = (
        <>
          <p className="st-muted font-mono text-[10px] tracking-[0.12em]">
            SHARED COUNCIL
          </p>
          <p className="mt-1 text-lg font-semibold">{council.name}</p>
          <p className="st-muted text-xs">
            {council.members.length} members · {parts.by_stack.length} AIs ·{' '}
            {parts.handoffs.length}{' '}
            {parts.handoffs.length === 1 ? 'handoff' : 'handoffs'}
          </p>
          <MiniLanes doc={doc} council={council} />
          {(warnings.length > 0 || checks.length > 0) && (
            <ul className="mt-3 space-y-1 text-xs">
              {warnings.map((warning) => (
                <li key={warning.message} className="flex gap-1.5">
                  <span style={{ color: 'var(--st-warn)' }}>!</span>
                  {warning.message}
                </li>
              ))}
              {checks.map((check) => (
                <li key={check} className="flex gap-1.5">
                  <span style={{ color: 'var(--st-council)' }}>✓</span>
                  {check}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => actions.openSplit(council.id)}
              className={glassButton}
              style={{
                backgroundColor: 'var(--st-lemon)',
                color: 'var(--st-tile-ink)',
              }}
            >
              Edit split
            </button>
            <Link
              to={`/stacks/${arc.from}`}
              className={cn(glassButton, 'border border-[var(--st-line)]')}
            >
              AI briefs
            </Link>
          </div>
        </>
      )
    }
  } else {
    const node = [...layout.items, ...layout.unsorted].find(
      (item) => item.id === selected,
    )
    const item = node
      ? items.find((entry) => itemKey(entry.kind, entry.id) === node.key)
      : undefined
    if (node && item) {
      const on = doc.placements[node.key]?.stacks ?? []
      body = (
        <>
          <p className="st-muted font-mono text-[10px] tracking-[0.12em]">
            {KIND_LABEL[item.kind].toUpperCase()} · {item.version}
          </p>
          <p className="mt-1 text-lg font-semibold break-words">{item.name}</p>
          <p className="st-muted font-mono text-xs">{item.id}</p>
          <p className="mt-2 text-xs">
            {on.length
              ? `On ${on.map((id) => stackName(doc, id)).join(' and ')}`
              : 'On the bench: no AI covers it yet.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect()
                actions.openMove({
                  key: node.key,
                  from: node.stack,
                  name: item.id,
                  anchor: { x: rect.left, y: rect.bottom + 6 },
                })
              }}
              className={glassButton}
              style={{
                backgroundColor: 'var(--st-lemon)',
                color: 'var(--st-tile-ink)',
              }}
            >
              Move to…
            </button>
            {item.kind === 'council' && (
              <button
                type="button"
                onClick={() => actions.openSplit(item.id)}
                className={cn(glassButton, 'border border-[var(--st-line)]')}
              >
                Split
              </button>
            )}
          </div>
        </>
      )
    }
  }
  return (
    <section aria-label="Selected" className="st-glass shrink-0 p-4">
      {body ?? (
        <p className="st-muted text-xs">That node is no longer on the map.</p>
      )}
    </section>
  )
}

/* ---------- The map ---------- */

interface View {
  scale: number
  x: number
  y: number
}

interface Trail {
  id: number
  path: string
}

export function StackMap({
  doc,
  items,
  events,
  now,
  paused,
  live,
  lastMove,
  header,
  actions,
}: {
  doc: StacksDoc
  items: readonly LoadedItem[]
  events: readonly ActivityEvent[]
  now: number
  paused: boolean
  /** The Live chip's state, repeated on the activity feed. */
  live: LiveStatus
  lastMove: RecentMove | null
  /** The glass header panel (title, toggle, actions). */
  header: ReactNode
  actions: MapActions
}) {
  const layout = useMemo(() => computeLayout(doc, items), [doc, items])
  const container = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View>({ scale: 0.8, x: 0, y: 0 })
  const [selected, setSelected] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [hidden, setHidden] = useState<Set<Filter>>(new Set())
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all')
  const [dropHub, setDropHub] = useState<string | null>(null)
  const [trails, setTrails] = useState<Trail[]>([])
  const pan = useRef<{ x: number; y: number; vx: number; vy: number } | null>(
    null,
  )
  const layoutRef = useRef(layout)
  layoutRef.current = layout
  // The top overlays' height, so the lower layer's rows line up with them.
  const topGroup = useRef<HTMLDivElement>(null)
  const [topHeight, setTopHeight] = useState(160)
  useEffect(() => {
    const element = topGroup.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() =>
      setTopHeight(Math.round(element.getBoundingClientRect().height)),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const fit = useCallback(() => {
    const box = container.current?.getBoundingClientRect()
    const area = stage.current?.getBoundingClientRect()
    if (!box || !area || area.width < 10 || area.height < 10) return
    const bounds = layoutBounds(layoutRef.current)
    const scale = Math.max(
      0.3,
      Math.min(1.2, area.width / bounds.width, area.height / bounds.height),
    )
    const cx = area.left - box.left + area.width / 2
    const cy = area.top - box.top + area.height / 2
    setView({
      scale,
      x: cx - (bounds.left + bounds.width / 2) * scale,
      y: cy - (bounds.top + bounds.height / 2) * scale,
    })
  }, [])

  // Fit on load and whenever the map changes size.
  useEffect(() => {
    fit()
    const element = container.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => fit())
    observer.observe(element)
    return () => observer.disconnect()
  }, [fit])

  // The map area moves when the header grows or shrinks: fit again.
  useEffect(() => {
    fit()
  }, [topHeight, fit])

  // A move made on the map plays its particle trail once.
  const lastSeen = useRef<RecentMove | null>(lastMove)
  useEffect(() => {
    if (!lastMove || lastMove === lastSeen.current) return
    lastSeen.current = lastMove
    const from = lastMove.from
      ? layoutRef.current.hubs.find((hub) => hub.id === lastMove.from)
      : null
    const to = layoutRef.current.hubs.find((hub) => hub.id === lastMove.to)
    if (!to) return
    const path = from
      ? `${line(from, CORE)} L${to.x.toFixed(1)} ${to.y.toFixed(1)}`
      : line(CORE, to)
    const id = Date.now()
    setTrails((list) => [...list, { id, path }])
    const timer = window.setTimeout(
      () => setTrails((list) => list.filter((trail) => trail.id !== id)),
      2600,
    )
    return () => window.clearTimeout(timer)
  }, [lastMove])

  const zoom = (factor: number) => {
    const area = stage.current?.getBoundingClientRect()
    const box = container.current?.getBoundingClientRect()
    if (!area || !box) return
    const cx = area.left - box.left + area.width / 2
    const cy = area.top - box.top + area.height / 2
    setView((current) => {
      const scale = Math.max(0.3, Math.min(2.5, current.scale * factor))
      const ratio = scale / current.scale
      return {
        scale,
        x: cx - (cx - current.x) * ratio,
        y: cy - (cy - current.y) * ratio,
      }
    })
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    if (target.closest('[data-node], [data-overlay]')) return
    if (event.button !== 0) return
    pan.current = {
      x: event.clientX,
      y: event.clientY,
      vx: view.x,
      vy: view.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = pan.current
    if (!start) return
    setView((current) => ({
      ...current,
      x: start.vx + event.clientX - start.x,
      y: start.vy + event.clientY - start.y,
    }))
  }
  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pan.current) return
    pan.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
  }

  /** A council dropped between two hubs opens the split editor. */
  function onWorldDrop(event: DragEvent<HTMLDivElement>) {
    const payload = readDragPayload(event)
    if (!payload) return
    event.preventDefault()
    const parsed = parseItemKey(payload.key)
    if (parsed?.kind !== 'council') return
    const council = items
      .filter(isCouncil)
      .find((item) => item.id === parsed.id)
    const box = container.current?.getBoundingClientRect()
    if (!council || !box || layout.hubs.length < 2) return
    const wx = (event.clientX - box.left - view.x) / view.scale
    const wy = (event.clientY - box.top - view.y) / view.scale
    const [a, b] = [...layout.hubs].sort(
      (p, q) => Math.hypot(p.x - wx, p.y - wy) - Math.hypot(q.x - wx, q.y - wy),
    )
    const first = payload.from === b.id ? b : a
    const second = first === a ? b : a
    const lowest = Math.min(...council.members.map(({ order }) => order))
    const preset = Object.fromEntries(
      council.members.map((member) => [
        `${member.ref.kind}:${member.ref.id}`,
        member.order === lowest ? first.id : second.id,
      ]),
    )
    actions.openSplit(council.id, preset)
  }

  function hubDrop(hub: HubNode) {
    return {
      onDragOver(event: DragEvent) {
        if (!hasDragPayload(event)) return
        event.preventDefault()
        event.stopPropagation()
        event.dataTransfer.dropEffect = event.altKey ? 'copy' : 'move'
        setDropHub(hub.id)
      },
      onDragLeave() {
        setDropHub(null)
      },
      onDrop(event: DragEvent) {
        setDropHub(null)
        const payload = readDragPayload(event)
        if (!payload) return
        event.preventDefault()
        event.stopPropagation()
        if (payload.from === hub.id) return
        actions.move(payload.key, payload.from, hub.id, event.altKey)
      },
    }
  }

  // Hover: a node, its hub(s), its lines.
  const related = useMemo(() => {
    if (!hover || hover === 'core') return null
    const set = new Set<string>([hover])
    if (hover.startsWith('hub:')) {
      const id = hover.slice(4)
      set.add(id)
      for (const node of layout.items) if (node.stack === id) set.add(node.id)
      for (const arc of layout.councils)
        if (arc.from === id || arc.to === id) set.add(arc.id)
    } else if (hover.startsWith('council|')) {
      const arc = layout.councils.find((item) => item.id === hover)
      if (arc) {
        set.add(arc.from)
        set.add(arc.to)
        set.add(`hub:${arc.from}`)
        set.add(`hub:${arc.to}`)
      }
    } else {
      const node = layout.items.find((item) => item.id === hover)
      if (node?.stack) {
        set.add(node.stack)
        set.add(`hub:${node.stack}`)
      }
    }
    return set
  }, [hover, layout])
  const dim = (id: string) => !!related && !related.has(id)

  const metrics = activityMetrics(events, now)
  const loads = loadsByStack(events, now)
  const { covered, total } = coverage(doc, items)
  const rows = feedRows(events, doc, 60)
  const recent = events.filter((event) => age(event, now) < LIVE_WINDOW)
  const pinged = new Set(
    events
      .filter(
        (event) =>
          event.type === 'load' && event.item && age(event, now) < PING_WINDOW,
      )
      .map((event) => event.item!),
  )
  const animating = !hidden.has('live') && !paused

  const particles: {
    key: string
    path: string
    color: string
    delay: number
  }[] = []
  if (animating) {
    const seen = new Set<string>()
    for (const event of recent) {
      const hub = layout.hubs.find((item) => item.id === event.stack)
      if (event.type === 'load' && hub && !seen.has(`load:${hub.id}`)) {
        seen.add(`load:${hub.id}`)
        particles.push({
          key: `load:${hub.id}`,
          path: line(CORE, hub),
          color: 'var(--st-lemon)',
          delay: 0,
        })
      }
      if (event.type === 'save' && hub && !seen.has(`save:${hub.id}`)) {
        seen.add(`save:${hub.id}`)
        particles.push({
          key: `save:${hub.id}`,
          path: line(hub, CORE),
          color: 'var(--st-council)',
          delay: 0.6,
        })
      }
      const arc = layout.councils.find((item) => item.key === event.item)
      if (arc && !seen.has(arc.id)) {
        seen.add(arc.id)
        particles.push({
          key: arc.id,
          path: arc.path,
          color: 'var(--st-lemon)',
          delay: 0.3,
        })
      }
    }
  }

  function pickRow(row: FeedRow) {
    if (row.item) {
      const node =
        layout.items.find(
          (item) => item.key === row.item && item.stack === row.stack,
        ) ??
        layout.items.find((item) => item.key === row.item) ??
        layout.unsorted.find((item) => item.key === row.item)
      const arc = layout.councils.find((item) => item.key === row.item)
      if (arc) return setSelected(arc.id)
      if (node) return setSelected(node.id)
    }
    if (row.stack) setSelected(`hub:${row.stack}`)
  }

  function openMoveFor(
    node: ItemNode | CouncilArc,
    anchor: { x: number; y: number },
  ) {
    const isArc = 'path' in node
    actions.openMove({
      key: node.key,
      from: isArc ? node.from : node.stack,
      name: node.name,
      anchor,
    })
  }

  const mix = (stackId: string) => {
    const on = itemsOn(doc, stackId, items)
    return {
      skill: on.filter((item) => item.kind === 'skill').length,
      agent: on.filter((item) => item.kind === 'agent').length,
      council: on.filter((item) => item.kind === 'council').length,
    }
  }

  return (
    <div
      ref={container}
      className={cn(
        'st-map h-[calc(100dvh-4rem)] min-h-[44rem] w-full select-none',
        paused && 'st-paused',
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <Ground />

      {/* Overlays, in two layers on one grid. The top layer (header,
          tiles, filters) comes before the world in the page and the rest
          after it, so Tab goes header, filters, map, then the side panels. */}
      <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-1 content-start gap-3 p-4 md:grid-cols-[minmax(0,1fr)_16rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div
          ref={topGroup}
          className="flex min-w-0 flex-col gap-3 md:col-start-1"
        >
          <div
            data-overlay
            className="pointer-events-auto flex flex-wrap items-start gap-3"
          >
            {header}
            {/* Four even tiles in one row from 1280px; two by two below. */}
            <dl className="grid min-w-0 flex-[999_1_26rem] grid-cols-2 gap-3 xl:grid-cols-4">
              <MetricTile
                label="LOADS · 24 H"
                value={metrics.loads_24h}
                spark={metrics.loads_spark}
              />
              <MetricTile
                label="SAVES · 7 D"
                value={metrics.saves_7d}
                spark={metrics.saves_spark}
              />
              <MetricTile
                label="HANDOFFS · 7 D"
                value={
                  <span className="st-muted" aria-hidden="true">
                    —
                  </span>
                }
              >
                <p className="st-muted text-[11px] leading-4">
                  <span className="sr-only">Not counted yet. </span>
                  Needs handoff notes
                </p>
              </MetricTile>
              <MetricTile label="COVERAGE" value={`${covered}/${total}`}>
                <div
                  className="mt-1.5 h-1 overflow-hidden rounded-full"
                  style={{
                    backgroundColor:
                      'color-mix(in srgb, var(--st-text) 12%, transparent)',
                  }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${total ? (covered / total) * 100 : 0}%`,
                      backgroundColor: 'var(--st-lemon)',
                    }}
                  />
                </div>
                {total - covered > 0 && (
                  <button
                    type="button"
                    onClick={() => actions.showBoard('unsorted')}
                    className="mt-1 rounded text-[11px] leading-4 underline underline-offset-2 hover:text-[var(--st-lemon)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--st-lemon)]"
                  >
                    {total - covered} on the bench
                  </button>
                )}
              </MetricTile>
            </dl>
          </div>

          <div
            data-overlay
            className="pointer-events-auto flex flex-wrap items-center gap-2"
          >
            {LEGEND.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={!hidden.has(entry.id)}
                onClick={() =>
                  setHidden((current) => {
                    const next = new Set(current)
                    if (next.has(entry.id)) next.delete(entry.id)
                    else next.add(entry.id)
                    return next
                  })
                }
                className="st-chip"
                style={{ backgroundColor: 'var(--st-glass)' }}
              >
                {entry.mark}
                {entry.label}
              </button>
            ))}
            <span className="st-muted ml-auto hidden font-mono text-[10px] tracking-[0.12em] lg:inline">
              DRAG A NODE ONTO ANOTHER AI TO HAND IT OVER
            </span>
          </div>
        </div>
      </div>

      {/* The world: lines, nodes, particles. Panned and zoomed together. */}
      <div
        className="absolute top-0 left-0"
        style={{
          width: WORLD.width,
          height: WORLD.height,
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          transformOrigin: '0 0',
        }}
        onDragOver={(event) => {
          if (hasDragPayload(event)) event.preventDefault()
        }}
        onDrop={onWorldDrop}
      >
        <div
          aria-hidden="true"
          className="st-sweep"
          style={{ left: CORE.x, top: CORE.y }}
        />
        <Lines layout={layout} doc={doc} related={related} hidden={hidden} />

        {particles.map((particle) => (
          <Particle
            key={particle.key}
            path={particle.path}
            color={particle.color}
            delay={particle.delay}
          />
        ))}
        {trails.map((trail) => (
          <Particle
            key={trail.id}
            path={trail.path}
            color="var(--st-lemon)"
            once
          />
        ))}

        {/* Core: the nucleus, blending every stack's color. */}
        <div className="absolute" style={{ left: CORE.x, top: CORE.y }}>
          <Nucleus
            colors={doc.stacks.map((stack) => stack.color)}
            total={layout.total}
            selected={selected === 'core'}
            onOpen={() => actions.showBoard()}
            onFocus={() => setSelected('core')}
          />
        </div>
        <span
          className="st-chip absolute -translate-x-1/2 whitespace-nowrap"
          style={{
            left: CORE.x,
            top: CORE.y + NUCLEUS_CAPTION_TOP,
            backgroundColor: 'var(--st-glass)',
            fontSize: 10,
          }}
        >
          YOUR LIBRARY · AGENTLEMON
        </span>

        {!hidden.has('unsorted') && layout.unsorted.length > 0 && (
          <span
            className="st-label absolute -translate-x-1/2 text-[10px] tracking-[0.14em]"
            style={{
              left: CORE.x,
              top: CORE.y - UNSORTED_RADIUS - 34,
              color: 'var(--st-lemon)',
            }}
          >
            ON THE BENCH
          </span>
        )}

        {/* Each hub, then its items: Tab walks one stack at a time. */}
        {layout.hubs.map((hub) => (
          <Fragment key={hub.id}>
            <Hub
              hub={hub}
              mix={mix(hub.id)}
              loads={loads[hub.id] ?? 0}
              now={now}
              dim={dim(`hub:${hub.id}`)}
              selected={selected === `hub:${hub.id}`}
              over={dropHub === hub.id}
              onSelect={() => setSelected(`hub:${hub.id}`)}
              onHover={(on) => setHover(on ? `hub:${hub.id}` : null)}
              {...hubDrop(hub)}
            />
            {layout.items.map((node) =>
              node.stack !== hub.id || hidden.has(node.kind) ? null : (
                <ItemDot
                  key={node.id}
                  node={node}
                  color={stackColor(hub.stack.color)}
                  dim={dim(node.id)}
                  selected={selected === node.id}
                  ping={animating && pinged.has(node.key)}
                  onSelect={() => setSelected(node.id)}
                  onOpen={(anchor) => openMoveFor(node, anchor)}
                  onHover={(on) => setHover(on ? node.id : null)}
                />
              ),
            )}
            {layout.more
              .filter((node) => node.stack === hub.id)
              .map((node) => (
                <MoreDot
                  key={node.id}
                  node={node}
                  color={stackColor(hub.stack.color)}
                  onOpen={() => actions.showBoard(node.stack)}
                />
              ))}
          </Fragment>
        ))}

        {!hidden.has('unsorted') &&
          layout.unsorted.map((node) =>
            hidden.has(node.kind) ? null : (
              <ItemDot
                key={node.id}
                node={node}
                color={null}
                dim={dim(node.id)}
                selected={selected === node.id}
                ping={animating && pinged.has(node.key)}
                onSelect={() => setSelected(node.id)}
                onOpen={(anchor) => openMoveFor(node, anchor)}
                onHover={(on) => setHover(on ? node.id : null)}
              />
            ),
          )}
        {!hidden.has('unsorted') &&
          layout.more
            .filter((node) => node.stack === null)
            .map((node) => (
              <MoreDot
                key={node.id}
                node={node}
                color="var(--st-lemon)"
                onOpen={() => actions.showBoard('unsorted')}
              />
            ))}

        {!hidden.has('shared') &&
          !hidden.has('council') &&
          layout.councils.map((arc) => (
            <CouncilNode
              key={arc.id}
              arc={arc}
              doc={doc}
              dim={dim(arc.id)}
              selected={selected === arc.id}
              ping={animating && pinged.has(arc.key)}
              onSelect={() => setSelected(arc.id)}
              onOpen={(anchor) => openMoveFor(arc, anchor)}
              onHover={(on) => setHover(on ? arc.id : null)}
            />
          ))}
      </div>

      <div
        className="pointer-events-none absolute inset-0 z-10 grid grid-cols-1 gap-3 p-4 md:grid-cols-[minmax(0,1fr)_16rem] xl:grid-cols-[minmax(0,1fr)_20rem]"
        style={{ gridTemplateRows: `${topHeight}px minmax(0,1fr) auto` }}
      >
        <div ref={stage} className="relative md:col-start-1 md:row-start-2">
          <div
            data-overlay
            className="pointer-events-auto absolute right-0 bottom-0 flex flex-col gap-1.5"
          >
            {[
              { label: 'Zoom in', icon: Plus, run: () => zoom(1.2) },
              { label: 'Zoom out', icon: Minus, run: () => zoom(1 / 1.2) },
              { label: 'Fit the map', icon: Maximize2, run: fit },
            ].map(({ label, icon: Icon, run }) => (
              <button
                key={label}
                type="button"
                onClick={run}
                aria-label={label}
                className="st-glass grid size-9 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-[var(--st-lemon)]"
              >
                <Icon className="size-4" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        <div
          data-overlay
          className="pointer-events-auto md:col-start-1 md:row-start-3"
        >
          <Timeline doc={doc} events={events} now={now} />
        </div>

        <aside
          data-overlay
          aria-label="Inspector and activity"
          className="pointer-events-auto hidden min-h-0 flex-col gap-3 md:col-start-2 md:row-span-3 md:row-start-1 md:flex"
        >
          <Inspector
            selected={selected}
            doc={doc}
            items={items}
            layout={layout}
            now={now}
            loads={loads}
            actions={actions}
          />
          <Feed
            rows={rows}
            filter={feedFilter}
            setFilter={setFeedFilter}
            onPick={pickRow}
            live={live}
          />
        </aside>
      </div>
    </div>
  )
}

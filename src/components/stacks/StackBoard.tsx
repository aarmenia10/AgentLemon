/**
 * The board: one column per stack, the bench tray, split councils and
 * recent moves. Drag an item onto a column to move it (Alt or Option
 * copies), or select it for the "Move to" menu.
 */
import { ArrowRight, GripVertical, Plus, Settings2 } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { cn } from '@/components/ui'
import {
  APP_LABELS,
  councilParts,
  coverage,
  itemKey,
  itemsOn,
  MAX_STACKS,
  parseItemKey,
  stackName,
} from '@/lib/stacks'
import { Link } from '@/router/Router'
import type { ItemKey, Stack, StacksDoc } from '@/types/stack'
import { StackShareSwitch } from './StackShareSwitch'
import type { usePublicStacks } from './usePublicStacks'
import {
  autoFillText,
  chipClass,
  KIND_LABEL,
  KindMark,
  readStatus,
  relativeTime,
  SplitBar,
  splitLine,
  StackTile,
  undetectableNote,
  type MoveTarget,
} from './parts'
import {
  isCouncil,
  type CouncilItem,
  type LoadedItem,
  type RecentMove,
} from './useStacks'

const DRAG_TYPE = 'application/x-agentlemon-stack-item'

export interface DragPayload {
  key: ItemKey
  from: string | null
}

export function setDragPayload(event: DragEvent, payload: DragPayload) {
  event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(payload))
  event.dataTransfer.setData('text/plain', payload.key)
  event.dataTransfer.effectAllowed = 'copyMove'
}

export function hasDragPayload(event: DragEvent) {
  return event.dataTransfer.types.includes(DRAG_TYPE)
}

export function readDragPayload(event: DragEvent): DragPayload | null {
  try {
    const value = JSON.parse(event.dataTransfer.getData(DRAG_TYPE)) as unknown
    if (!value || typeof value !== 'object') return null
    const { key, from } = value as Record<string, unknown>
    if (typeof key !== 'string' || !parseItemKey(key)) return null
    if (from !== null && typeof from !== 'string') return null
    return { key: key as ItemKey, from }
  } catch {
    return null
  }
}

export interface BoardActions {
  openMove: (target: MoveTarget) => void
  move: (key: ItemKey, from: string | null, to: string, copy: boolean) => void
  remove: (key: ItemKey, from: string) => void
  openSplit: (councilId: string) => void
  newStack: () => void
  rules: () => void
}

function anchorOf(element: HTMLElement) {
  const rect = element.getBoundingClientRect()
  return { x: rect.left, y: rect.bottom + 6 }
}

function SummaryCards({
  doc,
  items,
}: {
  doc: StacksDoc
  items: readonly LoadedItem[]
}) {
  const { covered, total } = coverage(doc, items)
  const split = items
    .filter(isCouncil)
    .filter((council) => councilParts(doc, council).split).length
  const cards = [
    { label: 'Stacks', value: doc.stacks.length },
    { label: 'Items covered', value: `${covered} of ${total}` },
    { label: 'Councils split across AIs', value: split },
    { label: 'On the bench', value: total - covered },
  ]
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-2xl bg-surface px-4 py-3">
          <dt className="text-xs font-medium text-fg-muted">{card.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums text-fg">
            {card.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function ItemRow({
  doc,
  item,
  stack,
  actions,
}: {
  doc: StacksDoc
  item: LoadedItem
  stack: Stack | null
  actions: BoardActions
}) {
  const key = itemKey(item.kind, item.id)
  const placement = doc.placements[key]
  const parts = isCouncil(item) ? councilParts(doc, item) : null
  const origin = item.origin_app as keyof typeof APP_LABELS | null | undefined
  const fromBadge =
    stack &&
    placement?.placed_by === 'user' &&
    origin &&
    origin !== 'other' &&
    origin in APP_LABELS &&
    origin !== stack.app
      ? `From ${APP_LABELS[origin]}`
      : null
  return (
    <li>
      <button
        type="button"
        draggable
        onDragStart={(event) =>
          setDragPayload(event, { key, from: stack?.id ?? null })
        }
        onClick={(event) =>
          actions.openMove({
            key,
            from: stack?.id ?? null,
            name: item.id,
            anchor: anchorOf(event.currentTarget),
          })
        }
        aria-haspopup="menu"
        aria-label={`${item.name}, ${KIND_LABEL[item.kind]} ${item.version}${fromBadge ? `, ${fromBadge}` : ''}${parts?.split ? ', split' : ''}. Move to another stack`}
        className="group flex w-full cursor-grab items-start gap-2 rounded-xl px-2 py-2 text-left transition hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-accent-fg active:cursor-grabbing"
      >
        <GripVertical
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-fg-muted opacity-60 group-hover:opacity-100"
        />
        <KindMark kind={item.kind} className="mt-1" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-mono text-sm text-fg">
              {item.id}
            </span>
            {fromBadge && <span className={chipClass}>{fromBadge}</span>}
            {parts?.split && <span className={chipClass}>Split</span>}
          </span>
          <span className="block text-xs text-fg-muted">
            {KIND_LABEL[item.kind]} · {item.version}
          </span>
          {parts?.split && stack && isCouncil(item) && (
            <>
              <SplitBar
                doc={doc}
                council={item}
                current={stack.id}
                className="mt-2 max-w-48"
              />
              <span className="mt-1 block text-xs text-fg-muted">
                {splitLine(doc, item, stack.id)}
              </span>
            </>
          )}
        </span>
      </button>
    </li>
  )
}

function KindSections({
  doc,
  items,
  stack,
  actions,
}: {
  doc: StacksDoc
  items: readonly LoadedItem[]
  stack: Stack | null
  actions: BoardActions
}) {
  const groups = (['skill', 'agent', 'council'] as const).map((kind) => ({
    kind,
    list: items.filter((item) => item.kind === kind),
  }))
  return (
    <div className="space-y-3">
      {groups.map(({ kind, list }) => (
        <section key={kind} aria-label={`${KIND_LABEL[kind]}s`}>
          <h4 className="flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wider text-fg-muted">
            {KIND_LABEL[kind]}s
            <span className="tabular-nums">{list.length}</span>
          </h4>
          {list.length > 0 ? (
            <ul className="mt-1">
              {list.map((item) => (
                <ItemRow
                  key={item.id}
                  doc={doc}
                  item={item}
                  stack={stack}
                  actions={actions}
                />
              ))}
            </ul>
          ) : (
            <p className="px-2 py-1 text-xs text-fg-muted">None yet.</p>
          )}
        </section>
      ))}
    </div>
  )
}

function useDropZone(onDrop: (payload: DragPayload, copy: boolean) => void) {
  const [over, setOver] = useState(false)
  return {
    over,
    props: {
      onDragOver(event: DragEvent) {
        if (!hasDragPayload(event)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = event.altKey ? 'copy' : 'move'
        setOver(true)
      },
      onDragLeave(event: DragEvent) {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setOver(false)
      },
      onDrop(event: DragEvent) {
        setOver(false)
        const payload = readDragPayload(event)
        if (!payload) return
        event.preventDefault()
        onDrop(payload, event.altKey)
      },
    },
  }
}

function StackColumn({
  doc,
  stack,
  items,
  now,
  actions,
  highlighted,
  sharing,
}: {
  doc: StacksDoc
  stack: Stack
  items: readonly LoadedItem[]
  now: number
  actions: BoardActions
  highlighted: boolean
  sharing?: ReturnType<typeof usePublicStacks>
}) {
  const on = itemsOn(doc, stack.id, items)
  const drop = useDropZone((payload, copy) => {
    if (payload.from === stack.id) return
    actions.move(payload.key, payload.from, stack.id, copy)
  })
  const note = undetectableNote(stack)
  return (
    <section
      id={`stack-column-${stack.id}`}
      aria-labelledby={`stack-heading-${stack.id}`}
      {...drop.props}
      className={cn(
        'flex flex-col rounded-3xl bg-surface p-4 transition',
        drop.over && 'outline-2 outline-dashed outline-offset-2 outline-fg',
        highlighted && 'outline-2 outline-offset-2 outline-accent',
      )}
    >
      <header className="flex items-start gap-3">
        <StackTile stack={stack} />
        <div className="min-w-0 flex-1">
          <h3
            id={`stack-heading-${stack.id}`}
            className="truncate text-base font-semibold text-fg"
          >
            {stack.name} stack
          </h3>
          <p className="text-xs text-fg-muted">{readStatus(stack, now)}</p>
        </div>
        <Link
          to={`/stacks/${stack.id}`}
          aria-label={`${stack.name} stack settings`}
          className="grid size-9 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg"
        >
          <Settings2 className="size-4" aria-hidden="true" />
        </Link>
      </header>
      <p className={cn(chipClass, 'mt-3 self-start')}>
        {autoFillText(doc, stack)}
      </p>
      {note && <p className="mt-2 text-xs text-fg-muted">{note}</p>}
      <div className="mt-3 flex-1">
        <KindSections doc={doc} items={on} stack={stack} actions={actions} />
      </div>
      <Link
        to={`/stacks/${stack.id}`}
        className="group/link mt-3 inline-flex items-center gap-1 self-start rounded-full px-2 py-1 text-sm font-medium text-fg underline-offset-4 hover:underline"
      >
        What {stack.name} reads
        <ArrowRight
          className="size-3.5 transition group-hover/link:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
      {sharing && (
        <StackShareSwitch
          stack={stack}
          items={items}
          sharing={sharing}
          compact
        />
      )}
    </section>
  )
}

function BenchTray({
  doc,
  items,
  actions,
}: {
  doc: StacksDoc
  items: readonly LoadedItem[]
  actions: BoardActions
}) {
  const unsorted = itemsOn(doc, null, items)
  const drop = useDropZone((payload) => {
    if (payload.from) actions.remove(payload.key, payload.from)
  })
  return (
    <section
      id="stacks-unsorted"
      aria-labelledby="stacks-unsorted-heading"
      {...drop.props}
      className={cn(
        'rounded-3xl border-2 border-dashed border-line p-4',
        drop.over && 'border-fg',
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3
          id="stacks-unsorted-heading"
          className="text-base font-semibold text-fg"
        >
          On the bench{' '}
          <span className="text-fg-muted tabular-nums">{unsorted.length}</span>
        </h3>
        {unsorted.length > 0 && (
          <button
            type="button"
            onClick={actions.rules}
            className="text-sm font-medium text-fg underline underline-offset-4"
          >
            Add a rule for these
          </button>
        )}
      </div>
      {unsorted.length === 0 ? (
        <p className="mt-1 text-sm text-fg-muted">
          {items.length === 0
            ? 'Empty for now. Anything you save that no stack picks up waits here.'
            : 'Every item is on a stack. Drop one here to take it off its stack.'}
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm text-fg-muted">No AI covers these yet.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {unsorted.map((item) => {
              const key = itemKey(item.kind, item.id)
              return (
                <li
                  key={key}
                  draggable
                  onDragStart={(event) =>
                    setDragPayload(event, { key, from: null })
                  }
                  className="flex cursor-grab items-center gap-2 rounded-full bg-surface py-1 pr-1 pl-3"
                >
                  <KindMark kind={item.kind} />
                  <span className="font-mono text-sm text-fg">{item.id}</span>
                  <span className="text-xs text-fg-muted">
                    {KIND_LABEL[item.kind]}
                  </span>
                  <button
                    type="button"
                    aria-haspopup="menu"
                    onClick={(event) =>
                      actions.openMove({
                        key,
                        from: null,
                        name: item.id,
                        anchor: anchorOf(event.currentTarget),
                      })
                    }
                    className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-fg hover:bg-page focus-visible:outline-2 focus-visible:outline-accent-fg"
                  >
                    Send to…
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

function SplitCouncils({
  doc,
  items,
  actions,
}: {
  doc: StacksDoc
  items: readonly LoadedItem[]
  actions: BoardActions
}) {
  const councils = items.filter(isCouncil)
  const split = councils.filter((council) => councilParts(doc, council).split)
  const whole = councils.filter((council) => !councilParts(doc, council).split)
  return (
    <section
      aria-labelledby="split-councils-heading"
      className="rounded-3xl bg-surface p-5"
    >
      <h3
        id="split-councils-heading"
        className="text-base font-semibold text-fg"
      >
        Split councils
      </h3>
      {split.length === 0 && (
        <p className="mt-1 text-sm text-fg-muted">
          No council is split yet. Split one to run its stages on different AIs.
        </p>
      )}
      <ul className="mt-3 space-y-4">
        {split.map((council) => (
          <SplitCouncilRow
            key={council.id}
            doc={doc}
            council={council}
            onEdit={() => actions.openSplit(council.id)}
          />
        ))}
      </ul>
      {whole.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Not split
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {whole.slice(0, 8).map((council) => (
              <li key={council.id}>
                <button
                  type="button"
                  onClick={() => actions.openSplit(council.id)}
                  className={cn(chipClass, 'hover:bg-page')}
                >
                  <KindMark kind="council" />
                  Split {council.id}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function handoffSentence(doc: StacksDoc, council: CouncilItem) {
  const { handoffs } = councilParts(doc, council)
  if (!handoffs.length) return 'No handoffs: each stage stays on one AI.'
  return handoffs
    .map(
      (handoff) =>
        `After stage ${handoff.from_stage}, the user carries the output from ${stackName(doc, handoff.from_stack)} to ${stackName(doc, handoff.to_stack)}.`,
    )
    .join(' ')
}

function SplitCouncilRow({
  doc,
  council,
  onEdit,
}: {
  doc: StacksDoc
  council: CouncilItem
  onEdit: () => void
}) {
  const parts = councilParts(doc, council)
  return (
    <li>
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <KindMark kind="council" />
          <span className="truncate font-mono text-sm text-fg">
            {council.id}
          </span>
        </span>
        <button
          type="button"
          onClick={onEdit}
          className="shrink-0 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold text-fg hover:bg-page"
        >
          Edit split
        </button>
      </div>
      <SplitBar doc={doc} council={council} className="mt-2" />
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
        {parts.stages.map((stage) => (
          <li key={stage.order}>
            {stage.order} ·{' '}
            {stage.stacks.map((id) => stackName(doc, id)).join(' + ') ||
              'No stack'}{' '}
            · {stage.members.map(({ role }) => role).join(', ')}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs text-fg">{handoffSentence(doc, council)}</p>
    </li>
  )
}

function RecentMoves({
  doc,
  moves,
  now,
}: {
  doc: StacksDoc
  moves: readonly RecentMove[]
  now: number
}) {
  const name = (key: ItemKey) => parseItemKey(key)?.id ?? key
  const seen = new Set(moves.map(({ key }) => key))
  const rows = [
    ...moves.map((move) => ({
      key: `${move.key}-${move.at}`,
      at: move.at,
      text: move.to
        ? move.copy
          ? `Also kept ${name(move.key)} on ${stackName(doc, move.to)}`
          : `Moved ${name(move.key)} to ${stackName(doc, move.to)}`
        : `Took ${name(move.key)} off ${stackName(doc, move.from)}`,
    })),
    ...Object.entries(doc.placements)
      .filter(
        ([key, placement]) =>
          placement.placed_by === 'user' && !seen.has(key as ItemKey),
      )
      .sort(([, a], [, b]) => b.updated_at.localeCompare(a.updated_at))
      .map(([key, placement]) => ({
        key,
        at: placement.updated_at,
        text: placement.stacks.length
          ? `${name(key as ItemKey)} placed on ${placement.stacks.map((id) => stackName(doc, id)).join(' and ')}`
          : `${name(key as ItemKey)} taken off every stack`,
      })),
  ].slice(0, 10)
  return (
    <section
      aria-labelledby="recent-moves-heading"
      className="rounded-3xl bg-surface p-5"
    >
      <h3 id="recent-moves-heading" className="text-base font-semibold text-fg">
        Recent moves
      </h3>
      {rows.length === 0 ? (
        <p className="mt-1 text-sm text-fg-muted">Nothing moved by hand yet.</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex items-baseline justify-between gap-3 text-sm"
            >
              <span className="min-w-0 text-fg">{row.text}</span>
              <span className="shrink-0 text-xs text-fg-muted">
                {relativeTime(row.at, now)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export function StackBoard({
  doc,
  items,
  now,
  moves,
  actions,
  highlight,
  sharing,
}: {
  doc: StacksDoc
  items: readonly LoadedItem[]
  now: number
  moves: readonly RecentMove[]
  actions: BoardActions
  /** A stack column to ring, e.g. after "+N more" on the map. */
  highlight?: string | null
  /** The public or private switch on each stack's card. */
  sharing?: ReturnType<typeof usePublicStacks>
}) {
  return (
    <div className="space-y-6">
      <SummaryCards doc={doc} items={items} />
      <BenchTray doc={doc} items={items} actions={actions} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {doc.stacks.map((stack) => (
          <StackColumn
            key={stack.id}
            doc={doc}
            stack={stack}
            items={items}
            now={now}
            actions={actions}
            highlighted={highlight === stack.id}
            sharing={sharing}
          />
        ))}
        {doc.stacks.length < MAX_STACKS && (
          <button
            type="button"
            onClick={actions.newStack}
            className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line text-fg-muted transition hover:border-fg hover:text-fg focus-visible:outline-2 focus-visible:outline-accent-fg"
          >
            <Plus className="size-6" aria-hidden="true" />
            <span className="text-sm font-semibold">Add a stack</span>
          </button>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <SplitCouncils doc={doc} items={items} actions={actions} />
        <RecentMoves doc={doc} moves={moves} now={now} />
      </div>
    </div>
  )
}

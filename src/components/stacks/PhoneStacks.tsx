/**
 * Phones get the list: a stack switcher of scrolling pills, one stack at a
 * time, and a move button on each row that opens a bottom sheet.
 */
import { StackShareSwitch } from './StackShareSwitch'
import type { usePublicStacks } from './usePublicStacks'
import { ArrowRightLeft } from 'lucide-react'
import { useState } from 'react'
import { cn, primaryButtonClass, secondaryButtonClass } from '@/components/ui'
import { councilParts, itemKey, itemsOn, stackById } from '@/lib/stacks'
import type { ItemKey, StacksDoc } from '@/types/stack'
import {
  autoFillText,
  chipClass,
  Dialog,
  KIND_LABEL,
  KindMark,
  readStatus,
  SplitBar,
  splitLine,
  StackTile,
  undetectableNote,
} from './parts'
import { isCouncil, type LoadedItem } from './useStacks'
import { Link } from '@/router/Router'

function MoveSheet({
  doc,
  item,
  from,
  onMove,
  onRemove,
  onClose,
}: {
  doc: StacksDoc
  item: LoadedItem
  from: string | null
  onMove: (to: string, copy: boolean) => Promise<boolean>
  onRemove: () => Promise<boolean>
  onClose: () => void
}) {
  const key = itemKey(item.kind, item.id)
  const placed = doc.placements[key]?.stacks ?? []
  const targets = doc.stacks.filter(
    (stack) => stack.id !== from && !placed.includes(stack.id),
  )
  const [to, setTo] = useState(targets[0]?.id ?? '')
  const [keep, setKeep] = useState(false)
  const current = from ? stackById(doc, from) : undefined
  const target = stackById(doc, to)
  return (
    <Dialog
      title={`Move ${item.id}`}
      caption={current ? `Now on ${current.name}` : 'Now on the bench'}
      onClose={onClose}
      placement="sheet"
      footer={
        <>
          {current && (
            <button
              type="button"
              onClick={async () => (await onRemove()) && onClose()}
              className={cn(secondaryButtonClass, 'mr-auto')}
            >
              Take it off {current.name}
            </button>
          )}
          <button
            type="button"
            disabled={!target}
            onClick={async () => (await onMove(to, keep)) && onClose()}
            className={cn(primaryButtonClass, 'w-full sm:w-auto')}
          >
            {target
              ? `${keep ? 'Also keep on' : 'Move to'} ${target.name}`
              : 'Move'}
          </button>
        </>
      }
    >
      {targets.length === 0 ? (
        <p className="text-sm text-fg-muted">It is on every stack already.</p>
      ) : (
        <fieldset>
          <legend className="sr-only">Target stack</legend>
          <div className="space-y-2">
            {targets.map((stack) => (
              <label
                key={stack.id}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 px-3 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-fg',
                  to === stack.id ? 'border-fg bg-page' : 'border-line',
                )}
              >
                <input
                  type="radio"
                  name="move-target"
                  checked={to === stack.id}
                  onChange={() => setTo(stack.id)}
                  className="sr-only"
                />
                <StackTile stack={stack} size="sm" />
                <span className="text-sm font-medium text-fg">
                  {stack.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {current && targets.length > 0 && (
        <label className="mt-4 flex items-center gap-2.5 text-sm text-fg">
          <input
            type="checkbox"
            checked={keep}
            onChange={(event) => setKeep(event.target.checked)}
            className="size-4 accent-[var(--lm-accent)]"
          />
          Also keep in {current.name}
        </label>
      )}
    </Dialog>
  )
}

export function PhoneStacks({
  doc,
  items,
  now,
  move,
  remove,
  openSplit,
  sharing,
}: {
  doc: StacksDoc
  items: readonly LoadedItem[]
  now: number
  move: (
    key: ItemKey,
    from: string | null,
    to: string,
    copy: boolean,
  ) => Promise<boolean>
  remove: (key: ItemKey, from: string) => Promise<boolean>
  openSplit: (councilId: string) => void
  sharing?: ReturnType<typeof usePublicStacks>
}) {
  const [chosen, setActive] = useState<string>(doc.stacks[0]?.id ?? 'unsorted')
  // A stack deleted meanwhile (another tab, or an AI) falls back to the bench.
  const active =
    chosen === 'unsorted' || stackById(doc, chosen) ? chosen : 'unsorted'
  const [moving, setMoving] = useState<LoadedItem | null>(null)
  const stack = active === 'unsorted' ? null : (stackById(doc, active) ?? null)
  const list = itemsOn(doc, stack?.id ?? null, items)
  const note = stack ? undetectableNote(stack) : null
  const pills = [
    ...doc.stacks.map((entry) => ({
      id: entry.id,
      label: entry.name,
      count: itemsOn(doc, entry.id, items).length,
      stack: entry,
    })),
    {
      id: 'unsorted',
      label: 'On the bench',
      count: itemsOn(doc, null, items).length,
      stack: null,
    },
  ]

  const bench = pills[pills.length - 1]
  const covered = items.length - bench.count

  return (
    <div>
      {bench.count > 0 && (
        <p className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted">
          <span>
            {covered} of {items.length} covered.
          </span>
          {active !== 'unsorted' && (
            <button
              type="button"
              onClick={() => setActive('unsorted')}
              className="inline-flex min-h-8 items-center font-semibold text-fg underline underline-offset-4"
            >
              {bench.count} on the bench
            </button>
          )}
        </p>
      )}
      <div
        role="tablist"
        aria-label="Stacks"
        className="-mx-4 flex flex-wrap gap-2 px-4 pb-2"
      >
        {pills.map((pill) => (
          <button
            key={pill.id}
            type="button"
            role="tab"
            id={`phone-tab-${pill.id}`}
            aria-selected={active === pill.id}
            aria-controls="phone-stack-panel"
            // One tab stop for the row; arrow keys move between tabs.
            tabIndex={active === pill.id ? 0 : -1}
            onClick={() => setActive(pill.id)}
            onKeyDown={(event) => {
              const index = pills.findIndex(({ id }) => id === pill.id)
              const next =
                event.key === 'ArrowRight'
                  ? (index + 1) % pills.length
                  : event.key === 'ArrowLeft'
                    ? (index - 1 + pills.length) % pills.length
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? pills.length - 1
                        : -1
              if (next < 0) return
              event.preventDefault()
              setActive(pills[next].id)
              document.getElementById(`phone-tab-${pills[next].id}`)?.focus()
            }}
            className={cn(
              'inline-flex h-auto min-h-11 max-w-full min-w-0 items-center gap-2 rounded-full px-4 py-2 text-left text-sm font-semibold',
              active === pill.id ? 'bg-fg text-page' : 'bg-surface text-fg',
              !pill.stack && 'border-2 border-dashed border-line',
            )}
          >
            {pill.stack && (
              <StackTile
                stack={pill.stack}
                size="sm"
                className="size-5 text-[9px]"
              />
            )}
            <span className="min-w-0 break-words">{pill.label}</span>
            <span className="shrink-0 tabular-nums opacity-70">
              {pill.count}
            </span>
          </button>
        ))}
      </div>

      <section
        id="phone-stack-panel"
        role="tabpanel"
        aria-labelledby={`phone-tab-${active}`}
        className="mt-3 rounded-3xl bg-surface p-4"
      >
        {stack ? (
          <>
            <div className="flex items-start gap-3">
              <StackTile stack={stack} />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-semibold text-fg">
                  {stack.name} stack
                </h2>
                <p className="text-xs text-fg-muted">
                  {readStatus(stack, now)}
                </p>
              </div>
            </div>
            <p className={cn(chipClass, 'mt-3')}>{autoFillText(doc, stack)}</p>
            {note && <p className="mt-2 text-xs text-fg-muted">{note}</p>}
            {sharing && (
              <div className="mt-3">
                <StackShareSwitch
                  stack={stack}
                  items={items}
                  sharing={sharing}
                  compact
                />
              </div>
            )}
          </>
        ) : (
          <>
            <h2 className="text-base font-semibold text-fg">On the bench</h2>
            <p className="text-xs text-fg-muted">No AI covers these yet.</p>
          </>
        )}
        {list.length === 0 ? (
          <p className="mt-4 text-sm text-fg-muted">
            {stack
              ? `Nothing on ${stack.name} yet. Open another stack or the bench and move items here.`
              : 'Nothing on the bench. Every item has an AI.'}
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {list.map((item) => {
              const split =
                isCouncil(item) && stack && councilParts(doc, item).split
              return (
                <li
                  key={`${item.kind}:${item.id}`}
                  className="flex items-center gap-3 py-3"
                >
                  {/* On the first line's center, however tall the row. */}
                  <KindMark kind={item.kind} className="mt-1.5 self-start" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-sm text-fg">
                      {item.id}
                    </p>
                    <p className="text-xs text-fg-muted">
                      {KIND_LABEL[item.kind]} · {item.version}
                    </p>
                    {split && stack && isCouncil(item) && (
                      <>
                        <SplitBar
                          doc={doc}
                          council={item}
                          current={stack.id}
                          className="mt-1.5 max-w-40"
                        />
                        <p className="mt-1 text-xs text-fg-muted">
                          {splitLine(doc, item, stack.id)}
                        </p>
                      </>
                    )}
                    {isCouncil(item) && (
                      <button
                        type="button"
                        onClick={() => openSplit(item.id)}
                        className="-my-1 inline-flex min-h-8 items-center text-xs font-semibold text-fg underline underline-offset-4"
                      >
                        {split ? 'Edit split' : 'Split'}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setMoving(item)}
                    aria-label={`Move ${item.id}`}
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-fg"
                  >
                    <ArrowRightLeft className="size-4" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        {stack && (
          <Link
            to={`/stacks/${stack.id}`}
            className="mt-3 inline-block text-sm font-medium text-fg underline underline-offset-4"
          >
            What {stack.name} reads
          </Link>
        )}
      </section>

      {moving && (
        <MoveSheet
          doc={doc}
          item={moving}
          from={stack?.id ?? null}
          onMove={(to, copy) =>
            move(itemKey(moving.kind, moving.id), stack?.id ?? null, to, copy)
          }
          onRemove={() =>
            stack
              ? remove(itemKey(moving.kind, moving.id), stack.id)
              : Promise.resolve(false)
          }
          onClose={() => setMoving(null)}
        />
      )}
    </div>
  )
}

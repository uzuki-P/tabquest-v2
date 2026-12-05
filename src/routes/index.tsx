import {
  ArrowCounterClockwise,
  ArrowRight,
  CaretRight,
  Check,
  Receipt,
  Trophy,
  UsersThree,
} from "@phosphor-icons/react"
import { Link, createFileRoute } from "@tanstack/react-router"
import { useState } from "react"

import {
  CurrentMonthBadgeCue,
  PlayerHoverCard,
} from "@/components/telemetry/PlayerHoverCard"
import { StandingShiftButton } from "@/components/telemetry/StandingCelebration"
import {
  BillBossAvatar,
  HpBar,
  PageLoading,
  PayAllCard,
  PlayerAvatar,
  fmtDate,
} from "@/components/telemetry/components"
import { formatRupiah } from "@/domain/money"
import { getBillRemainingAmount, getPlayerUnpaidTotal } from "@/domain/types"
import { useAppStore } from "@/lib/app-store"

export const Route = createFileRoute("/")({
  component: HomePage,
})

function HomePage() {
  const [expandedRoster, setExpandedRoster] = useState(false)
  const {
    loading,
    players,
    unpaidBills: allUnpaidBills,
    me,
    role,
    you,
    setActivePlayerId,
    preview,
    setPreview,
    hit,
    handleNotify,
    handleSignIn,
  } = useAppStore()

  const unpaidBills = [...allUnpaidBills].sort((a, b) => {
    const aMine =
      you && a.splits.some((s) => s.playerId === you.id && s.status === "unpaid")
        ? 0
        : 1
    const bMine =
      you && b.splits.some((s) => s.playerId === you.id && s.status === "unpaid")
        ? 0
        : 1
    if (aMine !== bMine) return aMine - bMine
    return a.merchant.localeCompare(b.merchant)
  })

  const sortedPlayers = [...players].sort((a, b) => {
    const aHasOpen = a.unpaidBills.length > 0 ? 0 : 1
    const bHasOpen = b.unpaidBills.length > 0 ? 0 : 1
    if (aHasOpen !== bHasOpen) return aHasOpen - bHasOpen
    return a.name.localeCompare(b.name)
  })
  const openDebtors = sortedPlayers.filter((p) => p.unpaidBills.length > 0)
  const clearPlayers = sortedPlayers.filter((p) => p.unpaidBills.length === 0)
  const isPeeking = Boolean(
    me.linkedPlayerId && you && you.id !== me.linkedPlayerId
  )
  const totalOutstanding = openDebtors.reduce(
    (s, p) => s + getPlayerUnpaidTotal(p),
    0
  )

  if (loading && players.length === 0) {
    return <PageLoading label="Loading board..." />
  }

  return (
    <>
      {/* Unified Telemetry Deck: Open total + controls + animated Avatar Rail */}
      <section
        aria-label="Who are you?"
        className="rounded border-2 border-[var(--rt-ui-border)] bg-[var(--rt-surface)]"
      >
        {/* Integrated card header */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-t-[2px] border-b border-[var(--rt-border-soft)] bg-[var(--rt-surface-alt)]/55 px-3.5 py-2.5 sm:grid-cols-[minmax(max-content,1fr)_auto_minmax(0,max-content)] sm:px-4">
          {openDebtors.length > 0 ? (
            <div className="flex items-baseline gap-2.5 font-arcade-mono">
              <span className="font-ui-sans text-[14px] font-semibold text-[var(--rt-muted)]">
                Open total
              </span>
              <strong className="tnum text-[18px] text-[var(--rt-accent-ink)]">
                {formatRupiah(totalOutstanding)}
              </strong>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-ui-sans text-[15px] font-bold text-[var(--rt-teal-ink)]">
              <Check size={16} weight="bold" />
              All office bills are settled
            </span>
          )}

          {isPeeking && (
            <button
              type="button"
              onClick={() => {
                if (me.linkedPlayerId) setActivePlayerId(me.linkedPlayerId)
              }}
              className="rt2-focus col-start-2 inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded border border-[var(--rt-accent)] bg-[var(--rt-accent-soft)] px-2.5 font-arcade-mono text-[11px] font-bold text-[var(--rt-accent-ink)] transition-[opacity,background-color,color] duration-150 whitespace-nowrap hover:bg-[var(--rt-accent)] hover:text-[var(--rt-accent-fg)] sm:min-h-[30px]"
            >
              <ArrowCounterClockwise size={12} weight="bold" />
              Back to me
            </button>
          )}

          <div className="col-span-2 row-start-2 flex min-w-0 items-center justify-between gap-2 sm:col-span-1 sm:col-start-3 sm:row-start-1 sm:justify-end sm:gap-3">
            {clearPlayers.length > 0 && (
              <button
                type="button"
                onClick={() => setExpandedRoster((v) => !v)}
                aria-pressed={expandedRoster}
                title={
                  expandedRoster
                    ? "Show avatars only for settled players"
                    : "Show names for all settled players"
                }
                className="rt2-focus inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded border border-transparent px-2 font-arcade-mono text-[12px] font-bold text-[var(--rt-muted)] transition-colors hover:border-[var(--rt-ui-border)] hover:bg-[var(--rt-surface-alt)] hover:text-[var(--rt-accent-ink)] sm:min-h-[30px]"
              >
                <UsersThree size={15} weight="bold" />
                <span>{expandedRoster ? "Hide names" : "Show names"}</span>
              </button>
            )}

            {you && (
              <>
                <span
                  aria-hidden="true"
                  className="hidden h-4 w-px shrink-0 bg-[var(--rt-border-soft)] sm:inline-block"
                />
                <Link
                  to="/players/$playerId"
                  params={{ playerId: you.id }}
                  className="rt2-focus ml-auto inline-flex min-h-[44px] min-w-0 cursor-pointer items-center gap-1.5 text-[14px] font-bold text-[var(--rt-accent-ink)] hover:underline sm:min-h-[32px]"
                >
                  <span aria-hidden="true" className="shrink-0">
                    <PlayerAvatar player={you} size="sm" />
                  </span>
                  <span className="truncate">{you.name}’s dossier</span>
                  <ArrowRight size={14} weight="bold" className="shrink-0" />
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Animated Avatar Rail */}
        <div className="px-3.5 py-3 sm:px-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Open debtors: always shown as named pills with amount */}
            {openDebtors.map((p) => {
              const owed = getPlayerUnpaidTotal(p)
              const active = you !== null && p.id === you.id
              const isSelf = me.linkedPlayerId === p.id
              return (
                <PlayerHoverCard key={p.id} player={p}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActivePlayerId(p.id)}
                    className={`rt2-focus inline-flex min-h-[40px] max-w-full cursor-pointer items-center gap-2 rounded-full border-2 py-1 pr-3 pl-1.5 transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
                      active
                        ? "border-[var(--rt-accent)] bg-[var(--rt-accent)] text-[var(--rt-accent-fg)]"
                        : "border-[var(--rt-ui-border)] bg-[var(--rt-surface-alt)] text-[var(--rt-ink)] hover:border-[var(--rt-border)]"
                    }`}
                  >
                    <PlayerAvatar player={p} size="sm" />
                    <span className="min-w-0 truncate text-[13px] font-bold">{p.name}</span>
                    {isSelf && (
                      <span
                        className={`shrink-0 rounded px-1 py-0.5 font-arcade-mono text-[9px] leading-none font-bold uppercase ${
                          active
                            ? "border border-current text-current"
                            : "bg-[var(--rt-accent-soft)] text-[var(--rt-accent-ink)]"
                        }`}
                      >
                        You
                      </span>
                    )}
                    <span
                      className={`tnum shrink-0 font-arcade-mono text-[12px] font-bold whitespace-nowrap ${
                        active ? "" : "text-[var(--rt-accent-ink)]"
                      }`}
                    >
                      {formatRupiah(owed)}
                    </span>
                    <CurrentMonthBadgeCue
                      badges={p.currentMonthBadges}
                      size="xs"
                      inverted={active}
                    />
                  </button>
                </PlayerHoverCard>
              )
            })}

            {/* Clear teammates: smoothly morph between compact avatar dots and named pills */}
            {clearPlayers.map((p) => {
              const active = you !== null && p.id === you.id
              const isSelf = me.linkedPlayerId === p.id
              const showLabel = expandedRoster || active

              return (
                <PlayerHoverCard key={p.id} player={p}>
                  <button
                    type="button"
                    aria-pressed={active}
                    title={showLabel ? undefined : `${p.name} (All clear)`}
                    onClick={() => setActivePlayerId(p.id)}
                    className={`rt2-focus relative inline-flex min-h-[36px] max-w-full cursor-pointer items-center rounded-full border transition-[background-color,border-color,color,padding,transform,box-shadow,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] ${
                      active
                        ? "border-[var(--rt-accent)] bg-[var(--rt-accent)] py-1 pr-2.5 pl-1 text-[var(--rt-accent-fg)]"
                        : expandedRoster
                          ? "border-[var(--rt-ui-border)] bg-[var(--rt-surface-alt)] py-1 pr-2.5 pl-1 text-[var(--rt-ink)] hover:border-[var(--rt-teal)]"
                          : isSelf
                            ? "border-[var(--rt-accent)]/75 bg-transparent p-0.5 text-[var(--rt-ink)] hover:scale-105"
                            : "border-transparent bg-transparent p-0.5 text-[var(--rt-ink)] hover:scale-110"
                    }`}
                  >
                    <span aria-hidden="true" className="relative inline-flex shrink-0">
                      <PlayerAvatar player={p} size="sm" />
                    </span>

                    <span className="sr-only">{p.name} - All clear</span>
                    <span
                      aria-hidden="true"
                      className="grid min-w-0 transition-[grid-template-columns,opacity,margin] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        gridTemplateColumns: showLabel ? "1fr" : "0fr",
                        opacity: showLabel ? 1 : 0,
                        marginLeft: showLabel ? "0.375rem" : "0px",
                      }}
                    >
                      <span className="flex items-center gap-1.5 overflow-hidden text-[13px] font-bold whitespace-nowrap">
                        <span className="min-w-0 truncate">{p.name}</span>
                        {isSelf && (
                          <span
                            className={`shrink-0 rounded px-1 py-0.5 font-arcade-mono text-[9px] leading-none font-bold uppercase ${
                              active
                                ? "border border-current text-current"
                                : "bg-[var(--rt-accent-soft)] text-[var(--rt-accent-ink)]"
                            }`}
                          >
                            You
                          </span>
                        )}
                        <CurrentMonthBadgeCue
                          badges={p.currentMonthBadges}
                          size="xs"
                          inverted={active}
                        />
                        {expandedRoster && (
                          <Check
                            size={12}
                            weight="bold"
                            className={active ? "shrink-0" : "shrink-0 text-[var(--rt-teal-ink)]"}
                          />
                        )}
                      </span>
                    </span>
                  </button>
                </PlayerHoverCard>
              )
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          BILLS TO PAY (4-COL PAY-ALL + 8-COL BOSS BILLS)
         ============================================================ */}
      <section id="bills" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-12">
          <div className="border-b-2 border-[var(--rt-border)] pb-2">
            <h1 className="rt2-display text-3xl font-extrabold">
              Bills to pay
            </h1>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-20">
            {you && (
              <PayAllCard
                player={you}
                players={players}
                role={role}
                onSignIn={() => void handleSignIn()}
                onNotify={handleNotify}
                onPreviewChange={setPreview}
              />
            )}
          </div>
        </aside>

        <div className="space-y-4 lg:col-span-8">
          {unpaidBills.length === 0 ? (
            <div className="rounded border-2 border-[var(--rt-teal)] bg-[var(--rt-surface)] p-8 text-center">
              <p className="rt2-display text-3xl font-extrabold text-[var(--rt-teal-ink)]">
                All office bills are paid up!
              </p>
              <p className="mt-2 text-[15px] text-[var(--rt-muted)]">
                Nobody owes anything right now. Check the leaderboard or browse
                past orders.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/ranks"
                  className="rt2-focus rt2-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded px-5 text-[15px] font-bold"
                >
                  <Trophy size={18} weight="bold" />
                  View Ranks
                </Link>
                <Link
                  to="/bills"
                  className="rt2-focus rt2-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded px-5 text-[15px] font-bold"
                >
                  <Receipt size={18} weight="bold" />
                  Browse past bills
                </Link>
              </div>
            </div>
          ) : (
            unpaidBills.map((bill) => {
              const isMine =
                you !== null &&
                bill.splits.some(
                  (s) => s.playerId === you.id && s.status === "unpaid"
                )
              const remaining = getBillRemainingAmount(bill)

              return (
                <article
                  key={bill.id}
                  className={`rounded border-2 bg-[var(--rt-surface)] p-5 ${
                    isMine
                      ? "border-[var(--rt-border)] pl-6 shadow-[inset_4px_0_0_0_var(--rt-accent)]"
                      : "border-[var(--rt-ui-border)]"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <BillBossAvatar bill={bill} size="sm" />
                    <div className="min-w-0 flex-1">
                      {/* Clean pointer behavior: ONLY header link + HP chunks are clickable */}
                      <Link
                        to="/b/$publicId"
                        params={{ publicId: bill.publicId }}
                        className="rt2-focus rt2-bill-header flex min-h-[44px] w-full flex-wrap items-baseline justify-between gap-2 text-left"
                      >
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <span className="rt2-bill-title rt2-display text-3xl font-extrabold transition-colors">
                            {bill.merchant}
                          </span>
                          <span className="font-arcade-mono text-[14px] text-[var(--rt-muted)]">
                            {fmtDate(bill.orderDate)}
                          </span>
                        </div>
                        <span className="rt2-bill-action inline-flex items-center gap-1 text-[14px] font-bold text-[var(--rt-accent-ink)]">
                          Bill detail
                          <CaretRight
                            size={14}
                            weight="bold"
                            className="rt2-bill-arrow transition-transform"
                          />
                        </span>
                      </Link>

                      <div className="mt-3">
                        <HpBar
                          bill={bill}
                          players={players}
                          youId={you?.id ?? ""}
                          preview={preview && isMine}
                          hit={hit}
                        />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[14px]">
                        <span className="tnum font-arcade-mono text-[var(--rt-muted)]">
                          <strong className="text-[16px] text-[var(--rt-ink)]">
                            {formatRupiah(remaining)}
                          </strong>{" "}
                          remaining of {formatRupiah(bill.finalTotal)}
                        </span>
                        {isMine && (
                          <span className="font-bold text-[var(--rt-accent-ink)]">
                            Your bill
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              )
            })
          )}
        </div>
      </section>

      {/* Compact navigation strip to Archive & Leaderboards */}
      <section className="grid gap-4 border-t border-[var(--rt-border-soft)] pt-5 sm:grid-cols-2">
        <Link
          to="/bills"
          className="rt2-focus rt2-row-hover flex items-center justify-between gap-3 rounded border-2 border-[var(--rt-ui-border)] bg-[var(--rt-surface)] p-4 transition hover:border-[var(--rt-border)]"
        >
          <div className="flex items-center gap-3">
            <Receipt
              size={22}
              weight="bold"
              className="shrink-0 text-[var(--rt-accent-ink)]"
            />
            <div>
              <p className="rt2-row-title text-[16px] font-bold">
                Past bills & monthly archive
              </p>
              <p className="text-[13px] text-[var(--rt-muted)]">
                Filter settled orders by month and week
              </p>
            </div>
          </div>
          <ArrowRight
            size={18}
            weight="bold"
            className="shrink-0 text-[var(--rt-muted)]"
          />
        </Link>

        <Link
          to="/ranks"
          className="rt2-focus rt2-row-hover flex items-center justify-between gap-3 rounded border-2 border-[var(--rt-ui-border)] bg-[var(--rt-surface)] p-4 transition hover:border-[var(--rt-border)]"
        >
          <div className="flex items-center gap-3">
            <Trophy
              size={22}
              weight="bold"
              className="shrink-0 text-[var(--rt-teal-ink)]"
            />
            <div>
              <p className="rt2-row-title text-[16px] font-bold">
                Ranks & tip wall
              </p>
              <p className="text-[13px] text-[var(--rt-muted)]">
                Top tippers, biggest spenders, and voucher savings
              </p>
            </div>
          </div>
          <ArrowRight
            size={18}
            weight="bold"
            className="shrink-0 text-[var(--rt-muted)]"
          />
        </Link>
      </section>

      <StandingShiftButton className="!fixed right-4 bottom-4 z-40 shadow-[0_8px_24px_rgba(0,0,0,0.35)] sm:right-6 sm:bottom-6" />
    </>
  )
}

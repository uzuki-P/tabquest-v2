import { Clock, Wallet, WarningCircle } from "@phosphor-icons/react"

import { useAppStore } from "@/lib/app-store"

export function CollectAllButton({ className }: { className: string }) {
  const { players, setDrawerOpen } = useAppStore()
  const unpaidPlayers = players.filter((p) => p.unpaidBills.length > 0)
  const unpaidCount = unpaidPlayers.length
  const pendingCount = unpaidPlayers.filter((p) => p.pendingClaim !== null).length

  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      className={`rt2-focus rt2-btn-secondary min-h-[44px] items-center gap-1.5 rounded px-2.5 text-[14px] font-bold whitespace-nowrap sm:min-h-[42px] sm:gap-2 sm:px-3.5 ${className}`}
    >
      <Wallet size={16} weight="bold" />
      Collect all
      <span
        title={`${unpaidCount} unpaid`}
        aria-label={`${unpaidCount} unpaid`}
        className="tnum inline-flex items-center gap-1 text-[14px] leading-none font-bold"
      >
        <WarningCircle size={16} weight="bold" />
        {unpaidCount}
      </span>
      <span
        title={`${pendingCount} pending`}
        aria-label={`${pendingCount} pending`}
        className="tnum inline-flex items-center gap-1 text-[14px] leading-none font-bold"
      >
        <Clock size={16} weight="bold" />
        {pendingCount}
      </span>
    </button>
  )
}

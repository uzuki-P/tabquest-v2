import { describe, expect, it } from "bun:test"
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterContextProvider,
} from "@tanstack/react-router"
import { renderToStaticMarkup } from "react-dom/server"

import type { BillSplitSummary, BillSummary } from "@/domain/types"
import { HpBar } from "./components"

function split(
  name: string,
  totalOwed: number,
  status: BillSplitSummary["status"]
): BillSplitSummary {
  return {
    billPlayerId: `split-${name}`,
    playerId: name,
    name,
    items: [],
    itemSubtotal: totalOwed,
    discountShare: 0,
    feeShare: 0,
    totalOwed,
    status,
    paidAmount: status === "paid" ? totalOwed : null,
    paidAt: null,
  }
}

function renderBar(splits: BillSplitSummary[]) {
  const total = splits.reduce((sum, s) => sum + s.totalOwed, 0)
  const bill: BillSummary = {
    id: "bill",
    publicId: "bill",
    merchant: "Cafe",
    title: null,
    orderDate: "2026-12-04",
    status: "published",
    archivedAt: null,
    sourceSubtotal: total,
    voucherDiscount: 0,
    flatFees: 0,
    finalTotal: total,
    paidCount: splits.filter((s) => s.status === "paid").length,
    totalPlayers: splits.length,
    hasReceiptImage: false,
    receiptUrl: null,
    splits,
  }
  const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory(),
  })
  return renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <HpBar bill={bill} players={[]} youId="You" preview={false} hit={null} />
    </RouterContextProvider>
  )
}

describe("bill boss HP bar", () => {
  it("draws the remaining HP from 0% and adds confirmed damage on the right", () => {
    const paid = split("Kai", 37_600, "paid")
    const other = split("Mia", 30_300, "unpaid")
    const you = split("You", 25_000, "unpaid")
    const segmentNames = (bar: string) =>
      Array.from(bar.matchAll(/aria-label="([^",]+), owes /g), (match) => match[1])

    const before = renderBar([paid, you, other])
    expect(before).toMatch(/>0%<.*>100%</)
    expect(before).toContain('aria-valuenow="55300"')
    expect(segmentNames(before)).toEqual(["Mia", "You", "Kai"])

    const newlyPaid = split("Mia", 30_300, "paid")
    const after = renderBar([paid, you, newlyPaid])
    expect(after).toContain('aria-valuenow="25000"')
    expect(segmentNames(after)).toEqual(["You", "Kai", "Mia"])

    const defeated = renderBar([paid, split("You", 25_000, "paid"), newlyPaid])
    expect(defeated).toContain('aria-valuenow="0"')
  })
})

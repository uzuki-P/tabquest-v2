#!/usr/bin/env bun
/**
 * Seeds the local Wrangler D1 (the one `just dev` uses) with mock players,
 * bills, payments, and a pending transfer claim for manual testing.
 *
 * Usage:
 *   bun run scripts/seed-mock.ts           # add mock data (removes the previous mock batch first)
 *   bun run scripts/seed-mock.ts --reset   # only remove mock data
 *
 * Everything goes through the real services, so split snapshots match what
 * the app computes. Existing players (for example your own linked player) are
 * reused and never modified. Mock rows are tagged: players by the note
 * `mock-seed`, bills by a title starting with `Mock:`.
 */
import { and, eq, inArray, isNotNull, like } from "drizzle-orm"
import { getPlatformProxy } from "wrangler"

import { createDb } from "@/db"
import { billPlayers, bills, players, transferClaims } from "@/db/schema"
import { createBill } from "@/server/services/bills"
import type { UpsertBillInput } from "@/server/services/bills"
import {
  createTransferClaimForUser,
  toggleBillPlayerPayment,
} from "@/server/services/payments"
import { createPlayer } from "@/server/services/players"

const MOCK_NOTE = "mock-seed"
const MOCK_TITLE = "Mock:"
const ACTOR = "seed-mock"

const MOCK_PLAYERS = [
  "Andi",
  "Bella",
  "Citra",
  "Dimas",
  "Eka",
  "Fajri",
  "Gita",
]

type Pay = "paid" | "unpaid" | { paidAmount: number }

interface MockBill {
  merchant: string
  title: string
  /** Days before today (Asia/Jakarta). */
  daysAgo: number
  publish: boolean
  /** One unit per listed player. */
  items: { name: string; unitPrice: number; to: string[] }[]
  adjustments?: UpsertBillInput["adjustments"]
  /** Payment per player name; omitted players stay unpaid. */
  pay?: Record<string, Pay>
}

const BILLS: MockBill[] = [
  {
    merchant: "Kopi Kenangan",
    title: "Morning coffee run",
    daysAgo: 0,
    publish: true,
    items: [
      { name: "Kopi Kenangan Mantan", unitPrice: 24000, to: ["ME", "Andi", "Bella"] },
      { name: "Americano", unitPrice: 22000, to: ["Citra", "Dimas"] },
      { name: "Croissant", unitPrice: 18000, to: ["ME", "Citra"] },
    ],
    adjustments: [
      { type: "delivery", label: "Ongkir", signedAmount: 9000 },
      { type: "discount", label: "Promo GoFood", signedAmount: -15000 },
    ],
    pay: { Andi: "paid", Bella: { paidAmount: 30000 } },
  },
  {
    merchant: "Ayam Geprek Bensu",
    title: "Lunch",
    daysAgo: 2,
    publish: true,
    items: [
      { name: "Geprek Original", unitPrice: 28000, to: ["Andi", "Eka", "Fajri", "Gita"] },
      { name: "Geprek Mozarella", unitPrice: 35000, to: ["ME", "Dimas"] },
      { name: "Es Teh Manis", unitPrice: 8000, to: ["ME", "Andi", "Dimas", "Eka", "Fajri", "Gita"] },
    ],
    adjustments: [
      { type: "delivery", label: "Ongkir", signedAmount: 12000 },
      { type: "service", label: "Biaya layanan", signedAmount: 4000 },
    ],
    pay: { ME: "paid", Andi: "paid", Eka: { paidAmount: 40000 }, Gita: "paid" },
  },
  {
    merchant: "Martabak Bangka",
    title: "Friday treat",
    daysAgo: 6,
    publish: true,
    items: [
      { name: "Martabak Manis Keju Coklat", unitPrice: 85000, to: ["Bella"] },
      { name: "Martabak Telur Spesial", unitPrice: 70000, to: ["Citra"] },
      { name: "Teh Botol", unitPrice: 7000, to: ["Bella", "Citra", "Fajri"] },
    ],
    adjustments: [{ type: "delivery", label: "Ongkir", signedAmount: 15000 }],
    pay: { Bella: "paid", Citra: "paid", Fajri: "paid" },
  },
  {
    merchant: "Pizza Hut Delivery",
    title: "Team sync pizza",
    daysAgo: 12,
    publish: true,
    items: [
      { name: "Super Supreme Large", unitPrice: 149000, to: ["ME", "Andi", "Bella", "Citra"] },
      { name: "Cheesy Bites", unitPrice: 45000, to: ["Dimas"] },
      { name: "Lemon Tea", unitPrice: 15000, to: ["ME", "Andi", "Bella", "Citra", "Dimas"] },
    ],
    adjustments: [
      { type: "tax", label: "PPN 10%", signedAmount: 41800 },
      { type: "discount", label: "Voucher", signedAmount: -50000 },
    ],
    pay: { ME: "paid", Andi: "paid", Bella: "paid", Citra: { paidAmount: 100000 }, Dimas: "paid" },
  },
  {
    merchant: "Sate Khas Senayan",
    title: "Client dinner leftovers",
    daysAgo: 35,
    publish: true,
    items: [
      { name: "Sate Ayam 10 tusuk", unitPrice: 55000, to: ["Eka", "Fajri", "Gita"] },
      { name: "Nasi Putih", unitPrice: 8000, to: ["Eka", "Fajri", "Gita"] },
    ],
    adjustments: [{ type: "delivery", label: "Ongkir", signedAmount: 10000 }],
    pay: { Eka: "paid", Fajri: "paid" },
  },
  {
    merchant: "Starbucks",
    title: "Last month's coffee",
    daysAgo: 40,
    publish: true,
    items: [
      { name: "Caramel Macchiato", unitPrice: 62000, to: ["ME", "Gita"] },
      { name: "Java Chip Frappuccino", unitPrice: 68000, to: ["Bella"] },
    ],
    pay: { ME: "paid", Gita: { paidAmount: 70000 }, Bella: "paid" },
  },
  {
    merchant: "Mixue",
    title: "Ice cream (draft)",
    daysAgo: 1,
    publish: false,
    items: [
      { name: "Sundae Oreo", unitPrice: 16000, to: ["ME", "Citra", "Eka"] },
    ],
  },
]

function jakartaDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 86_400_000)
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d)
}

async function removeMock(db: ReturnType<typeof createDb>) {
  const mockBills = await db
    .select({ id: bills.id })
    .from(bills)
    .where(like(bills.title, `${MOCK_TITLE}%`))
  const mockPlayers = await db
    .select({ id: players.id })
    .from(players)
    .where(eq(players.note, MOCK_NOTE))

  // Drop claims that point at mock bills (mock players' claims cascade).
  if (mockBills.length) {
    const mockBpIds = new Set(
      (
        await db
          .select({ id: billPlayers.id })
          .from(billPlayers)
          .where(inArray(billPlayers.billId, mockBills.map((b) => b.id)))
      ).map((r) => r.id)
    )
    const claims = await db
      .select({ id: transferClaims.id, json: transferClaims.billPlayerIdsJson })
      .from(transferClaims)
    const stale = claims
      .filter((c) => (JSON.parse(c.json) as string[]).some((id) => mockBpIds.has(id)))
      .map((c) => c.id)
    if (stale.length) {
      await db.delete(transferClaims).where(inArray(transferClaims.id, stale))
    }
  }
  if (mockBills.length) {
    await db.delete(bills).where(inArray(bills.id, mockBills.map((b) => b.id)))
  }
  if (mockPlayers.length) {
    await db.delete(players).where(inArray(players.id, mockPlayers.map((p) => p.id)))
  }
  console.log(`Removed ${mockBills.length} mock bills and ${mockPlayers.length} mock players.`)
}

async function main() {
  const resetOnly = process.argv.includes("--reset")
  const proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: true })
  try {
    const db = createDb(proxy.env.DB)
    await removeMock(db)
    if (resetOnly) return

    // Reuse existing non-mock players; "ME" is the linked one (or the first).
    const existing = await db
      .select({ id: players.id, name: players.name, userId: players.userId })
      .from(players)
    const me = existing.find((p) => p.userId) ?? existing[0]

    const idByName = new Map<string, string>()
    for (const p of existing) idByName.set(p.name, p.id)
    for (const name of MOCK_PLAYERS) {
      if (idByName.has(name)) continue
      const created = await createPlayer(db, { name, note: MOCK_NOTE })
      idByName.set(name, created.id)
    }
    if (me) idByName.set("ME", me.id)

    const resolve = (name: string) => {
      const id = idByName.get(name)
      if (!id) throw new Error(`No player for ${name} (create a player first or drop "ME")`)
      return id
    }

    for (const b of BILLS) {
      const items = b.items.filter((i) => i.to.every((n) => idByName.has(n)))
      if (!items.length) continue
      const names = [...new Set(items.flatMap((i) => i.to))]
      const input: UpsertBillInput = {
        merchant: b.merchant,
        title: `${MOCK_TITLE} ${b.title}`,
        orderDate: jakartaDate(b.daysAgo),
        publish: b.publish,
        items: items.map((i, idx) => ({
          id: `i${idx}`,
          name: i.name,
          quantity: i.to.length,
          unitPrice: i.unitPrice,
          bundleSize: 1,
        })),
        adjustments: b.adjustments ?? [],
        billPlayers: names.map((n) => {
          const id = resolve(n)
          const alias = existing.find((p) => p.id === id)?.name ?? n
          return { playerId: id, alias }
        }),
        // One unit per listed player per item.
        allocations: items.flatMap((i, idx) =>
          i.to.map((n) => ({ itemKey: `i${idx}`, billPlayerKey: resolve(n), quantity: 1 }))
        ),
      }
      const created = await createBill(db, input)

      if (b.publish && b.pay) {
        const bps = await db
          .select({ id: billPlayers.id, playerId: billPlayers.playerId })
          .from(billPlayers)
          .where(eq(billPlayers.billId, created.id))
        for (const [name, pay] of Object.entries(b.pay)) {
          const pid = idByName.get(name)
          const bp = bps.find((x) => x.playerId === pid)
          if (!bp) continue
          await toggleBillPlayerPayment(
            db,
            pay === "paid"
              ? { billPlayerId: bp.id, status: "paid" }
              : pay === "unpaid"
                ? { billPlayerId: bp.id, status: "unpaid" }
                : { billPlayerId: bp.id, status: "paid", paidAmount: pay.paidAmount },
            ACTOR
          )
        }
      }
      console.log(
        `${b.publish ? "Published" : "Draft    "} ${b.merchant.padEnd(20)} ${input.orderDate}  Rp${created.finalTotal.toLocaleString("id-ID")}`
      )
    }

    // A pending "Pay All" transfer claim from your linked player, if they owe anything.
    if (me?.userId) {
      try {
        await createTransferClaimForUser(db, me.userId, { claimedAmount: 50000 })
        console.log("Added a pending Rp50.000 transfer claim from your player.")
      } catch (err) {
        console.log(`Skipped transfer claim: ${(err as Error).message}`)
      }
    }

    const counts = await db
      .select({ id: bills.id })
      .from(bills)
      .where(and(like(bills.title, `${MOCK_TITLE}%`), isNotNull(bills.publishedAt)))
    console.log(`Done: ${counts.length} published mock bills.`)
  } finally {
    await proxy.dispose()
  }
}

await main()

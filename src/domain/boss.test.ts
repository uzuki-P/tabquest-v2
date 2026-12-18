import { describe, expect, it } from "bun:test"
import {
  BOSS_CATALOG,
  DEFAULT_BOSS_SLUG,
  getBillBossAsset,
  getBillBossHealthPct,
  getBillBossStage,
  isBossSlug,
  resolveBossSlug,
} from "./boss"

describe("bill boss health stages", () => {
  it("clamps health percentage to 0..100 and handles zero total", () => {
    expect(getBillBossHealthPct(100_000, 100_000)).toBe(100)
    expect(getBillBossHealthPct(50_000, 100_000)).toBe(50)
    expect(getBillBossHealthPct(0, 100_000)).toBe(0)
    expect(getBillBossHealthPct(-5_000, 100_000)).toBe(0)
    expect(getBillBossHealthPct(120_000, 100_000)).toBe(100)
    expect(getBillBossHealthPct(10_000, 0)).toBe(0)
  })

  it("maps remaining health into 4 variants of 25% each", () => {
    expect(getBillBossStage(100, 100)).toBe("hp-100")
    expect(getBillBossStage(76, 100)).toBe("hp-100")
    expect(getBillBossStage(75, 100)).toBe("hp-75")
    expect(getBillBossStage(51, 100)).toBe("hp-75")
    expect(getBillBossStage(50, 100)).toBe("hp-50")
    expect(getBillBossStage(26, 100)).toBe("hp-50")
    expect(getBillBossStage(25, 100)).toBe("hp-25")
    expect(getBillBossStage(1, 100)).toBe("hp-25")
    expect(getBillBossStage(0, 100)).toBe("hp-25")
  })

  it("returns the matching asset path and condition label", () => {
    expect(getBillBossAsset(100, 100)).toEqual({
      src: "/bosses/cafe-drink/hp-100.webp",
      stage: "hp-100",
      label: "Full power",
      healthPct: 100,
    })
    expect(getBillBossAsset(60, 100)).toEqual({
      src: "/bosses/cafe-drink/hp-75.webp",
      stage: "hp-75",
      label: "Scuffed",
      healthPct: 60,
    })
    expect(getBillBossAsset(40, 100)).toEqual({
      src: "/bosses/cafe-drink/hp-50.webp",
      stage: "hp-50",
      label: "Critical",
      healthPct: 40,
    })
    expect(getBillBossAsset(10, 100)).toEqual({
      src: "/bosses/cafe-drink/hp-25.webp",
      stage: "hp-25",
      label: "Almost down",
      healthPct: 10,
    })
    expect(getBillBossAsset(0, 100)).toEqual({
      src: "/bosses/cafe-drink/hp-25.webp",
      stage: "hp-25",
      label: "Defeated",
      healthPct: 0,
    })
  })

  it("resolves known boss slugs and falls back to default for unknown values", () => {
    expect(BOSS_CATALOG.map((b) => b.slug)).toEqual([
      "cafe-drink",
      "warceh-panglima-mie",
      "bakery-croissant",
      "sultongue-tart",
      "coffee-latte",
      "warkop-tarik",
      "martabak-kari",
      "ricebox-sei",
    ])
    expect(isBossSlug("warceh-panglima-mie")).toBe(true)
    expect(isBossSlug("bakery-croissant")).toBe(true)
    expect(isBossSlug("sultongue-tart")).toBe(true)
    expect(isBossSlug("coffee-latte")).toBe(true)
    expect(isBossSlug("warkop-tarik")).toBe(true)
    expect(isBossSlug("martabak-kari")).toBe(true)
    expect(isBossSlug("ricebox-sei")).toBe(true)
    expect(isBossSlug("unknown-boss")).toBe(false)

    expect(resolveBossSlug("warceh-panglima-mie")).toBe("warceh-panglima-mie")
    expect(resolveBossSlug("coffee-latte")).toBe("coffee-latte")
    expect(resolveBossSlug("unknown-boss")).toBe(DEFAULT_BOSS_SLUG)
    expect(resolveBossSlug(null)).toBe(DEFAULT_BOSS_SLUG)
    expect(resolveBossSlug(undefined)).toBe(DEFAULT_BOSS_SLUG)

    expect(getBillBossAsset(40, 100, "warceh-panglima-mie").src).toBe(
      "/bosses/warceh-panglima-mie/hp-50.webp"
    )
    expect(getBillBossAsset(80, 100, "coffee-latte").src).toBe(
      "/bosses/coffee-latte/hp-100.webp"
    )
    expect(getBillBossAsset(80, 100, "not-a-boss").src).toBe(
      "/bosses/cafe-drink/hp-100.webp"
    )
  })
})

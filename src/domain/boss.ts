export type BossStage = "hp-100" | "hp-75" | "hp-50" | "hp-25"

export interface BossDefinition {
  slug: BossSlug
  name: string
  subtitle: string
}

export const BOSS_SLUGS = [
  "cafe-drink",
  "warceh-panglima-mie",
  "bakery-croissant",
  "sultongue-tart",
  "coffee-latte",
  "warkop-tarik",
  "martabak-kari",
  "ricebox-sei",
] as const

export type BossSlug = (typeof BOSS_SLUGS)[number]

export const DEFAULT_BOSS_SLUG: BossSlug = "cafe-drink"

export const BOSS_CATALOG: readonly BossDefinition[] = [
  {
    slug: "cafe-drink",
    name: "Cafe Drink",
    subtitle: "Iced matcha cup",
  },
  {
    slug: "warceh-panglima-mie",
    name: "Panglima Mie",
    subtitle: "Mie goreng & sunny-side-up egg",
  },
  {
    slug: "bakery-croissant",
    name: "Baron Croissant",
    subtitle: "Flaky Nutella & almond pastry",
  },
  {
    slug: "sultongue-tart",
    name: "Sultan Tart",
    subtitle: "Portuguese egg tart & custard",
  },
  {
    slug: "coffee-latte",
    name: "Salted Latte",
    subtitle: "Iced espresso & sea-salt foam",
  },
  {
    slug: "warkop-tarik",
    name: "Tarik Master",
    subtitle: "Teh tarik & bandrek susu",
  },
  {
    slug: "martabak-kari",
    name: "Martabak Titan",
    subtitle: "Martabak telur & kuah kari",
  },
  {
    slug: "ricebox-sei",
    name: "Ricebox Warlord",
    subtitle: "Smoked sei beef & sambal luat",
  },
] as const

const BOSS_SLUG_SET = new Set<string>(BOSS_SLUGS)

export function isBossSlug(value: string): value is BossSlug {
  return BOSS_SLUG_SET.has(value)
}

export function resolveBossSlug(value?: string | null): BossSlug {
  if (value && isBossSlug(value)) return value
  return DEFAULT_BOSS_SLUG
}

export interface BillBossAsset {
  src: string
  stage: BossStage
  label: string
  healthPct: number
}

export function getBillBossHealthPct(remaining: number, total: number): number {
  if (total <= 0) return 0
  const raw = (remaining / total) * 100
  return Math.max(0, Math.min(100, Math.round(raw)))
}

export function getBillBossStage(remaining: number, total: number): BossStage {
  const pct = getBillBossHealthPct(remaining, total)
  if (pct > 75) return "hp-100"
  if (pct > 50) return "hp-75"
  if (pct > 25) return "hp-50"
  return "hp-25"
}

export function getBillBossAsset(
  remaining: number,
  total: number,
  bossSlug?: string | null
): BillBossAsset {
  const slug = resolveBossSlug(bossSlug)
  const healthPct = getBillBossHealthPct(remaining, total)
  const stage = getBillBossStage(remaining, total)
  const label =
    remaining <= 0
      ? "Defeated"
      : stage === "hp-100"
        ? "Full power"
        : stage === "hp-75"
          ? "Scuffed"
          : stage === "hp-50"
            ? "Critical"
            : "Almost down"

  return {
    src: `/bosses/${slug}/${stage}.webp`,
    stage,
    label,
    healthPct,
  }
}

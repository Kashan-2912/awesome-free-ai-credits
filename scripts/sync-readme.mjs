#!/usr/bin/env node
/**
 * Builds README.md from the live public AI Credits feed:
 *   https://aicredits.tech/api/extension-deals
 *
 * Usage:
 *   node scripts/sync-readme.mjs
 *   node scripts/sync-readme.mjs --input path/to/extension-deals.json
 */
import fs from "node:fs";
import path from "node:path";

const FEED_URL = "https://aicredits.tech/api/extension-deals";
const README_PATH = path.resolve(process.cwd(), "README.md");

function getInputArg(argv) {
  const idx = argv.indexOf("--input");
  return idx !== -1 && argv[idx + 1] ? argv[idx + 1] : null;
}

async function loadFeed(inputPath) {
  if (inputPath) {
    return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), inputPath), "utf8"));
  }
  const res = await fetch(FEED_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "awesome-free-ai-credits-sync/1.0 (+https://aicredits.tech)",
    },
  });
  if (!res.ok) {
    throw new Error(`Feed returned HTTP ${res.status} ${res.statusText}`);
  }
  return res.json();
}

function cell(value) {
  return String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n+/g, " ")
    .trim();
}

function formatTags(tags) {
  if (!Array.isArray(tags) || tags.length === 0) return "—";
  return tags.slice(0, 3).map(cell).join(", ");
}

function dealRows(items) {
  return items.map((d) => {
    const offer = cell(d.valueLabel || d.offerType || d.title || "Free offer");
    const eligibility = formatTags(d.tags);
    const verified = cell(d.verified || "—");
    const link = `[View terms](${d.url})`;
    return `| **${cell(d.name)}** | ${offer} | ${eligibility} | ${verified} | ${link} |`;
  });
}

function renderDealSection(title, description, items) {
  if (items.length === 0) return "";
  const lines = [
    `## ${title}`,
    "",
    description,
    "",
    "| Tool | Offer | Tags / Gate | Verified | Full Details |",
    "|---|---|---|---|---|",
    ...dealRows(items),
    "",
  ];
  return lines.join("\n");
}

function renderCouponSection(items) {
  if (items.length === 0) return "";
  const lines = [
    "## Verified AI Promo Codes",
    "",
    "Checkout-tested discount codes from official pricing or partner pages (note: expired deals move to the [expired archive](https://aicredits.tech/deals/expired)).",
    "",
    "| Tool | Discount | Code | Verified | Full Details |",
    "|---|---|---|---|---|",
    ...items.map((c) => {
      const offer = cell(c.offerType || c.title || "Discount");
      const code = c.code ? `\`${cell(c.code)}\`` : "Auto / Link";
      const verified = cell(c.verified || "—");
      return `| **${cell(c.name)}** | ${offer} | ${code} | ${verified} | [View code](${c.url}) |`;
    }),
    "",
  ];
  return lines.join("\n");
}

function buildReadme(data) {
  const items = Array.isArray(data?.items) ? data.items : [];
  if (items.length === 0) {
    throw new Error("Feed returned zero items; refusing to overwrite README.md");
  }

  const deals = items.filter((item) => item.type === "deal");
  const coupons = items.filter((item) => item.type === "coupon");

  const freeCredits = deals.filter((d) => d.category === "Free Credits");
  const studentDeals = deals.filter((d) => d.category === "Student Benefits");
  const cloudDeals = deals.filter((d) => d.category === "Cloud Infrastructure");
  const otherDeals = deals.filter(
    (d) =>
      d.category !== "Free Credits" &&
      d.category !== "Student Benefits" &&
      d.category !== "Cloud Infrastructure",
  );

  const verifiedDates = items
    .map((item) => item.verified)
    .filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  const latestVerified = verifiedDates.at(-1) || "updated weekly";

  const sections = [
    "# Awesome Free AI Credits",
    "",
    "[![Live Directory](https://img.shields.io/badge/Live%20Directory-aicredits.tech-111827)](https://aicredits.tech) [![Public JSON Feed](https://img.shields.io/badge/JSON%20Feed-extension--deals-2563eb)](https://aicredits.tech/api/extension-deals) [![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)",
    "",
    "> Hand-verified directory of **free AI credits, no-card LLM APIs, student discounts, bootstrapped startup grants, and verified AI promo codes** — with real catches, card requirements, and expired offers separated. Maintained by **[aicredits.tech](https://aicredits.tech)**.",
    "",
    `**Snapshot:** \`${deals.length}\` active deals · \`${coupons.length}\` verified promo codes · Latest check: \`${latestVerified}\` *(auto-synced weekly from the [live JSON feed](https://aicredits.tech/api/extension-deals))*`,
    "",
    "Also available as a free browser extension: [AI Credits Finder (Chrome Extension)](https://aicredits.tech/deals/ai-credits-finder-chrome-extension).",
    "",
    "## Contents",
    "",
    "- [Permanent No-Card Free LLM APIs](#permanent-no-card-free-llm-apis)",
    "- [Bootstrapped Startup Credits (No VC Required)](#bootstrapped-startup-credits-no-vc-required)",
    "- [Free AI Credits & APIs](#free-ai-credits--apis)",
    "- [Student AI & Cloud Benefits](#student-ai--cloud-benefits)",
    "- [Cloud Infrastructure & Hosting](#cloud-infrastructure--hosting)",
    "- [AI Tools & Free Trials](#ai-tools--free-trials)",
    "- [Verified AI Promo Codes](#verified-ai-promo-codes)",
    "- [Guides, Comparisons & Expired Archive](#guides-comparisons--expired-archive)",
    "- [Contributing](#contributing)",
    "",
    "## Permanent No-Card Free LLM APIs",
    "",
    "Standing free inference tiers you can use every day with **$0 and no credit card** — full breakdown in [Free AI API Credits Compared](https://aicredits.tech/blog/free-ai-api-credits-compared):",
    "",
    "| Provider | Free Tier | Card Needed? | Key Catch |",
    "|---|---|---|---|",
    "| **Google AI Studio (Gemini API)** | Free API quota across Gemini & Gemma models | No | Rate-limited; check free-tier data training terms |",
    "| **Groq Console** | Fast hosted Llama, Qwen, DeepSeek & Whisper inference | No | Strict RPM/TPM ceilings |",
    "| **OpenRouter (`:free` models)** | One OpenAI-compatible API across rotating `:free` endpoints | No | Daily request caps without a paid balance |",
    "| **Mistral Console** | Rate-limited free Experiment API tier | No (phone check may apply) | Lower limits than scale tier |",
    "| **Cloudflare Workers AI** | 10,000 free Neurons/day across open models | No | Best for lightweight edge inference & embeddings |",
    "",
    "## Bootstrapped Startup Credits (No VC Required)",
    "",
    "Cloud & AI programs open to solo and bootstrapped founders without an investor referral — full order of steps in [Startup AI & Cloud Credits With No VC Backing](https://aicredits.tech/blog/startup-ai-cloud-credits-no-vc-required):",
    "",
    "| Program | Bootstrapped Tier | VC Required? | Notes |",
    "|---|---|---|---|",
    "| **Cloudflare for Startups** | Up to $10,000 open entry (incl. Workers AI) | No | Higher $100K–$250K tiers need partner/VC backing |",
    "| **AWS Activate Founders** | $1,000 – $5,000 in AWS credits | No | Working website/product required |",
    "| **Google Cloud Start Tier** | $2,000 for 12 months | No | Needs custom domain, working MVP/repo, verified billing |",
    "| **Microsoft Founders Hub** | Direct no-investor entry tier | No | Higher unlocks require verified business registration |",
    "| **NVIDIA Inception** | Free membership + partner cloud credits | No | Registered company (<10 yrs), website & pitch deck |",
    "",
    renderDealSection(
      "Free AI Credits & APIs",
      "Active signup grants, token allowances, and API credits ([browse on site](https://aicredits.tech/deals#free-credits)).",
      freeCredits,
    ),
    renderDealSection(
      "Student AI & Cloud Benefits",
      "Academic packs, SheerID offers, and `.edu` student discounts ([browse student benefits](https://aicredits.tech/deals?category=student-benefits)).",
      studentDeals,
    ),
    renderDealSection(
      "Cloud Infrastructure & Hosting",
      "Always-free tiers and student/founder cloud grants ([browse cloud deals](https://aicredits.tech/deals#cloud-infrastructure)).",
      cloudDeals,
    ),
    renderDealSection(
      "AI Tools & Free Trials",
      "No-card trials, creator offers, and developer tool deals ([browse all deals](https://aicredits.tech/deals)).",
      otherDeals,
    ),
    renderCouponSection(coupons),
    "## Guides, Comparisons & Expired Archive",
    "",
    "- [Free alternatives to FounderPass and JoinSecret](https://aicredits.tech/compare/free-alternatives-to-founderpass-and-joinsecret) — claim AWS, Google Cloud, Azure, and Cloudflare perks directly for $0",
    "- [$0 AI coding & cloud hosting stack for solo founders](https://aicredits.tech/blog/zero-budget-ai-coding-and-hosting-stack) — commercial-safe free hosting vs hobby traps",
    "- [Free AI tools with no credit card](https://aicredits.tech/blog/free-ai-tools-no-credit-card) — verified no-card offers only",
    "- [How to tell if an AI promo code is real](https://aicredits.tech/blog/how-to-tell-ai-promo-code-real) — spotting fake coupon farms",
    "- [Startup credit checker](https://creditable.vc/startup-credit-checker) — compare prior-credit, funding and product requirements, then download a checklist without signing up",
    "- [Expired deals archive](https://aicredits.tech/deals/expired) — closed promotions kept separately with live alternatives",
    "- [Public JSON feed](https://aicredits.tech/api/extension-deals) — free read-only JSON endpoint (no API key or signup needed)",
    "",
    "## Contributing",
    "",
    "Found a new official AI credit, or spotted a dead offer? Read [CONTRIBUTING.md](./CONTRIBUTING.md), [open an issue](../../issues/new?template=submit-offer.md), or submit directly via [aicredits.tech/contact](https://aicredits.tech/contact).",
    "",
  ];

  return sections.filter((block) => block !== null && block !== undefined).join("\n").replace(/\n{3,}/g, "\n\n");
}

async function main() {
  const inputPath = getInputArg(process.argv.slice(2));
  const data = await loadFeed(inputPath);
  const markdown = buildReadme(data);
  fs.writeFileSync(README_PATH, markdown, "utf8");
  console.log(`Wrote README.md (${data.items.length} items)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

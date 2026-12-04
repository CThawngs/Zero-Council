# FEATURE_MAP — Zero Council (Production Architecture Inventory)

Truthful capability and verification inventory for **Zero Council**. Every status below reflects shipped, tested code in `web/src/**` and `tests/*.test.mjs` — zero placeholder mocks or unbuilt marketing claims.

---

## 1. Authentication, RBAC & Multi-Device Persistence

| Capability | Status | Implementation & Verification |
|---|---|---|
| Email/password sign-up & sign-in + Google / Discord OAuth | ✅ Shipped | Supabase Auth (`web/src/lib/supabase/`, `web/src/app/auth/callback/route.ts`, `SignInView.tsx`, `SignUpView.tsx`) |
| Mandatory password setup after first OAuth sign-in | ✅ Shipped | Middleware & `SetPasswordView.tsx` enforce `has_password` claim before workspace actions |
| Role-based access control (`admin` / `user`) + Founder lock | ✅ Shipped | `zc_users` + `FOUNDER_EMAILS` (`web/src/lib/currentUser.ts`, `web/src/lib/store/account.ts`, `tests/admin.test.mjs`) |
| Persistent bots, provider keys, conversations, orders, coupons & grants | ✅ Shipped | Supabase Postgres + Row-Level Security (`web/supabase/migrations/0001`..`0010`) |
| Graceful guest local fallback before sign-in | ✅ Shipped | Scoped client storage (`prototype/chat/storage.ts`, `sidebar-organization.ts`, `tests/storage.test.mjs`) |

---

## 2. Hardened BYOK & Server-Side AI Proxy

| Capability | Status | Implementation & Verification |
|---|---|---|
| 8 locked built-in providers (Anthropic, OpenAI, Google Gemini, Groq, xAI Grok, OpenRouter, NVIDIA NIM, DeepSeek) | ✅ Shipped | Canonical locked base URLs (`web/src/prototype/chat/byok/catalog.ts`, `tests/byok.test.mjs`) |
| Custom OpenAI- & Anthropic-compatible endpoints | ✅ Shipped | `CustomProviderModal.tsx` + `slugifyCustomProvider` (`web/src/lib/store/botValidation.ts`) |
| Live-inference key & model verification before save | ✅ Shipped | `POST /api/providers/verify` & `/api/providers/test` (`web/src/lib/byok/verify.ts`, `tests/byok-verify.test.mjs`) |
| `AES-256-GCM` encryption at rest for stored API keys | ✅ Shipped | `ZC_PROVIDER_KEY_SECRET` (`web/src/lib/security/crypto.ts`, `web/src/lib/store/providerKeys.ts`, `tests/security.test.mjs`) |
| Masked client state (`••••`) + server-proxied chat completions | ✅ Shipped | `POST /api/providers/chat` decrypts server-side per turn; raw keys never re-enter browser DOM or storage |
| SSRF + DNS-rebinding guard, CSRF `Origin` check, sliding-window rate limit | ✅ Shipped | `web/src/lib/security/{ssrf,csrf,rateLimit}.ts` (`tests/security.test.mjs`) |

---

## 3. Solo & Group Council Chat Engine

| Capability | Status | Implementation & Verification |
|---|---|---|
| Custom AI bots (name, system prompt, provider, verified model, color) | ✅ Shipped | `BotWizardView.tsx`, `PersonasView.tsx`, `/api/bots` (`tests/bots-and-conversations.test.mjs`) |
| Group Councils as primary workspace (2–10 advisors capped by plan: Free `3`, Pro `6`, Ultra `10`) | ✅ Shipped | `JoinRoomModal.tsx`, `bot-settings-panel-logic.ts` (`pickLandingTarget` Council-first), automatic lock/unlock on plan downgrade/upgrade (`tests/phase1-launch-hardening.test.mjs`) |
| Auxiliary 1-on-1 quick chats with 1-click upgrade to Council Room | ✅ Shipped | Collapsed-by-default secondary sidebar drawer + `#solo-convene-council-btn` in `ChatRoomHeader.tsx` |
| Independent (`panel`), Debate (`round-robin`), and Chain (`chain`) deliberation modes | ✅ Shipped | `prototype/chat/engine.ts`, `ChatRoomHeader.tsx`, `JoinRoomModal.tsx`, `RoomEditor.tsx` (`tests/chat-modes.test.mjs`, `tests/v2-a2a-chain-and-mentions.test.mjs`) |
| Structured A2A handoffs (`message_agent`), `@mention`, `@all`, `@user` awaiting-reply UX, `stop @bot`, `[SILENT]`, solo-to-council `@PeerBot` quick-start | ✅ Shipped | Structured tool-call routing + toolless fallback recovery + inline handoff badges (`tests/chat-engine.test.mjs`, `tests/group-chat-mentions.test.mjs`, `tests/v2-a2a-chain-and-mentions.test.mjs`) |
| Real cancellation (`AbortController`), per-turn timeout (55s), live `@Bot` active-speaker badge, inline retry cards | ✅ Shipped | `useRoomMessaging.ts` + `ChatTranscriptLog.tsx` + `ChatMessageItem.tsx` (`#chat-turn-error-card`) |
| Room Summary, Inline Workspace Synthesis & 3 Decision Frameworks (Scenario Branches, Six Thinking Hats, live-weighted Decision Matrix) | ✅ Shipped | `FrameworkPanel.tsx`, `BotSettingsPanel.tsx` (`RoomSynthesisTab.tsx`), `lib/deliberation/plan.ts`, `prototype/chat/conclusion/` (`tests/v2-frameworks-matrix-hats.test.mjs`) |

---

## 4. Multimodal Attachments, Web Search & Content Render Panel

| Capability | Status | Implementation & Verification |
|---|---|---|
| Document attachments (`pdf`, `docx`, `xlsx`, `pptx`, `txt`, `md`, `csv`, `tsv`, `json`, `log`) | ✅ Shipped | Zero-dependency browser PDF deflate stream & ZIP+XML text extraction (`prototype/chat/read-file-web.ts`, `tests/read-file-web.test.mjs`) |
| Vision image attachments (`png`, `jpg`, `webp`, `gif`, `heic`) | ✅ Shipped | Client canvas resize ≤1568px & JPEG re-encode (strips EXIF) (`prototype/chat/read-image-web.ts`, `tests/attach-image.test.mjs`) |
| Video keyframe extraction (`mp4`, `webm`, `mov`) | ✅ Shipped | Sampled frame extraction for vision models (`prototype/chat/read-video-web.ts`) |
| SSRF-guarded URL attachment reader | ✅ Shipped | `POST /api/read-link` + `lib/deliberation/read-link.ts` (`tests/read-link.test.mjs`, `tests/read-link-web.test.mjs`) |
| Live web search grounding | ✅ Shipped | Composer globe toggle + `POST /api/web-search` |
| Content Render Panel (Markdown, syntax-highlighted code, collapsible tree graph) | ✅ Shipped | `prototype/chat/content-render.ts` + `components/ContentRenderPanel.tsx` (`tests/content-render.test.mjs`) |
| Sidebar department organization, pinning & JSON export/import | ✅ Shipped | `prototype/sidebar-organization.ts` + `components/Sidebar.tsx` (`tests/sidebar-organization.test.mjs`) |
| Sidebar right-click context menus (groups & bots with direct edit modal), per-bot `+` fresh solo thread & full-pane chat workspace | ✅ Shipped | `components/Sidebar.tsx`, `components/sidebar/SidebarBotsSection.tsx`, `components/PersonasView.tsx`, `components/ChatRoomView.tsx` (`tests/sidebar-context-fullpane.test.mjs`) |

---

## 5. PayOS v2 Billing, Promo Coupons & Admin Console

| Capability | Status | Implementation & Verification |
|---|---|---|
| Single source of truth pricing (`Free 0₫`, `Pro 49,000₫ / $1.99`, `Ultra 99,000₫ / $3.99`) | ✅ Shipped | `web/src/prototype/data/plans.ts` (`tests/phase1-launch-hardening.test.mjs`) |
| One-time 30-day passes (zero recurring auto-charge) + self-serve downgrade/cancel | ✅ Shipped | `POST /api/payos/create-payment`, `POST /api/plan/cancel` |
| Local zero-dependency VietQR SVG rendering (no external QR image leak) | ✅ Shipped | `web/src/lib/qr-svg.ts` + `CheckoutQrModal.tsx` (`tests/qr-svg.test.mjs`) |
| HMAC-SHA256 webhook verification + idempotent `PAID` order finality | ✅ Shipped | `POST /api/payos/webhook` (`web/src/lib/payos/`, `tests/payos.test.mjs`, `tests/orders.test.mjs`) |
| Single-use percentage promo coupons (incl. 100%-off instant grant without PayOS fee) | ✅ Shipped | `zc_coupons` + `zc_coupon_redemptions` (`tests/coupons.test.mjs`) |
| Admin console (`/admin`) for users, roles, manual grants, and coupons | ✅ Shipped | `web/src/app/admin/` + `/api/admin/**` (`tests/admin.test.mjs`) |

---

## 6. UI, Bilingual SEO & Legal Transparency

| Capability | Status | Implementation & Verification |
|---|---|---|
| Full EN / VI localization with 100% key parity & localized runtime errors | ✅ Shipped | `web/src/prototype/i18n/` (`tests/ui-theme-i18n.test.mjs`) |
| Light / Dark editorial theme with WCAG 2.1 AA contrast (≥ 4.5:1) | ✅ Shipped | `web/src/app/globals.css` + `prototype/theme.ts` (`tests/ui-theme-i18n.test.mjs`) |
| Atmospheric Editorial Chamber landing scroll-story (full-bleed soft ambient field, volumetric camera-facing 3D `CouncilOrb`, desktop sticky `#how-it-works` split-story, static mobile & `prefers-reduced-motion` fallbacks) | ✅ Shipped | `OverviewView.tsx`, `CouncilOrb.tsx`, `Reveal.tsx`, `web/src/app/globals.css` (`tests/scroll-story-ui.test.mjs`) |
| Technical SEO (`canonical`, `hreflang`, OpenGraph, JSON-LD `@graph`, `sitemap.xml`, `robots.txt`, `llms.txt`) | ✅ Shipped | `web/src/lib/seo.ts` (`tests/seo.test.mjs`) |
| 7 bilingual legal documents + Sign-up consent gate + Footer Cookie preferences + Self-serve Data Export (`/api/account/export`) & Account Deletion (`/api/account`) | ✅ Shipped | Vietnam (`NĐ 13/2023/NĐ-CP`, `NĐ 52/2013/NĐ-CP`, Consumer Law 2023) & Global (`GDPR`, `CCPA/CPRA`, `EU AI Act Art. 50`) (`LegalView.tsx`, `AccountView.tsx`, `SignUpView.tsx`, `tests/v2-legal-account-compliance.test.mjs`) |

---

## 7. Known Boundaries (Documented By Design)

- **No recurring subscription auto-charge**: Pro and Ultra are one-time 30-day passes settled in VND via PayOS; expired passes automatically revert active bot/council caps to Free without deleting saved bots or history.
- **Attachment size & format guardrails**: Files are capped at `10 MB` and `30,000` extracted characters per document (`MAX_FILE_TEXT`), up to `4` resized images per message. Legacy binary Office files (`.doc`, `.xls`, `.ppt`) and password-encrypted or image-only scanned PDFs report explicit localized guidance rather than failing silently (no server-side OCR).
- **Non-professional-advice boundary**: Zero Council is a structured multi-perspective thinking tool, never a substitute for licensed legal, medical, financial, or tax professionals.

# Zero Council v2.0 — Pure-Chat Multi-Agent Architecture, Spec Alignment, Mobile UX & Global/VN Legal Specification

- **Repository:** `CThawngs/Zero-Council`
- **Worktree Branch:** `refactor/zc-spec-v2` (branched from `origin/main` @ `4f926e8`)
- **Reference Models:** Canonical Zero Council IEEE-830 SRS (`FR01`–`FR18`, `NFR01`–`NFR08`) + OpenMausBot & Grok pure-chat multi-agent collaboration model.

---

## 0. Capability Map & Dependency Order

| Module ID | Responsibility | Depends On |
| :--- | :--- | :--- |
| `m1-engine-a2a` | 3-mode chat orchestration (`panel`/Independent, `round-robin`/Debate, `chain`/Sequential Builds-On), prioritized `@BotName` peer handoffs, multi-target `message_agent`, toolless-provider `@` fallback, structured `ChatMessage.mentioned` tracking, `@user` Needs-Reply state, and live active-speaker telemetry (`onTurnStart`). | — |
| `m2-frameworks` | Full 3-framework structured synthesis per SRS `FR06`/`FR13` (`Scenario Paths`, `Six Thinking Hats`, and `Weighted Decision Matrix` with live interactive 0–5 weight sliders & real-time winner scoring) accessible both inline in the Pure-Chat Inspector Drawer and in Summary/Concluded views. | `m1-engine-a2a` |
| `m3-pure-chat-ux` | OpenMausBot/Grok pure-chat workspace UX & small-screen (`320px`–`414px`) responsive overhaul: sidebar search/filter + `@user` Inbox badge, inline mode switcher, structured handoff badges (`↪ @Bot` / `↪ @user`), 1-tap message quick-replies/reactions (`👍` / `👎` / `↩ @Bot`), active speaker indicator, 16px iOS zoom-safe inputs, ≥44px mobile touch targets, safe-area inset padding, and clean `.pdf` attachment handling. | `m1-engine-a2a`, `m2-frameworks` |
| `m4-legal-monetize` | Vietnam (`NĐ 13/2023` & Personal Data Protection Law, `NĐ 52/2013` & `NĐ 85/2021` E-Commerce, Consumer Protection Law 2023, Electronic Transactions Law 2023) & International (`GDPR`, `CCPA/CPRA`, `EU AI Act Art. 50`) compliance: explicit pre-signup/pre-checkout consent checkboxes, self-serve Account Deletion (`DELETE /api/account`) & Personal Data Export (`GET /api/account/export`), Footer Cookie Preferences re-opener, AI-generated output disclosure badges, configurable `operatorInfo.ts` merchant disclosures, and updated 1:1 EN/VI legal policies. | — |
| `m5-e2e-verify` | Unit/integration test suites (`node --test`), TypeScript strict check, ESLint, production Next.js build, CI smoke check, real browser E2E verification across `320px`, `375px`, `768px`, `1440px` (EN & VI, Light & Dark), PR creation, and CI gate verification. | `m1`..`m4` |

Build order: `m1-engine-a2a` + `m4-legal-monetize` → `m2-frameworks` → `m3-pure-chat-ux` → `m5-e2e-verify`.

---

## 1. Root-Cause Gaps Identified Against Spec & Live Testing

1. **Missing 3rd Communication Mode (`chain` / `Chuỗi` — SRS `FR07`, Table 2.1):**
   - `ChatMode` only supported `'panel' | 'round-robin'`; `JoinRoomModal` and `RoomEditor` omitted `Chain` (`buildsOn`), where each advisor sequentially refines and extends the prior advisor's plan.
2. **Broken `@Bot` & `@user` Visibility and Multi-Bot Queue Priority (`FR08`, `FR09`):**
   - `engine.ts` hardcoded `mentioned: []` on every bot message, causing `RoomSummaryView` handoff logs to be permanently empty and hiding structured `message_agent` targets when a model omitted literal `@Name` in prose.
   - In 3+ bot rooms (`[A, B, C]`), if `A` explicitly handed off to `@C`, `C` remained behind `B` in the queue instead of speaking next.
   - OpenAI-compatible models that returned HTTP 400 on `tools` fell back to toolless completion with zero handoff extraction, stranding `@BotB` replies.
   - Solo chats lacked `@PeerBot` cross-bot mention discovery to spin up or jump into a multi-bot council seamlessly like OpenMausBot.
   - No `@user` "Waiting on you" highlight or Inbox badge existed when a bot tagged `@user` with a blocking question.
3. **Missing 2 of 3 Decision Frameworks in UI (`FR06`, `FR13`, Table 2.2):**
   - `FrameworkPanel.tsx` only rendered `Scenario Paths`, omitting `Six Thinking Hats` (White, Red, Black, Yellow, Green, Blue) and `Decision Matrix` (4 weighted criteria × options with live interactive sliders).
   - Reviewing structured synthesis required leaving the chat view instead of inspecting frameworks side-by-side inside the workspace right panel.
4. **Small-Screen (`320px`–`390px`) Responsive Friction (`NFR08`, `AC-09`):**
   - `#chat-composer` used `text-sm` (`14px`), triggering unwanted viewport zoom on iOS Safari.
   - Mobile composer action buttons were `36×36px` (`2.25rem`) instead of `≥44×44px` touch targets, and stacked banners consumed excessive vertical height on `375×667` / `375×812` phones.
   - Generic `"Council is thinking..."` spinner hid which specific `@Bot` was currently generating.
5. **Legal & Commercial Monetization Gaps (Vietnam + Global):**
   - Passive sign-up notice instead of an explicit, unticked affirmative consent checkbox (`Nghị định 13/2023/NĐ-CP` Art. 11 & `GDPR` Art. 7).
   - No self-serve **Delete Account** or **Export Personal Data** inside Settings → Account (`Nghị định 13/2023/NĐ-CP` Art. 9/16 & `GDPR` Art. 17/20).
   - No 1-click **Cookie Preferences** button in Footer to withdraw/modify consent (`GDPR` / ePrivacy).
   - Missing structured operator/merchant disclosure block (`operatorInfo.ts` for tax code/MSDN, legal representative, address, phone, support email, and MoIT `Đã thông báo Bộ Công Thương` slot under `Nghị định 52/2013/NĐ-CP` & `NĐ 85/2021/NĐ-CP`) and explicit AI-generated content badges (`EU AI Act` Art. 50).

---

## 2. Commands & Quality Gates

- **Install:** `pnpm --dir web install --frozen-lockfile`
- **Unit & Contract Tests:** `node --test --test-timeout=60000 tests/*.test.mjs`
- **Typecheck:** `pnpm --dir web exec tsc --noEmit`
- **Lint:** `pnpm --dir web exec eslint`
- **Production Build:** `pnpm --dir web exec next build`
- **Smoke Gate:** `node ci/smoke.mjs`

---

## 3. Boundaries (Additive & Safe)

- **Always:** Preserve 100% EN/VI dictionary parity (`missingCopyKeys` = `[]`), WCAG 2.1 AA contrast (`≥ 4.5:1`), existing sidebar/full-pane DOM contracts, server-side `plans.ts` pricing authority, AES-256-GCM BYOK encryption, and SSRF/CSRF/rate-limit guards.
- **Never:** Invent fake business registration numbers or fake street addresses (keep unverified operator fields configurable via `NEXT_PUBLIC_OPERATOR_*` with truthful pre-incorporation defaults), push directly to `main`, or weaken existing test assertions.

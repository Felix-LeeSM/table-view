import { $, browser } from "@wdio/globals";
import {
  createRedisConnection,
  openConnection,
  openNewQueryTab,
  runQuery,
  step,
  switchToWorkspaceWindow,
  waitForGridTextAll,
  waitForKvKeyVisible,
  waitForLauncher,
  waitForWorkspaceTextAll,
} from "./_helpers";

const CONNECTION_NAME = "E2E Redis";
const INITIAL_VALUE = "hello";
// KV UX redesign (2026-07-07, #E): value inspection + mutation moved out of the
// left KvSidebar into a right-hand KvKeyDetailPanel tab. aria-label comes from
// `kvKeyDetail.sectionAria` = "{{key}} key detail".
const DETAIL_PANEL_SELECTOR = '[aria-label="tv:string key detail"]';
// Issue #2545: e2e/fixtures/redis/kv/seed.json seeds tv: keys plus keys outside
// that namespace. This one is the witness for the filtered scan below — it
// renders on the unfiltered scan and has to be gone once the `tv:string`
// pattern is applied.
const NON_TV_SEED_KEY = "customer:customer-1";

describe("Redis smoke", () => {
  it("connects, scans keys, opens the detail tab, runs commands, and gates TTL/delete mutations", async () => {
    await step("create Redis connection and open workspace", async () => {
      await waitForLauncher();
      await createRedisConnection(CONNECTION_NAME);
      await openConnection(CONNECTION_NAME);
      // #1113: Safe Mode default is now `warn`, which pauses KvSidebar
      // auto-scan (`autoScanAllowed = safeMode === "off"`). Assert the
      // paused gate, then run the manual "Scan 100 keys" a warn-default
      // user performs to load the bounded key page.
      await waitForWorkspaceTextAll(
        ["Keys", "Safe Mode paused automatic key scan"],
        30000,
        "Redis key browser did not surface the Safe Mode scan-paused gate",
      );
      // Issue #2568: the delete step below removes the seeded `tv:string`, and
      // the seeder runs once per spec — not per retry (mechanism at the
      // filtered-scan comment below) — so a retry inherited the deletion and
      // failed this step's scan assertion instead of re-testing where the
      // first attempt broke. Re-seed the key before that assertion: a plain
      // `SET` of the seeded value is idempotent on a fresh run and heals a
      // retry after a death anywhere in the previous attempt, so the retry
      // re-tests the same journey. No assertion here reads the seed's 3600s
      // TTL that a plain SET clears (e2e/fixtures/redis/kv/seed.json).
      await openNewQueryTab();
      await setCodeMirrorText(`SET tv:string ${INITIAL_VALUE}`);
      await runQuery();
      await waitForWorkspaceTextAll(
        ["1 row affected"],
        15000,
        "Redis SET did not confirm the seeded key re-seed",
      );
      await triggerKvKeyScan();
      await waitForKvKeyVisible(
        "tv:string",
        30000,
        "Redis key browser did not render seeded keys after manual scan",
      );
      // The filtered scan below proves the pattern narrowed the list by
      // asserting this key disappeared. Pin its presence here as well, so a
      // seed that stops creating it turns this step red instead of leaving
      // that assertion true for the wrong reason.
      await waitForKvKeyVisible(
        NON_TV_SEED_KEY,
        30000,
        `Redis key browser did not render ${NON_TV_SEED_KEY} on the unfiltered scan`,
      );
    });

    await step(
      "filtered scan then open the key in the detail tab",
      async () => {
        await setField("Redis key pattern", "tv:string");
        await browser.keys("Enter");
        // Issue #2545: this used to spell the rendered key count out as a
        // literal, and that count is exactly what this spec's own
        // `Confirm Delete` step removes. .github/workflows/e2e-smoke.yml runs
        // the seeder once per spec before `wdio run`, while the
        // `specFileRetries` retry configured in wdio.smoke.conf.ts happens
        // inside that same run, so a retry inherits the deleted key rather
        // than a re-seeded database. Asserting that a seeded key outside the
        // `tv:string` pattern disappeared proves the same narrowing without
        // counting what is left. The empty-state string is in the absent list
        // because it embeds the pattern — `No keys match pattern tv:string.`
        // would otherwise satisfy the `tv:string` needle on an empty list
        // (`src/lib/i18n/locales/workspace.ts#No keys match pattern`). `tv:hash`
        // and `tv:events` (#2595) are the other seeded `tv:` keys
        // (e2e/fixtures/redis/kv/seed.json): a scan pattern widened to `tv:*`
        // keeps them on screen, so their absence is what separates the exact
        // `tv:string` narrowing from a prefix-shaped pattern.
        await waitForWorkspaceTextAll(
          ["tv:string"],
          15000,
          "Redis filtered key scan did not narrow the key list to tv:string",
          [NON_TV_SEED_KEY, "tv:hash", "tv:events", "No keys match pattern"],
        );
        // Selecting a key now opens the right-hand KvKeyDetailPanel tab (the
        // sidebar no longer renders an inline value/mutation surface).
        await clickRedisKey("tv:string");
        await switchToWorkspaceWindow();
        await (await $(DETAIL_PANEL_SELECTOR)).waitForDisplayed({
          timeout: 15000,
        });
        await waitForWorkspaceTextAll(
          ["tv:string", INITIAL_VALUE, "string", "Mutation"],
          15000,
          "KvKeyDetailPanel did not render the seeded string value",
        );
      },
    );

    await step("run a bounded Redis command in the query tab", async () => {
      await openNewQueryTab();
      await setCodeMirrorText("GET tv:string");
      await runQuery();
      await waitForGridTextAll(
        [INITIAL_VALUE],
        15000,
        "Redis GET command did not render the seeded string value",
      );
    });

    // String-overwrite coverage moved to redis-key-detail-panel.spec.ts (the
    // dedicated new-UX spec) to avoid duplication. TTL + delete stay here
    // because that spec does not cover them.
    await step("guard and apply a TTL update from the detail tab", async () => {
      // Re-open the detail tab: the query tab above is now the active editor,
      // so re-select the key to bring the panel back into the main area.
      await clickRedisKey("tv:string");
      await switchToWorkspaceWindow();
      await (await $(DETAIL_PANEL_SELECTOR)).waitForDisplayed({
        timeout: 15000,
      });
      await setField("Expire seconds", "120");
      await clickButton("Preview expire");
      await waitForWorkspaceTextAll(
        ["Preview: expire tv:string after 120s."],
        10000,
        "Redis expire preview did not appear",
      );
      await clickButton("Confirm Expire");
      // The detail panel and the query editor share the main-area tab slot, so
      // opening the panel above replaced the earlier query tab. Open a fresh
      // query tab to verify the applied TTL through a bounded command.
      await openNewQueryTab();
      await setCodeMirrorText("TTL tv:string");
      await runQuery();
      await waitForRedisTtlCommandResult(30000);
    });

    await step("require exact key confirmation before delete", async () => {
      // TTL step ran a query, so re-select the key to restore the detail tab.
      await clickRedisKey("tv:string");
      await switchToWorkspaceWindow();
      await (await $(DETAIL_PANEL_SELECTOR)).waitForDisplayed({
        timeout: 15000,
      });

      await setField("Delete confirm key", "wrong");
      await clickButton("Preview delete");
      await waitForWorkspaceTextAll(
        ["Type the exact key before previewing delete."],
        10000,
        "Redis delete exact-key guard did not appear",
      );

      await setField("Delete confirm key", "tv:string");
      await clickButton("Preview delete");
      await waitForWorkspaceTextAll(
        ["Preview: delete tv:string."],
        10000,
        "Redis delete preview did not appear",
      );
      await clickButton("Confirm Delete");
      // The panel reloads its own value after a mutation → "(missing)". The
      // sidebar list is NOT auto-rescanned in the new UX (separate columns),
      // so assert the panel first, then run a manual re-scan to confirm the
      // key is gone from the sidebar.
      await waitForWorkspaceTextAll(
        ["missing"],
        15000,
        "KvKeyDetailPanel did not reflect the deleted key as missing",
      );
      await triggerKvKeyScan();
      await waitForWorkspaceTextAll(
        ["0 keys", "No keys match pattern tv:string."],
        15000,
        "Manual re-scan did not show the deleted key removed from the sidebar",
      );
    });

    // Issue #2568: re-create the key the delete step removed so a passing run
    // leaves the seeded shape in the shared fixture DB. The re-seed before
    // this spec's first existence assertion is what heals a retry (the seeder
    // itself runs once per spec — mechanism at the filtered-scan comment
    // above — not per retry); this end-of-spec restore only keeps the key
    // present after a green run. Plain `SET`, no `EX`: a re-armed TTL could
    // expire under a delayed retry, and no assertion here reads the seed's
    // 3600s TTL (e2e/fixtures/redis/kv/seed.json).
    await step("restore the seeded key the delete step removed", async () => {
      await openNewQueryTab();
      await setCodeMirrorText(`SET tv:string ${INITIAL_VALUE}`);
      await runQuery();
      await waitForWorkspaceTextAll(
        ["1 row affected"],
        15000,
        "Redis SET did not confirm the seeded key restore",
      );
    });
  });
});

async function triggerKvKeyScan() {
  const scanButton = await $("button=Scan 100 keys");
  await scanButton.waitForEnabled({ timeout: 15000 });
  await scanButton.click();
}

async function clickRedisKey(key: string) {
  await waitForKvKeyVisible(key, 15000, `${key} Redis key did not appear`);
  await browser.execute((label) => {
    const item = Array.from(
      document.querySelectorAll<HTMLElement>('[role="treeitem"]'),
    ).find(
      (candidate) =>
        candidate.offsetParent !== null &&
        (candidate.textContent ?? "").includes(label),
    );
    if (!item) throw new Error(`${label} Redis key did not appear`);
    item.click();
  }, key);
}

async function setCodeMirrorText(text: string) {
  await browser.waitUntil(
    async () =>
      await browser.execute((nextText) => {
        type CodeMirrorView = {
          state: { doc: { length: number; toString(): string } };
          focus(): void;
          dispatch(update: {
            changes: { from: number; to: number; insert: string };
          }): void;
        };
        type CodeMirrorContent = HTMLElement & {
          cmTile?: { root?: { view?: CodeMirrorView } };
        };

        const content = Array.from(
          document.querySelectorAll<CodeMirrorContent>(".cm-content"),
        ).find((element) => {
          const rect = element.getBoundingClientRect();
          const style = window.getComputedStyle(element);
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== "none" &&
            style.visibility !== "hidden"
          );
        });
        const view = content?.cmTile?.root?.view;
        if (!view) return false;
        const current = view.state.doc.toString();
        view.focus();
        if (current !== nextText) {
          view.dispatch({
            changes: { from: 0, to: current.length, insert: nextText },
          });
        }
        return view.state.doc.toString() === nextText;
      }, text),
    {
      timeout: 5000,
      timeoutMsg: "Redis command editor did not accept direct input",
    },
  );
}

async function setField(label: string, value: string) {
  const field = await $(`[aria-label="${label}"]`);
  await field.waitForDisplayed({ timeout: 10000 });
  await field.clearValue();
  await field.setValue(value);
}

async function clickButton(label: string) {
  const button = await $(`button=${label}`);
  await button.waitForDisplayed({ timeout: 10000 });
  await button.click();
}

async function waitForRedisTtlCommandResult(timeout: number) {
  await browser.waitUntil(
    async () => {
      for (const handle of await browser.getWindowHandles()) {
        try {
          await browser.switchToWindow(handle);
          const hasTtlResult = await browser.execute(() => {
            if (!document.querySelector('[aria-label="Back to connections"]')) {
              return false;
            }
            const grid = document.querySelector('[role="grid"]');
            if (!grid) return false;
            return Array.from(
              grid.querySelectorAll<HTMLElement>('[role="row"]'),
            ).some((row) => {
              const cells = Array.from(
                row.querySelectorAll<HTMLElement>('[role="gridcell"]'),
              ).map((cell) => (cell.textContent ?? "").trim());
              return (
                cells.includes("tv:string") &&
                cells.includes("expires") &&
                cells.some((cell) => /^(1[01][0-9]|120)$/.test(cell))
              );
            });
          });
          if (hasTtlResult) return true;
        } catch {
          // Closed Tauri windows can leave stale handles during smoke cleanup.
        }
      }
      return false;
    },
    {
      timeout,
      timeoutMsg: "Redis expire mutation did not return TTL command evidence",
    },
  );
}

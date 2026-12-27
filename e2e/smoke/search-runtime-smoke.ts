import { browser, expect } from "@wdio/globals";
import {
  openConnection,
  openNewQueryTab,
  runQuery,
  searchSmokePassword,
  searchSmokeUser,
  step,
  waitForLauncher,
  waitForWorkspaceTextAll,
} from "./_helpers";

type PublicConnection = {
  id: string;
  name: string;
};

type SearchDestructiveOperationPlan = {
  operation: "deleteByQuery";
  target: string;
  previewOnly: boolean;
  requiresConfirmation: boolean;
  warnings: string[];
  estimatedDocumentCount?: number;
};

type SearchDeleteByQueryResult = {
  target: string;
  tookMs: number;
  timedOut: boolean;
  total: number;
  deleted: number;
  versionConflicts: number;
  batches: number;
  failures: unknown[];
};

type SearchDbType = "elasticsearch" | "opensearch";

type SearchProbeConfig = {
  id: string;
  name: string;
  dbType: SearchDbType;
  host: string;
  port: number;
  user: string;
  database: string;
  readOnly: boolean;
  groupId: string | null;
  color: string | null;
  connectionTimeout: number;
  keepAliveInterval: number | null;
  environment: string;
  hasPassword: boolean;
  paradigm: "search";
  authSource: null;
  replicaSet: null;
  // #1649 (ADR 0058) — the wire carries the uniform posture, not the legacy
  // `tlsEnabled` boolean. `tsconfig.json` only includes `src`, so nothing
  // typechecks this payload against the backend struct; keeping the field name
  // in step with `ConnectionConfigPublic` is manual.
  sslMode: "disable" | "prefer" | "require" | "verify-ca" | "verify-full";
};

type SearchRuntimeSmokeOptions = {
  productLabel: "Elasticsearch" | "OpenSearch";
  connectionName: string;
  index: string;
  createConnection(name: string): Promise<void>;
};

export function runSearchRuntimeSmoke(options: SearchRuntimeSmokeOptions) {
  const { productLabel, connectionName, index, createConnection } = options;
  const dbType: SearchDbType =
    productLabel === "Elasticsearch" ? "elasticsearch" : "opensearch";

  describe(`${productLabel} smoke`, () => {
    it("connects, browses catalog, renders Search hits, and plans delete-by-query safely", async () => {
      await step(
        `probe live ${productLabel} connect/auth/TLS contract`,
        async () => {
          await waitForLauncher();
          const baseConfig = makeSearchProbeConfig(dbType, productLabel);
          const probePassword = searchProbePassword(dbType);
          expect(baseConfig.user).not.toBe("");
          expect(probePassword).not.toBe("");

          const result = await invokeTauri<string>("test_connection", {
            req: {
              config: baseConfig,
              password: probePassword,
              existing_id: null,
            },
          });
          expect(result).toBe("Connection successful");

          await expectTauriCommandError(
            "test_connection",
            {
              req: {
                config: baseConfig,
                password: wrongSearchProbePassword(dbType),
                existing_id: null,
              },
            },
            [
              "Search authentication error",
              `${productLabel} authentication failed`,
              "401",
              "root probe",
            ],
          );

          const authenticatedRetry = await invokeTauri<string>(
            "test_connection",
            {
              req: {
                config: baseConfig,
                password: probePassword,
                existing_id: null,
              },
            },
          );
          expect(authenticatedRetry).toBe("Connection successful");

          await expectTauriCommandError(
            "test_connection",
            {
              req: {
                config: { ...baseConfig, sslMode: "verify-full" },
                password: probePassword,
                existing_id: null,
              },
            },
            [productLabel, "TLS error", "root probe"],
          );

          const oppositeDbType: SearchDbType =
            dbType === "elasticsearch" ? "opensearch" : "elasticsearch";
          await expectTauriCommandError(
            "test_connection",
            {
              req: {
                config: {
                  ...baseConfig,
                  id: `e2e-${oppositeDbType}-mismatch-probe`,
                  name: `E2E ${oppositeDbType} mismatch probe`,
                  dbType: oppositeDbType,
                },
                password: probePassword,
                existing_id: null,
              },
            },
            [
              `Expected ${oppositeDbType === "elasticsearch" ? "Elasticsearch" : "OpenSearch"} endpoint`,
              `detected ${productLabel}`,
            ],
          );
        },
      );

      await step(
        `create ${productLabel} connection and open workspace`,
        async () => {
          await createConnection(connectionName);
          await openConnection(connectionName);
          await waitForWorkspaceTextAll(
            ["Search catalog", index, "search-native"],
            30000,
            `${productLabel} catalog did not render the seeded index`,
          );
        },
      );

      await step("open the seeded index detail shell", async () => {
        await clickTreeItem(index);
        await waitForWorkspaceTextAll(
          [index, "Overview", "Mapping", "Samples"],
          15000,
          `${productLabel} index detail shell did not render`,
        );
      });

      await step("verify selected index metadata tabs", async () => {
        await clickDetailTab("Mapping");
        await waitForWorkspaceTextAll(
          ["@timestamp", "message", "status", "aggregatable"],
          15000,
          `${productLabel} mapping metadata did not render`,
        );

        await clickDetailTab("Settings");
        await waitForWorkspaceTextAll(
          ["Settings JSON", "number_of_shards"],
          15000,
          `${productLabel} settings metadata did not render`,
        );

        await clickDetailTab("Field stats");
        await waitForWorkspaceTextAll(
          ["@timestamp", "message", "keyword"],
          15000,
          `${productLabel} field stats metadata did not render`,
        );
      });

      await step("run bounded Search DSL and render hits/aggs", async () => {
        await openNewQueryTab();
        await setCodeMirrorText(
          JSON.stringify(
            {
              index,
              body: {
                query: { match: { message: "fixture" } },
                aggs: {
                  by_status: { terms: { field: "status.keyword", size: 10 } },
                },
              },
              size: 10,
              trackTotalHits: true,
            },
            null,
            2,
          ),
        );
        await runQuery();
        // Issue #2545: this used to assert the rendered hit count as a literal
        // and to name the message of `doc-2` — the seeded document whose
        // `status` is `error`, which the delete-by-query step at the end of
        // this spec removes.
        // .github/workflows/e2e-smoke.yml runs the seeder once per spec before
        // `wdio run`, while the `specFileRetries` retry configured in
        // wdio.smoke.conf.ts happens inside that same run, so an attempt that
        // died in or after the delete left the index one document short and the
        // retry failed here instead of where it actually broke. `fixture log`
        // is `doc-1`, which no step in this spec deletes, and the absent needle
        // rules out the empty-hit state
        // (`src/lib/i18n/locales/search.ts#noHits`) so the assertion cannot
        // pass on a result view that rendered no hits at all. The aggregation
        // needle is `doc_count` (#2595), not the aggregation name: the name
        // also sits in the query JSON above, and a body-substring needle
        // satisfied by the editor text proves nothing about the render.
        // `doc_count` is spelled only by a rendered bucket row
        // (`src/components/search/SearchResultView.tsx#doc_count {bucket.docCount}`),
        // so it holds only when an aggregation actually rendered.
        await waitForWorkspaceTextAll(
          ["fixture log", "doc_count"],
          30000,
          `${productLabel} SearchResultView did not render hits and aggregations`,
          ["No Search hits"],
        );
      });

      // #2198 — the bounded validator accepts a `profile` boolean, so the payload
      // the cluster answers with has to reach the result view. The assertions name
      // keys from the response body rather than the panel label, which is
      // translated: `time_in_nanos` and `breakdown` come straight from the cluster
      // and are the same on Elasticsearch and OpenSearch. A recorded copy of this
      // payload lives in `tests/fixtures/search-profile-response.json`.
      await step("render the live _search profile payload", async () => {
        await setCodeMirrorText(
          JSON.stringify(
            {
              index,
              body: {
                query: { match: { message: "fixture" } },
                profile: true,
              },
            },
            null,
            2,
          ),
        );
        await runQuery();
        await waitForWorkspaceTextAll(
          ["time_in_nanos", "breakdown"],
          30000,
          `${productLabel} live _search profile payload did not render`,
        );
      });

      await step(
        "surface bounded Search DSL errors in the result view",
        async () => {
          await setCodeMirrorText(
            JSON.stringify(
              {
                index,
                body: {
                  query: { match_all: {} },
                  script_fields: { doubled: { script: "1 * 2" } },
                },
              },
              null,
              2,
            ),
          );
          await runQuery();
          await waitForWorkspaceTextAll(
            ["Search query failed", "script_fields"],
            30000,
            `${productLabel} unsupported Search DSL feature did not surface in the UI`,
          );
        },
      );

      await step(
        "plan delete-by-query through the active Tauri connection",
        async () => {
          const connection = await findConnectionByName(connectionName);
          const plan = await invokeTauri<SearchDestructiveOperationPlan>(
            "plan_search_delete_by_query",
            {
              connectionId: connection.id,
              request: {
                indexPattern: index,
                body: { query: { term: { "status.keyword": "error" } } },
                previewOnly: true,
                safety: {
                  acknowledgedRisk: false,
                  allowWildcard: false,
                  expectedTarget: index,
                },
              },
            },
          );

          expect(plan.operation).toBe("deleteByQuery");
          expect(plan.target).toBe(index);
          expect(plan.previewOnly).toBe(true);
          expect(plan.requiresConfirmation).toBe(true);
          expect(plan.estimatedDocumentCount).toBe(1);
          expect(plan.warnings.join(" ")).toContain("cannot be undone");
        },
      );

      await step(
        "execute the live delete-by-query and confirm the match is removed",
        async () => {
          const connection = await findConnectionByName(connectionName);
          const request = {
            indexPattern: index,
            body: { query: { term: { "status.keyword": "error" } } },
            previewOnly: false,
            safety: {
              acknowledgedRisk: true,
              allowWildcard: false,
              expectedTarget: index,
            },
          };
          const result = await invokeTauri<SearchDeleteByQueryResult>(
            "execute_search_delete_by_query",
            {
              connectionId: connection.id,
              request,
              safetyConfirmed: true,
            },
          );

          expect(result.target).toBe(index);
          expect(result.deleted).toBe(1);
          expect(result.failures).toHaveLength(0);

          // Re-plan (refresh=true made the delete visible) — the estimate is
          // now 0, proving the documents were actually removed.
          const afterPlan = await invokeTauri<SearchDestructiveOperationPlan>(
            "plan_search_delete_by_query",
            {
              connectionId: connection.id,
              request: { ...request, previewOnly: true },
            },
          );
          expect(afterPlan.estimatedDocumentCount).toBe(0);
        },
      );
    });
  });
}

function makeSearchProbeConfig(
  dbType: SearchDbType,
  productLabel: "Elasticsearch" | "OpenSearch",
): SearchProbeConfig {
  return {
    id: `e2e-${dbType}-live-probe`,
    name: `E2E ${productLabel} live probe`,
    dbType,
    host: searchProbeHost(dbType),
    port: searchProbePort(dbType),
    user: searchProbeUser(dbType),
    database: "",
    readOnly: false,
    groupId: null,
    color: null,
    connectionTimeout: 10,
    keepAliveInterval: null,
    environment: "testing",
    hasPassword: Boolean(searchProbePassword(dbType)),
    paradigm: "search",
    authSource: null,
    replicaSet: null,
    sslMode: "prefer",
  };
}

function searchProbeHost(dbType: SearchDbType): string {
  if (dbType === "elasticsearch") {
    return (
      process.env.E2E_ELASTICSEARCH_HOST ??
      process.env.ELASTICSEARCH_HOST ??
      "localhost"
    );
  }
  return (
    process.env.E2E_OPENSEARCH_HOST ??
    process.env.OPENSEARCH_HOST ??
    "localhost"
  );
}

function searchProbePort(dbType: SearchDbType): number {
  const raw =
    dbType === "elasticsearch"
      ? (process.env.E2E_ELASTICSEARCH_PORT ??
        process.env.ELASTICSEARCH_PORT ??
        "19200")
      : (process.env.E2E_OPENSEARCH_PORT ??
        process.env.OPENSEARCH_PORT ??
        "29200");
  return Number.parseInt(raw, 10);
}

function searchProbeUser(dbType: SearchDbType): string {
  return searchSmokeUser(dbType);
}

function searchProbePassword(dbType: SearchDbType): string {
  return searchSmokePassword(dbType);
}

function wrongSearchProbePassword(dbType: SearchDbType): string {
  return `${searchProbePassword(dbType)}-wrong`;
}

async function findConnectionByName(name: string): Promise<PublicConnection> {
  const connections = await invokeTauri<PublicConnection[]>("list_connections");
  const connection = connections.find((item) => item.name === name);
  if (!connection) {
    throw new Error(`${name} connection was not persisted`);
  }
  return connection;
}

async function clickTreeItem(label: string) {
  await browser.waitUntil(
    async () =>
      await browser.execute((text) => {
        return Array.from(
          document.querySelectorAll<HTMLElement>('[role="treeitem"]'),
        ).some(
          (item) =>
            item.offsetParent !== null &&
            (item.textContent ?? "").includes(text),
        );
      }, label),
    {
      timeout: 15000,
      timeoutMsg: `${label} tree item did not appear`,
    },
  );
  await browser.execute((text) => {
    const item = Array.from(
      document.querySelectorAll<HTMLElement>('[role="treeitem"]'),
    ).find(
      (candidate) =>
        candidate.offsetParent !== null &&
        (candidate.textContent ?? "").includes(text),
    );
    if (!item) throw new Error(`${text} tree item did not appear`);
    item.click();
  }, label);
}

async function clickDetailTab(label: string) {
  await browser.waitUntil(
    async () =>
      await browser.execute((text) => {
        return Array.from(
          document.querySelectorAll<HTMLElement>('[role="tab"], button'),
        ).some(
          (item) =>
            item.offsetParent !== null &&
            (item.textContent ?? "").trim().includes(text),
        );
      }, label),
    {
      timeout: 15000,
      timeoutMsg: `${label} detail tab did not appear`,
    },
  );
  await browser.execute((text) => {
    const item = Array.from(
      document.querySelectorAll<HTMLElement>('[role="tab"], button'),
    ).find(
      (candidate) =>
        candidate.offsetParent !== null &&
        (candidate.textContent ?? "").trim().includes(text),
    );
    if (!item) throw new Error(`${text} detail tab did not appear`);
    item.click();
  }, label);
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
      timeoutMsg: "Search query editor did not accept direct input",
    },
  );
}

async function expectTauriCommandError(
  command: string,
  args: Record<string, unknown>,
  expectedParts: string[],
): Promise<void> {
  let message = "";
  try {
    await invokeTauri<unknown>(command, args);
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }

  expect(message).not.toBe("");
  for (const part of expectedParts) {
    expect(message).toContain(part);
  }
}

async function invokeTauri<T>(
  command: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const result = (await browser.executeAsync(
    (cmd, payload, done) => {
      const invoke = (
        window as unknown as {
          __TAURI_INTERNALS__?: {
            invoke?: (
              command: string,
              args?: Record<string, unknown>,
            ) => Promise<T>;
          };
        }
      ).__TAURI_INTERNALS__?.invoke;
      if (!invoke) {
        done({
          ok: false,
          error: "Tauri invoke bridge is not available in this window.",
        });
        return;
      }
      invoke(cmd, payload)
        .then((data) => done({ ok: true, data }))
        .catch((error) =>
          done({
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          }),
        );
    },
    command,
    args,
  )) as { ok: true; data: T } | { ok: false; error: string };

  if (result.ok) return result.data;
  throw new Error(result.error);
}

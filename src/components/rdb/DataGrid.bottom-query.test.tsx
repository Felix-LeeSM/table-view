// DataGrid bottom executed-query strip syntax highlighting.
// Date: 2026-05-07.
// Reason: user report — a query like `SELECT * FROM
// "public"."brief_news_tasks" LIMIT 300 OFFSET 0` rendered in the bottom (2026-05-07)
// strip as a plain `<code>` with no colour at all. The `<SqlSyntax>`
// component already exists (the CreateTableDialog inline preview uses it).
// Swapping one element applies keyword colour (SELECT/FROM/LIMIT/OFFSET) and
// classifies `"public"` and `"brief_news_tasks"` as identifiers (not mistaken
// for strings).
//
// This test checks (a) that the bottom strip really carries the token span
// structure SqlSyntax emits, (b) that the keyword colour class applies to
// SELECT, FROM, LIMIT and OFFSET alike, and (c) that a PG double-quoted
// identifier is classified as `text-foreground` (identifier) rather than
// `text-syntax-string` (the `ch === '"'` branch in
// `src/lib/sql/sqlTokenize.ts`).

import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setupTauriMock } from "@/test-utils/tauriMock";
import type { SortInfo, TableData } from "@/types/schema";
import {
  MOCK_DATA,
  mockAddTab,
  mockExecuteQuery,
  mockExecuteQueryBatch,
  mockPromoteTab,
  mockQueryTableData,
  mockSetTabDirty,
  mockUpdateTabSorts,
  renderDataGrid,
  resetDataGridMocks,
} from "./__tests__/dataGridTestHelpers";

// Mock FilterBar — test DataGrid in isolation
vi.mock("./FilterBar", () => ({
  default: () => <div data-testid="filter-bar">FilterBar</div>,
}));

vi.mock("@stores/schemaStore", () => ({
  useSchemaStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      queryTableData: mockQueryTableData,
      executeQuery: mockExecuteQuery,
      executeQueryBatch: mockExecuteQueryBatch,
    }),
}));
beforeEach(() => {
  setupTauriMock({
    get queryTableData() {
      return mockQueryTableData;
    },
    get executeQuery() {
      return mockExecuteQuery;
    },
    get executeQueryBatch() {
      return mockExecuteQueryBatch;
    },
  });
});

interface MockTabShape {
  id: string;
  type: "table";
  sorts?: SortInfo[];
}
const mockTabStoreState: {
  tabs: MockTabShape[];
  activeTabId: string | null;
} = {
  tabs: [{ id: "tab-1", type: "table" }],
  activeTabId: "tab-1",
};
const subscribers = new Set<() => void>();
function notify() {
  subscribers.forEach((fn) => {
    fn();
  });
}
mockUpdateTabSorts.mockImplementation((tabId: string, next: SortInfo[]) => {
  const tab = mockTabStoreState.tabs.find((t) => t.id === tabId);
  if (tab) tab.sorts = next;
  notify();
});
function resetMockTabStore() {
  mockTabStoreState.tabs = [{ id: "tab-1", type: "table" }];
  mockTabStoreState.activeTabId = "tab-1";
  mockUpdateTabSorts.mockClear();
  subscribers.clear();
}
function mockWorkspaceView() {
  return {
    workspaces: {
      conn1: {
        db1: {
          tabs: mockTabStoreState.tabs,
          activeTabId: mockTabStoreState.activeTabId,
          closedTabHistory: [],
          dirtyTabIds: [],
          sidebar: { selectedNode: null, expanded: [], scrollTop: 0 },
        },
      },
    },
    addTab: mockAddTab,
    promoteTab: mockPromoteTab,
    updateTabSorts: mockUpdateTabSorts,
    setTabDirty: mockSetTabDirty,
  };
}
vi.mock("@stores/workspaceStore", async () => {
  const React = await import("react");
  return {
    useActiveTabId: () => mockTabStoreState.activeTabId,
    useCurrentWorkspaceKey: () => ({ connId: "conn1", db: "db1" }),
    useWorkspaceStore: Object.assign(
      (selector: (state: Record<string, unknown>) => unknown) => {
        const [, forceRerender] = React.useReducer((n: number) => n + 1, 0);
        React.useEffect(() => {
          const fn = () => forceRerender();
          subscribers.add(fn);
          return () => {
            subscribers.delete(fn);
          };
        }, []);
        return selector(mockWorkspaceView());
      },
      {
        getState: () => mockWorkspaceView(),
      },
    ),
  };
});

// Mirror the user-reported query shape verbatim so the test pins down the
// exact PG-double-quoted identifier surface that triggered the bug report.
const USER_REPRO_DATA: TableData = {
  ...MOCK_DATA,
  executed_query:
    'SELECT * FROM "public"."brief_news_tasks" LIMIT 300 OFFSET 0',
};

describe("DataGrid — bottom executed-query strip (Sprint 233)", () => {
  beforeEach(() => {
    resetDataGridMocks();
    resetMockTabStore();
    mockQueryTableData.mockResolvedValue({ ...USER_REPRO_DATA });
  });

  // AC-233-04 (a) — the strip is no longer an unhighlighted `<code>`.
  // SqlSyntax wraps the SQL in a parent that contains one `<span>` per token.
  // Assert both the parent shape (font-mono root) and at least one keyword
  // span. That parent is a `<code>` again as of #2432, now carrying the token
  // spans: the element is what keeps the executed SQL selectable once
  // selection is off by default, so the tag is asserted rather than ignored.
  it("renders the executed query through SqlSyntax with keyword token spans (AC-233-04)", async () => {
    renderDataGrid();
    await screen.findByText("3 rows");
    const region = screen.getByRole("region", { name: /SQL query/i });

    // The font-mono root is the SqlSyntax component's outer element.
    const root = region.querySelector("code.font-mono");
    expect(root).not.toBeNull();

    // At least one keyword span exists (SELECT, at minimum).
    const keywordSpans = region.querySelectorAll(".text-syntax-keyword");
    expect(keywordSpans.length).toBeGreaterThan(0);
  });

  // AC-233-04 (b) — every reserved word in the user-reported query carries
  // the keyword color class. SELECT / FROM / LIMIT / OFFSET each appear
  // exactly once and each is wrapped in a `.text-syntax-keyword` span.
  it("colorizes SELECT, FROM, LIMIT, OFFSET as keywords (AC-233-04)", async () => {
    renderDataGrid();
    await screen.findByText("3 rows");
    const region = screen.getByRole("region", { name: /SQL query/i });

    const keywordTexts = Array.from(
      region.querySelectorAll(".text-syntax-keyword"),
    ).map((el) => el.textContent);
    expect(keywordTexts).toContain("SELECT");
    expect(keywordTexts).toContain("FROM");
    expect(keywordTexts).toContain("LIMIT");
    expect(keywordTexts).toContain("OFFSET");
  });

  // AC-233-04 (c) — `"public"` and `"brief_news_tasks"` are PG double-quoted
  // identifiers, NOT string literals. The identifier branch
  // (`src/lib/sql/sqlTokenize.ts#kind: "identifier", text: sql.slice(i, j)`)
  // distinguishes by quote char (`"` → identifier, `'` → string). The rendered
  // DOM must therefore mark them with the identifier class (`text-foreground`),
  // not the string class (`text-syntax-string`).
  it("classifies PG double-quoted identifiers as identifiers, not strings (AC-233-04)", async () => {
    renderDataGrid();
    await screen.findByText("3 rows");
    const region = screen.getByRole("region", { name: /SQL query/i });

    // Collect all text-syntax-string spans — none should contain the
    // double-quoted identifier text. (If the tokenizer regressed to treat
    // `"..."` as a string, this assertion would fail loudly.)
    const stringTexts = Array.from(
      region.querySelectorAll(".text-syntax-string"),
    ).map((el) => el.textContent);
    expect(stringTexts).not.toContain('"public"');
    expect(stringTexts).not.toContain('"brief_news_tasks"');

    // Conversely, the quoted identifiers must each appear inside a
    // `.text-foreground` span (the identifier color class).
    const identifierTexts = Array.from(
      region.querySelectorAll(".text-foreground"),
    ).map((el) => el.textContent);
    expect(identifierTexts).toContain('"public"');
    expect(identifierTexts).toContain('"brief_news_tasks"');
  });

  // AC-233-04 (d) — number literals (300, 0) get the number color class.
  // Guards the LIMIT / OFFSET argument coloring so the user can scan the
  // pagination bounds at a glance.
  it("colorizes LIMIT / OFFSET numeric arguments as numbers (AC-233-04)", async () => {
    renderDataGrid();
    await screen.findByText("3 rows");
    const region = screen.getByRole("region", { name: /SQL query/i });

    const numberTexts = Array.from(
      region.querySelectorAll(".text-syntax-number"),
    ).map((el) => el.textContent);
    expect(numberTexts).toContain("300");
    expect(numberTexts).toContain("0");
  });
});

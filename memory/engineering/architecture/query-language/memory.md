---
title: Query Language Architecture
type: Architecture
description: QUERY_LANGUAGE_REGISTRY, Rust/WASM 파서·자동완성·Safe Mode 소유권, 방언별 문장 분리·분류 규칙을 정의합니다.
tags: [layer:L2, topic:query-language]
updated: 2026-11-19
surface: src/types/queryLanguage.ts, src/lib/sql/**, src/lib/mongo/**, src-tauri/*-parser-core/**
task: query-language, parser, completion, safe-mode
keywords: QUERY_LANGUAGE_REGISTRY, queryLanguage.ts, mongosh, redis-command, search-dsl, Rust/WASM language core, Safe Mode, splitSqlStatements, split_statements, SqlDialect, backslashEscapes, hashComments, analyzeStatement, completion, CodeMirror
---

# Query Language Architecture

언어 소유권의 SOT는 `src/types/queryLanguage.ts`의 `QUERY_LANGUAGE_REGISTRY`입니다. `capabilities.connection.test`가 true인 활성 프로필 언어는 active owner를 가져야 하며, deferred 언어(`cql`, `partiql`, `cypher`, `gql`, `gremlin`, `vector-query`, `stream-command`)는 placeholder로만 둡니다.

## 소유권

- **`sql` / `mongosh`**: hot path 파서·자동완성·Safe Mode의 SOT는 Rust/WASM language core이며, TypeScript fallback은 호환·로딩용입니다. 임의 MongoDB JS 실행은 금지하고 화이트리스트 `db...` 표현식만 typed IPC로 dispatch합니다.
- **`redis-command`**: 백엔드 allowlist 파서/dispatch는 `src-tauri/table-view-core/src/db/redis/command_parser.rs`·`command.rs`, 자동완성 어휘 SOT는 `src-tauri/redis-command-core`(WASM 산출물 `src/lib/redis/wasm/`), drift guard는 `src-tauri/table-view-core/src/db/redis/tests.rs`가 소유합니다.
- **`search-dsl`**: 백엔드 검증/dispatch는 `src-tauri/table-view-core/src/db/search_dsl.rs`·`search_live_query.rs`가 소유하고, TS는 catalog/mapping 기반 에디터 보조만 담당합니다.

## SQL 문장 분리 · Safe Mode 불변식

- 배치 분할에는 `.split(";")`을 쓰지 않고 `splitSqlStatements`(리터럴·주석 인식)로 분할한 뒤 구문별 `analyzeStatement`를 호출합니다.
- **방언 전달 필수**(#2554, #2581): 문장 분리기(`splitSqlStatements`, Rust `split_statements`)와 분류기(`analyzeStatement`) 모두에 연결 방언(`SqlDialect`)을 함께 넘깁니다. MySQL·MariaDB의 `backslashEscapes`·`hashComments`·Oracle의 `oracleQuotes` 규칙이 두 단계에서 어긋나면 안전 등급이 갈립니다.

## 자동완성 경계

- hot path는 IPC를 타지 않으며, 배경 catalog fetch 결과를 `text`·cursor·dialect·serverVersion·capability·normalized catalog slice와 함께 WASM core로 넘겨 CodeMirror `Completion[]`을 생성합니다.
- 내장 어휘는 Rust/WASM core가, 확장 어휘는 detected capability pack이 활성화합니다.
- Shell/meta command는 SQL grammar에 섞지 않습니다.

## 관련

- 제품 지원 경계(L3): [docs/product/query-language-support.md](../../../../docs/product/query-language-support.md) · [ADR 0045](../../../../docs/decisions/0045-language-completion-profile-wasm-boundary/memory.md)
- L2: [data-source](../data-source/memory.md)

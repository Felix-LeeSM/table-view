---
type: reference
description: H4 RDBMS intelligence(스키마 캐시·ERD·의존성·마이그레이션 영향·스키마 비교) 스모크 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# H4 RDBMS Intelligence Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵은 [h4.md](/docs/roadmap/h4.md), 제한사항은 [known-limitations.md](/docs/product/known-limitations.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| Schema metadata cache | `src/stores/schemaStore.ts`, `src/stores/schemaStore.{tableMetadataCache,clearForConnection}.test.ts` | schemas/tables/views/functions/postgresExtensions/tableColumnsCache/tableIndexesCache/tableConstraintsCache/triggers 를 소유합니다. |
| Production ERD graph input | `src/components/schema/SchemaErdPanel.{tsx,test.tsx}`, `src/lib/schemaGraphSnapshot.{ts,test.ts}` | 스키마 캐시와 명시적 인덱스·제약을 사용하며 `ColumnInfo` PK/FK/CHECK 는 합성 폴백으로 유지합니다. |
| Reusable `SchemaGraph` | `src/lib/schemaGraph{,Relationships}.{ts,test.ts}` | RDB 카탈로그·FK 시맨틱 전용 재사용 계층입니다. |
| ERD canvas interactions | `src/components/schema/{SchemaErdCanvas,erdGraphModel}.test.tsx`, `e2e/smoke/erd-dense.spec.ts` | `@xyflow/react` + `elkjs` `layered` 자동 배치(ADR 0054). dense ERD 스모크는 데스크톱·좁은 뷰포트에서 렌더, FK 방향 레이어링, 검색·선택·드래그·줌·맞춤·스크린샷을 증명합니다. 3단계 semantic zoom 은 jsdom 고정 테스트로 검증하며 레이아웃 영속·가상화·필터는 후속입니다. |
| Read-only dependency view | `src/components/schema/SchemaErdDependencyView.tsx`, `src/components/schema/SchemaErd{Canvas,Panel}.test.tsx` | 선택 테이블의 수신·발신 FK, 인덱스·제약, CHECK, 메타데이터 진단을 표시합니다. |
| Migration impact summaries | `src/lib/schemaGraphSelectors.test.ts`, `src/components/structure/{SqlPreviewDialog,IndexesEditor,ConstraintsEditor}.test.tsx`, `src/components/schema/Drop{Table,Column}Dialog.test.tsx` | 삭제 미리보기에서 캐시 기반 `SchemaGraph` 영향 요약을 표시합니다(단위·컴포넌트 근거, 스모크 미포함). |
| Read-only schema diff | `src/lib/schemaGraphDiff.test.ts`, `src/components/schema/SchemaGraphDiffPanel.test.tsx` | 캐시된 동일·교차 RDBMS 스냅샷의 읽기 전용 차이를 비교합니다. 적용·마이그레이션 실행이나 데이터 비교는 범위 밖입니다. |
| FK row navigation & data compare | `src/components/datagrid/DataGridTable.{fk-navigation,parseFkReference}.test.tsx`, [docs/ROADMAP.md](/docs/ROADMAP.md) | FK 행 탐색은 DataGrid 셀·아이콘 경로가 소유합니다. 향후 data compare 는 `SchemaGraph` 를 재사용하고 중복 카탈로그 파싱을 금지합니다. |

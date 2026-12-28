---
type: reference
description: H5 non-RDBMS(MongoDB·Redis·Valkey·Elasticsearch·OpenSearch) 스모크 및 검증 근거 매트릭스
tags: [layer:human, topic:smoke-matrix]
---

# H5 Non-RDBMS Smoke Matrix

상위 색인은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 로드맵은 [h5.md](/docs/roadmap/h5.md), 제한사항은 [known-limitations-non-rdbms.md](/docs/product/known-limitations-non-rdbms.md) 입니다.

| Surface | Current evidence | Gap / routing |
|---|---|---|
| MongoDB workflow & safety (#537, #538) | `e2e/smoke/{mongodb,phase-28-slice-A}.spec.ts`, `e2e/fixtures/mongodb/document/seed.json`, `src/lib/mongo/{mongoshAst,mongoshParser,mongoSafety}.test.ts`, `src/components/document/**`, `src/features/completion/mongo/**`, `src-tauri/tests/{mongo_integration,cancel_mongo}.rs` | 화이트리스트 조회(`find` projection·`aggregate` 커서 체인), 행 편집·벌크 MQL 미리보기·부분 커밋 경고, 카탈로그·인덱스·검증기, 자동완성, 취소, 파괴적 확인을 덮습니다. 임의 JS·셸 헬퍼·다중 문장·네이티브 문서 결과 패널은 범위 밖입니다. |
| Redis KV & commands (#481~#484, #540) | `e2e/smoke/redis.spec.ts`, `e2e/fixtures/redis/kv/seed.json`, `src-tauri/table-view-core/src/db/redis/{mod,command,command_parser,tests}.rs`, `src-tauri/tests/redis_integration.rs`, `src/components/workspace/KvSidebar.test.tsx`, `src/features/completion/redis/redisCommandCompletion.test.ts` | DB 2 연결·키 스캔·값 미리보기/편집·string/hash/list/set/zset 변이·선택 키 스트림 리더·TTL·정확한 키 삭제(`confirmKey`)·허용 명령 실행·Rust/WASM 자동완성을 덮습니다. consumer-group UI·클러스터·pubsub·모듈은 후속입니다. |
| Valkey bounded runtime & compatibility (#486~#492, #541, #542, #890, #1075) | `e2e/smoke/valkey.spec.ts`, `e2e/fixtures/valkey/kv/seed.json`, `e2e/fixtures/valkey.redis-compatibility.json`, `src-tauri/tests/redis_integration.rs`, `src/features/completion/redis/redisCommandCompletion.test.ts` | 독립 `valkey` 프로필, 연결·스캔·미리보기·`GET`/`HGETALL`/`XRANGE`·제한 `SET`/`EXPIRE`·가드 스모크, 공유 `KvMutationPanel` 쓰기(#1075), 검증된 행 자동완성을 덮습니다. Redis 전용 근거로 Valkey 를 승격하지 않으며 전체 Redis 호환성은 후속입니다. |
| Elasticsearch & OpenSearch live runtime, DSL & smoke (#500, #507, #508, #543~#546, #1076) | `e2e/smoke/{elasticsearch,opensearch}.spec.ts`, `e2e/smoke/search-runtime-smoke.ts`, `e2e/fixtures/{elasticsearch,opensearch}/search/seed.json`, `src-tauri/table-view-core/src/db/search*.rs`, `src-tauri/tests/fixture_harness.rs`, `src/lib/search/searchDslCompletion.test.ts`, `src/components/search/**` | 제품별 루트 프로브(OpenSearch 의 ES 거부 포함), index-catalog-first 사이드바, 선택 인덱스 지연 상세, 백엔드 제한 `_search` 검증·실행(`profile` 포함), 안전한 `_search` 기반 delete-by-query 계획 및 Safe Mode 확인 뒤 라이브 `_delete_by_query` 실행(#1076), 제품 범위 분리 자동완성, 에러 표면 스모크를 덮습니다. 인덱스·설정 관리자 실행, `_explain`, 광범위한 관측성은 후속입니다. |

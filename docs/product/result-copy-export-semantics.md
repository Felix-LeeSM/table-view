---
type: ProductReference
title: Result Copy/Export Semantics
description: 결과 형태별(단일 테이블 SELECT, Search hits, scalar/list, empty, write summary) 복사 및 내보내기 계약을 정의합니다.
tags: [layer:L3, topic:product]
updated: 2026-11-19
---

# Result Copy/Export Semantics

| 결과 형태 | Copy | Export | 비고 |
|---|---|---|---|
| 단일 테이블 SELECT (`tabular`) | 지원 | CSV, TSV, SQL INSERT, JSON | 기존 `source_table` 추론 경로 유지 |
| Search hits (`searchHits`) | JSON copy | CSV, TSV | SQL INSERT는 disabled 사유 노출 |
| Scalar / list 결과 | 표시 값 copy | 비어 있지 않으면 CSV, TSV | — |
| Empty 결과 | 비활성(사유 표시) | 비활성(사유 표시) | — |
| Write summary | JSON copy | 미지원(사유 표시) | grid row export 미지원 |

엔진별 런타임·지원 경계와 candidate-only 패러다임 계약은 중복을 피하기 위해 [`current-support-snapshot.md`](current-support-snapshot.md), [`known-limitations-rdbms.md`](known-limitations-rdbms.md), [`known-limitations-non-rdbms.md`](known-limitations-non-rdbms.md), [`../roadmap/h6.md`](../roadmap/h6.md)를 참조합니다.

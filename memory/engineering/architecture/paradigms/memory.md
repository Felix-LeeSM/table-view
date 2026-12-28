---
title: Paradigm UI Heuristics
type: Reference
description: RDB, Document, Search, KV 패러다임별 UI 설계 휴리스틱을 정리합니다(지원 현황 SOT 아님).
tags: [layer:L2, topic:paradigms]
updated: 2026-11-19
keywords: Paradigm UI Heuristics, UI slot, key/type/TTL, index/mapping/score/highlight, Not SOT For
---

# Paradigm UI Heuristics

패러다임별 UI 설계 휴리스틱입니다. 지원 현황은 [docs/product/README.md](../../../../docs/product/README.md), 머지 게이트는 [ui-parity](../../../product/ui-parity/memory.md)가 소유합니다.

- **질문 우선**: 범용 기능보다 패러다임 고유 질문(RDB 컬럼 타입, Document 문서 구조, Search index·mapping·score·highlight, KV key·type·TTL)이 UI에 1급 개념으로 드러나야 합니다.
- **슬롯 재사용 조건**: 패러다임 의미가 가려지지 않을 때만 기존 슬롯을 재사용하고, 주 탐색·쿼리 축이 숨으면 새 슬롯을 둡니다.
- **위험 동작**: 소스별 preview·confirm·safety 계약을 따릅니다.
- **비소유 범위**: Elasticsearch/OpenSearch·Redis/Valkey 지원 여부와 승격 순서는 여기서 결정하지 않습니다.

## 관련

- [architecture](../memory.md) · [ui-parity](../../../product/ui-parity/memory.md) · [data-source](../data-source/memory.md)

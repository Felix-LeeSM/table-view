---
type: guide
description: 기여자용 검증 절차, 토폴로지, 릴리스 및 스모크 매트릭스 진입점
tags: [layer:human, topic:contributor-guide]
---

# Contributor Guide

기여자 문서는 현재 절차와 검증 기준을 설명하며 과거 결정 로그는 담지 않습니다.

## 주요 문서

- [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md): 검증 공백, Rust 커버리지 게이트, 정적 린트, 릴리스 전 검증 게이트
- [smoke-matrix/index.md](/docs/contributor-guide/smoke-matrix/index.md): 영역별(H1~H7, PostgreSQL, SQLite) 스모크 매트릭스
- [repository-topology-inventory.md](/docs/contributor-guide/repository-topology-inventory.md): 저장소 루트 소유권·생명주기·정리 SOT
- [fixture-test-topology-inventory.md](/docs/contributor-guide/fixture-test-topology-inventory.md): 픽스처·테스트 토폴로지와 근거 분류
- [source-root-migration-constraints.md](/docs/contributor-guide/source-root-migration-constraints.md): 소스 루트 이동 제약
- [pr-review.md](/docs/contributor-guide/pr-review.md): 리뷰어 출력 계약, Red/Green 기준, 라운드·머지율 측정
- [release/index.md](/docs/contributor-guide/release/index.md): 릴리스 노트 매트릭스, 버전·아티팩트, Homebrew Cask, 업데이터 서명 키
- [adding data source](/memory/engineering/architecture/data-source/adding/memory.md): 새 데이터 소스 추가·승격 체크리스트

## 경계

- 제품 지원 제한사항은 [known-limitations.md](/docs/product/known-limitations.md) 및 하위 파일(`rdbms`, `non-rdbms`, `cross-cutting`)이 소유합니다.
- 향후 순서는 [docs/ROADMAP.md](/docs/ROADMAP.md) 가 소유합니다.
- 과거 기록은 `docs/archives/` 에, 활성 엔지니어링 규칙은 [memory/engineering](/memory/engineering/memory.md) 에 둡니다.

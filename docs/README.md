---
title: Docs Index
type: Index
description: docs/ 디렉터리 구조, memory와의 경계, 문서 크기 규율, git grep·rg·grep 검색 요령을 안내합니다.
tags: [layer:human, topic:docs-index]
updated: 2026-11-19
---

# Docs Index

`docs/`는 사람용 프로젝트 문서와 제품 사실 SOT(`docs/product/`)를 둡니다. agent 실행 규칙과 협업 계약은 `memory/`에 두며, 같은 내용을 양쪽에 복제하지 않습니다. 전체 디렉터리 목록은 [index.md](index.md)를 봅니다.

## 최상위 묶음과 경계

| 디렉터리 / 파일 | 역할 |
|---|---|
| `product/` | 현재 제품 상태, 지원 범위, known limitations, 쿼리 언어 지원 경계 SOT |
| `ROADMAP.md`, `roadmap/`, `PLAN.md` | 미래 목표, 지평별 기준(H1~H7), follow-up queue, 호환 인덱스 |
| `contributor-guide/` | 기여·테스트·릴리스 절차, smoke 매트릭스, 저장소 토폴로지 |
| `decisions/` | 살아 있는 아키텍처 결정(ADR, 본문 동결) |
| `phases/`, `explorations/` | 활성 phase 메모 및 위협 모델 탐색 |
| `archives/` | 비활성 과거 기록(루트 `.ignore`로 기본 `rg` 검색 제외) |

## 문서 크기 규율

활성 문서(`memory/`, `.agents/`, `docs/` 비-아카이브·비-ADR)는 파일당 270줄 이하, 14,000자(`wc -m`, UTF-8 code point 기준) 이하를 목표로 유지합니다. 로케일이 UTF-8이 아니면 `wc -m`이 바이트를 세므로 `LC_ALL=en_US.UTF-8`을 명시합니다.

## 검색 팁

루트 `.ignore`가 `docs/archives/`와 `docs/explorations/`를 제외하므로 `rg` 기본 검색은 활성 문서만 봅니다. 루트를 둘 이상 넘길 때는 병렬 walker 경합을 막기 위해 `-j1`을 붙입니다.

```sh
rg -j1 '<term>' docs memory README.md AGENTS.md                   # 활성 문서만
rg '<term>' docs/archives                                         # 과거 기록만
rg -j1 --no-ignore-dot '<term>' docs memory README.md AGENTS.md   # 활성 + 기록
```

### 저장소 전수 검색

`rg`는 기본으로 dot 경로(`.agents/`, `.claude/`, `.github/`)를 제외합니다. 저장소 전수 검색은 `git grep`을 기본으로 씁니다.

```sh
git grep -n '<term>'                                # 추적 파일 전수
rg -n --no-ignore-dot --hidden -g '!.git' '<term>'  # rg 근사(바이너리 제외, 미추적 포함)
```

### `grep` 함수 · zsh pathspec 주의

- Claude Code 셸 스냅샷의 `grep`은 `ugrep --ignore-files --hidden -I` 셸 함수라 `.ignore`를 읽지 않고 dot 경로까지 검색하며, 바이너리로 판정된 입력에서는 출력 없이 rc=1을 냅니다(`type grep`으로 판별, 상세 함정은 [`memory/runbook/shell-traps/memory.md`](/memory/runbook/shell-traps/memory.md)).
- zsh는 변수 전개 시 단어 분리를 하지 않으므로 `git grep` pathspec은 리터럴이나 배열(`"${PATHS[@]}"`)로 넘깁니다.

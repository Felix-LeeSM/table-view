---
title: Claude Code 운영 함정 및 제약
type: Runbook
description: Claude Code harness에서만 발생하는 subagent 통신, 종료, 스냅샷, spawn 상한, output style 전달 제약을 정리합니다.
tags: [layer:L3, harness:claude-code]
updated: 2026-11-19
keywords: SendMessage, agentId, TaskStop, ListAgents, spawn cap, 200, 429, output style, paths frontmatter, session snapshot, live hooks, shim, 250k, handoff, subagent
---

# Claude Code 운영 함정 및 제약

Claude Code harness 전용 L3 참조 문서입니다. 다른 harness에는 적용되지 않습니다.

## subagent 통신·종료·생존 판정

- **`SendMessage` 대상은 `name`이 아니라 `agentId`**: 이름으로 보내면 전달되지 않습니다. 이슈 본문을 정정했을 때 진행 중인 노드에는 `SendMessage`로도 변경을 알립니다.
- **사망 알림 불신·중복 spawn 금지**: stalled·timeout·사망 알림만 믿고 respawn하지 말고 `SendMessage`로 먼저 깨워 확인합니다. `tasks/` 경로의 `find` 기반 생존 판정은 항상 빈 출력을 냅니다.
- **`TaskStop`은 하위 노드를 멈추지 않는다**: 부모 노드를 `TaskStop`해도 하위 chunk 노드는 계속 파일을 편집합니다. `ListAgents`로 열거해 하나씩 멈춥니다.
- **250k 컨텍스트 인계**: 컨텍스트 한계(250k 부근)에 닿은 노드를 교체할 때 먼저 kill하지 말고 마지막 보고의 머지·대기 칸을 인계받은 뒤 교체합니다.

## 동시성·spawn 상한

- **세션당 spawn 상한 200**: fan-out subreviewer 호출도 200 상한에 포함됩니다.
- **동시 노드 429 제한**: 동시 5개 이상에서 429가 발생해 상한을 낮춰 운용하며(세션 지시 상한 우선), 미뤄 둔 노드는 `TaskStop` 후 `SendMessage`로 재개합니다.

## 스냅샷·도달·훅

- **세션 시작 시점 스냅샷**: `CLAUDE.md`의 `@` import와 `.claude/agents/` 정의 레지스트리는 세션 시작 시점에 고정됩니다. 이를 수정한 PR의 도달 검증은 머지 후 새 세션에서만 유효합니다.
- **output style은 subagent를 건너뛴다**: `.claude/settings.json`의 기본 output style은 main conversation에만 적용됩니다. subagent에 문체 지침을 전달하려면 `.claude/agents/*.md`가 첫 행동으로 `.claude/output-styles/fluent-korean.md`를 직접 읽게 합니다.
- **subagent 규칙 도달 기준**: `.claude/rules/` 도달은 `CLAUDE.md` 링크가 아니라 `paths` frontmatter가 결정합니다.
- **실행 중 훅 경로**: 라이브 훅은 primary 체크아웃에서 로드되므로 같은 세션 안에서 훅 변경을 검증할 수 없으며, 훅 경로를 옮길 때는 라이브 세션이 무력화되지 않도록 같은 커밋에 shim을 둡니다.

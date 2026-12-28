---
title: "작업 사본 격리: clone"
type: Runbook
description: 병렬 작업을 위한 독립 clone 사본 생성, 리뷰어 일회용 사본, 점유 기록, 첫 turn 검증, 회수 절차를 정의합니다.
tags: [layer:L3, topic:worktree]
updated: 2026-11-19
task: clone, worktree, multi-agent, parallel, spawn-verify, agent-hard-rule
keywords: index.lock, FETCH_HEAD, git fetch, git clone --local, 사본, 격리, cross-worktree, getcwd, 회수, dirty, 브랜치 점유, non-fast-forward, push reject, stalled, timeout, respawn, npx, pnpm exec, cargo clean, stale path, 일회용 사본, 리뷰어 사본, PR head, headRefOid, gh pr checkout, checkout --detach, review__, --depth, shallow clone, is-shallow-repository, --unshallow, bad object
---

# 작업 사본 격리: clone

병렬 작업은 linked worktree가 아니라 **독립 clone 사본**(작업 1건 = PR 1개 = 사본 1개)으로 격리합니다. 집행 도구가 없으므로 아래 절차를 스스로 지킵니다.

## 생성 (구현자 사본)

```bash
PRIMARY="$(git rev-parse --show-toplevel)"
DEST="$PRIMARY/../table-view-clones/<branch 의 / 를 __ 로>"
git clone https://github.com/Felix-LeeSM/table-view.git "$DEST"
DEST="$(cd "$DEST" && pwd -P)"
test "$(git -C "$DEST" rev-parse --is-shallow-repository)" = false \
  || { echo "ABORT: 역사가 잘린 사본" >&2; exit 1; }
git -C "$DEST" checkout -b <branch> origin/main
cd "$DEST" && pnpm install --frozen-lockfile --prefer-offline
```

- **GitHub HTTPS에서 full clone**: primary 자체가 shallow이므로 `git clone --local`과 `--depth`를 금지합니다(역사가 잘리면 `scripts/sweep/core-split-prose.mjs` 테스트가 실패).
- **형제 디렉터리 배치**: 사본은 저장소 밖 형제 디렉터리(`table-view-clones`)에 둡니다. 저장소 안에 두면 `rg`, Tailwind, lint 글롭이 사본까지 스캔합니다.
- **cold 시작**: 빌드 산출물(`target` 디렉터리)이나 `node_modules`를 복사하지 않습니다. stale path 때문에 Tauri 빌드가 깨지면 `cargo clean`으로 해결합니다.
- 도구 실행 시 `pnpm exec <도구>` 또는 `npx <pkg>@<버전>`으로 버전을 고정합니다.

## 리뷰어 사본: PR head 체크아웃

리뷰어가 test·lint·build를 돌릴 때에는 저자 사본을 쓰지 않고 PR head OID로 일회용 사본을 만들어 같은 턴에 회수합니다.

```bash
PR=<PR 번호>
AUTHOR="<spawn 이 준 저자 사본 경로>"
case "$AUTHOR" in /*) ;; *) echo "ABORT: AUTHOR 는 절대경로여야 한다" >&2; exit 1;; esac
OID="$(gh pr view "$PR" --repo Felix-LeeSM/table-view --json headRefOid -q .headRefOid)"
DEST="$(mktemp -d "$(dirname "$AUTHOR")/review__${PR}__${OID:0:12}__XXXXXX")"
git init -q "$DEST"
printf '%s\n' "$DEST" > "$DEST/.git/.review-clone"
git -C "$DEST" remote add origin https://github.com/Felix-LeeSM/table-view.git
git -C "$DEST" fetch origin "$OID" '+refs/heads/main:refs/remotes/origin/main'
git -C "$DEST" -c advice.detachedHead=false checkout --detach "$OID"
test "$(git -C "$DEST" rev-parse HEAD)" = "$OID" || { echo "ABORT: PR head 가 아니다" >&2; exit 1; }
echo "$DEST"
# 회수 (다른 Bash 호출에서 실행)
TARGET="<위 echo 가 찍은 경로>"
test -n "$TARGET" && test "$(cat "$TARGET/.git/.review-clone" 2>/dev/null)" = "$TARGET" \
  || { echo "ABORT: 이 레시피가 만든 사본이 아니다" >&2; exit 1; }
rm -rf "$TARGET"
```

### 결과를 인용하는 법

명령 출력을 scorecard에 인용할 때에는 반드시 head OID를 함께 적습니다(`pnpm exec vitest run` @ #2221 head `ff7861aedeab` → 실패 0). OID가 리뷰 대상 head와 다르면 폐기합니다.

## 점유 · 첫 turn 검증 (MANDATORY)

- spawn 시 이슈에 `착수: <branch>` 코멘트를 남겨 중복 사본을 막습니다(로컬 경로 기록 금지). 시작 전 `git ls-remote origin <branch>`로 stale ref를 확인합니다.
- stalled/timeout 알림만으로 사망을 단정하지 않고 점유 코멘트와 프로세스를 먼저 확인합니다.

```bash
# 구현자(issue-implement)는 `=`, 남의 사본에 서면 안 되는 역할(pr-review · pr-subreview · pr-finalize)은 `!=`
test "$(git rev-parse --show-toplevel)" = "<사본 경로>" \
  || { echo "ABORT: wrong checkout" >&2; exit 1; }
```

## 회수와 책임

- 종결자는 사본 루트 전체를 스캔해, (1) `review__<PR>__...`는 해당 PR이 닫혔을 때, (2) 작업 사본은 머지된 PR의 head OID에 tip이 포함될 때만 삭제합니다(조상 관계 판정 금지).
- dirty(untracked 포함) 사본, primary, 현재 실행 중인 사본(`getcwd`), `git status` 판독 불가 사본은 절대 삭제하지 않습니다.
- 작업 사본은 PR당 하나이며 구현자만 편집합니다. 리뷰어 일회용 사본은 만든 리뷰어가 같은 턴에 삭제합니다.

## Agent hard rule

`git reset --hard`의 remote/upstream 대상과 `git pull` 전 변종을 금지합니다(`git fetch` 자체는 허용). push reject 회복은 [recovering-push-rejects](../../../.agents/skills/recovering-push-rejects/SKILL.md)를 따릅니다.

## 관련

- [delivery](../../workflow/delivery/memory.md) · [git-policy](../../workflow/git-policy/memory.md) · [orchestration](../../workflow/orchestration/memory.md) · [review](../../workflow/review/memory.md)

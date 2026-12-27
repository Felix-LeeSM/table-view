---
type: runbook
description: 릴리스 버전·태그 결정, 아티팩트 검증, Post-Release Verification 및 롤백 절차
tags: [layer:human, topic:release]
---

# Versioning And Artifact Readiness

릴리스 버전 결정, 워크플로, 아티팩트 검증, 롤백 절차입니다. 지원 claim 은 [release-notes-support-matrix.md](/docs/contributor-guide/release/release-notes-support-matrix.md), 릴리스 전 검증은 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md), 서명 키 관리는 [updater-signing-key.md](/docs/contributor-guide/release/updater-signing-key.md) 를 참조합니다.

## Version & Tag Workflow

- 버전 SOT 는 `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` 3개 파일이며 모두 같은 `X.Y.Z` 로 일치해야 합니다(파서 서브크레이트 버전은 별개). `chore/release-X.Y.Z` PR 로 3개 파일을 함께 올립니다.
- **`.github/workflows/auto-tag-release.yml`**: `src-tauri/tauri.conf.json` 변경이 `main` 에 머지되면 3개 파일 버전 일치와 `RELEASE_PAT` 만료 프리플라이트(401 실패, 14일 이내 경고; 권장 최소 권한은 저장소 한정 `contents: write`)를 확인한 뒤 `vX.Y.Z` 태그를 생성·푸시합니다.
- **`.github/workflows/release.yml`**: `v*.*.*` 태그 푸시로 실제 드래프트 릴리스를 빌드합니다(`workflow_dispatch` 는 `manual-<sha>` dry-run). 수동 태그 푸시 시 `release.yml` 이 태그와 `tauri.conf.json` 일치를 재검사하지 않으므로(`UNGUARDED (#1431)`) 수동 푸시 전 직접 대조합니다.
- **`Verify tag SHA CI is green`**: 태그 커밋의 체크를 검사해 실패·미완료·체크 0건이면 실패로 종료합니다(자기 자신과 `(non-blocking)` 접미사 체크는 제외). 드래프트 생성은 패키징 근거일 뿐 CI·스모크 근거를 대체하지 않습니다.
- The tag must also point to a `main` commit SHA that passed the Pre-Release
  Verification Gate. If the SHA changes, rerun the gate before tagging. Nothing
  prevents a tag from landing on a red SHA — `auto-tag-release.yml` fires the
  moment the version bump merges, concurrently with that commit's own CI — so
  the check happens after the fact: `release.yml`'s `Verify tag SHA CI is green`
  job reads the tagged commit's check runs and ends the release run red when one
  of the checks it counts failed (#2168 — it does not count all of them; the
  exclusions are in Tag And Workflow below). A red release run is the signal
  sitting next to the
  Publish button; it does not delete the tag or the draft, and it does not stop
  a maintainer who publishes anyway.
- 에이전트는 메인테이너의 명시적 요청 없이 릴리스 태그를 생성·이동·삭제·강제 푸시하지 않습니다.

## Artifact Expectations

| Lane | Expected output | Note |
|---|---|---|
| macOS arm64 | `.dmg` + `.sha256` | ad-hoc 서명(첫 실행 Gatekeeper 우회 안내) |
| Windows x86_64 | `.msi` + `.sha256` | 미서명(SmartScreen 경고 가능) |
| Linux x64 | `.deb`/`.rpm`/`.AppImage` + `.sha256` | 패키징 자동화 근거 |
| Checksums | `Upload SHA256 checksums` | 로컬 해시와 GitHub asset `digest` 를 대조해 실제 게시 이름으로 `.sha256` 업로드(`scripts/release/checksum-sidecars.test.sh`). 디렉터리 번들(`.app`)과 `latest.json` 은 사이드카 제외. |
| Updater artifacts | 플랫폼별 번들 + `.sig` + `latest.json` | CI 가 완전성·서명 정합성을 검사하지 않으므로 수동 확인 필수 |
| Homebrew cask | `update-homebrew-tap` (`release: published`) | macOS `.dmg` digest 로 tap `main` 에 직접 커밋([homebrew-cask.md](/docs/contributor-guide/release/homebrew-cask.md)) |

## Post-Release Verification

드래프트 생성 후 Publish 전 확인:

1. 드래프트 태그·이름과 macOS/Windows/Linux 아티팩트 존재를 확인합니다.
2. 양방향 사이드카 대조(`latest.json` 만 `NO SIDECAR` 허용, `ORPHAN SIDECAR` 0건) 후 `shasum -a 256 -c` 로 1건 이상 로컬 검증합니다.

```sh
gh release view <TAG> --json assets -q '.assets[].name' \
  | awk '{n[$0] = 1} END {
      for (a in n)
        if (a ~ /\.sha256$/) {
          b = substr(a, 1, length(a) - 7)
          if (!(b in n)) print "ORPHAN SIDECAR: " a
        } else if (!((a ".sha256") in n)) print "NO SIDECAR: " a
    }'
```

3. 릴리스 노트에 [release-notes-support-matrix.md](/docs/contributor-guide/release/release-notes-support-matrix.md), [docs/product/README.md](/docs/product/README.md), [known-limitations.md](/docs/product/known-limitations.md) 링크를 확인합니다.
4. 커밋의 전체 CI 체크(비차단 체크 포함)와 `main` push / 야간 / 수동 `Runtime Happy Path` 결과를 직접 확인합니다.
5. `latest.json` 에 `darwin-aarch64`, `windows-x86_64`, `linux-x86_64` 3개 플랫폼의 `url`·`signature` 가 모두 있는지, 각 `.sig` 가 커밋된 `plugins.updater.pubkey` 와 일치하는지 수동 확인합니다.

Publish 후 확인:

- 직전 버전 설치본(macOS, Windows, 또는 Linux AppImage이며 `.deb`/`.rpm` 은 자가 업데이트 불가 #1437)에서 `autoUpdate.ts` 의 `check()` → `downloadAndInstall` → 재실행 왕복 스모크를 확인합니다.
- `brew update && brew info --cask felix-leesm/table-view/table-view` 로 버전과 `sha256` 반영을 확인하고, macOS arm64 환경에서 설치를 점검합니다.

## Rollback Notes & Superseding Patch

- **미게시 드래프트 / 태그 오류**: Publish 하지 말고 메인테이너 승인 후 드래프트를 정리한 뒤 `main` 수정 및 새 패치 태그로 재진행합니다. 게시된 태그의 자산을 조용히 교체하지 않습니다.
- **이미 게시된 불량 릴리스**: 인앱 업데이터([ADR 0049](/docs/decisions/0049-auto-update-full-tauri-updater/memory.md))는 상위 버전으로만 전진하므로 다운그레이드 경로가 없습니다. `main` 수정/리버트 → `chore/release-X.Y.Z+1` 상위 패치 배포 → 구 릴리스 노트에 superseded 표기 → Homebrew tap 반영 확인(미반영 시 tap `main` 커밋 되돌리기) → 텔레메트리 없음([ADR 0036](/docs/decisions/0036-telemetry-zero-collection/memory.md))을 고려해 심각한 결함은 [known-limitations.md](/docs/product/known-limitations.md) 에 공지합니다.
- **서명 키 분실·유출**: 태그 롤백이 아니라 [updater-signing-key.md](/docs/contributor-guide/release/updater-signing-key.md) 절차를 따릅니다.

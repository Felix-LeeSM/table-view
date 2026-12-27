---
type: guide
description: GitHub Release 게시 시 Homebrew Cask 자동·수동 갱신 절차와 운영 주의사항
tags: [layer:human, topic:release]
---

# Homebrew Cask 배포

릴리스는 기본으로 `draft` 상태로 생성합니다. GitHub Releases 탭에서 `Publish` 를 누르면 `release: published` 이벤트가 발생해 `.github/workflows/release.yml` 의 `Update Homebrew tap cask` job 이 `Felix-LeeSM/homebrew-table-view` 의 `Casks/table-view.rb` 를 자동 갱신합니다.

## 자동 갱신 동작

1. 태그(`vX.Y.Z`)에서 `v` 를 뗀 값을 버전으로 사용합니다.
2. 릴리스 asset `Table.View_<버전>_aarch64.dmg` (macOS arm64 한정)의 GitHub digest 를 읽습니다(`.sha256` 사이드카와 동일 소스).
3. `scripts/release/update-homebrew-cask.sh` 로 `Casks/table-view.rb` 의 `version` 과 `sha256` 두 줄만 치환합니다(`livecheck` 와 `caveats` 보존). 치환 대상이 1줄이 아니거나 형식이 어긋나면 파일을 건드리지 않고 실패합니다.
4. 변경이 있으면 tap 의 `main` 에 커밋을 push 합니다(Actions secret `HOMEBREW_TAP_TOKEN` 사용, `RELEASE_PAT` 과 분리).

확인 명령:

```bash
brew update && brew info --cask felix-leesm/table-view/table-view
```

## 자동 갱신이 실행되지 않는 경우 및 수동 갱신

`prerelease` 표시, `vX.Y.Z` 외 태그(`manual-<sha>`), `.dmg` asset 누락, `HOMEBREW_TAP_TOKEN` 만료 시 자동 갱신이 실패하거나 건너뜁니다(같은 태그 빌드와 concurrency 그룹을 공유해 대기하는 것은 정상입니다). 수동 갱신 절차는 다음과 같습니다.

```bash
TAG=v0.7.1
VERSION="${TAG#v}"
SHA="$(gh release view "$TAG" --repo Felix-LeeSM/table-view --json assets |
  jq -r --arg n "Table.View_${VERSION}_aarch64.dmg" \
    '[.assets[] | select(.name == $n) | .digest] | if length == 1 then .[0] else "" end')"
SHA="${SHA#sha256:}"

git clone https://github.com/Felix-LeeSM/homebrew-table-view.git
bash scripts/release/update-homebrew-cask.sh \
  homebrew-table-view/Casks/table-view.rb "$VERSION" "$SHA"
```

## 설치 및 운영상 주의

- 사용자 설치·갱신: `brew tap Felix-LeeSM/table-view && brew install --cask table-view` / `brew upgrade --cask table-view`. ad-hoc 서명이므로 첫 실행 시 Gatekeeper 우회(`--no-quarantine` 또는 `xattr -cr`)를 cask `caveats` 로 안내합니다.
- `Publish` 클릭 전 반드시 같은 release SHA 에서 [testing-and-quality.md](/docs/contributor-guide/testing-and-quality.md) 의 Pre-Release Verification Gate 를 통과해야 합니다. `Publish` 는 되돌릴 수 없습니다.
- 릴리스 노트와 아티팩트 검증은 [release-notes-support-matrix.md](/docs/contributor-guide/release/release-notes-support-matrix.md) 와 [versioning-and-artifacts.md](/docs/contributor-guide/release/versioning-and-artifacts.md) 를 따릅니다. `.dmg` 파일명 정책 변경 시 `.github/workflows/release.yml` 과 cask URL 패턴을 함께 수정합니다.

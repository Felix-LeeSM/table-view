---
title: "연결 폼 TLS 노출 parity: threat-model handoff (#1063)"
type: threat-model-handoff
description: 연결 폼 TLS 노출 parity(#1063)의 자산·위협·옵션 분석과 2026-07-17 확정 결정 기록
issue: "#1063"
updated: 2026-07-17
status: stable
decisions_locked: 2026-07-17
tags: [layer:human, topic:threat-model]
---

# 연결 폼 TLS 노출 parity: threat-model handoff (#1063)

소유자 grill 전 informed consent 를 위해 작성한 위협 모델이며, 2026-07-17 결정을 [ADR 0053](/docs/decisions/0053-connection-tls-core-vocabulary-warning-first-defaults/memory.md) 으로 동결했습니다.

## 1. 기준선(2026-07-17)과 자산·위협

- **기준선**: 0단(mysql/mariadb UI 미노출, oracle hard-reject #904), 1단 boolean(mongo, redis/valkey, es/os — `verify-full` 만), 2단 `tlsEnabled`+`trustServerCertificate`(mssql 신규 기본값 `trust=true`, pg #1526). `src-tauri/table-view-core/src/db/tls.rs` 의 `resolve_tls_decision()` 이 pg/mysql 공통 결정 경로를 맡습니다.
- **보호 자산**: 전송 중 DB 자격증명·쿼리·결과, 연결 무결성, SQLite `connections` 저장 설정(`password_enc` 외 평문), 미래 클라이언트 키·passphrase, 사용자의 TLS 보안 멘탈 모델.
- **주요 위협**: 수동 도청(평문·mysql UI 부재), 능동 MITM downgrade strip(`prefer` 기본값), 인증서 치환 MITM(`trust=true` 기본값), dev→prod 복제·dbType 전환 carryover·URL 파라미터 유실(`?sslmode=verify-full`, `?tls=true`, `?ssl-mode=REQUIRED`), 로컬 CA 파일 TOCTOU 및 경로 노출.
- **재사용 계약**: ADR 0005(평문 IPC 미월경), ADR 0040(OS keyring master file-key + SQLite 암호문), ADR 0021(BIP39 + Argon2id export), ADR 0036(telemetry 0), ADR 0052(SSH TOFU 선례).

## 2. 검증 수준별 위협과 설계 축

| 수준 | 수동 도청 | 능동 strip | 인증서 치환 MITM | 비고 |
|---|---|---|---|---|
| `disable` | 노출 | 해당 없음 | 해당 없음 | oracle 기준선 |
| `prefer` | 조건부 방어 | 노출 | 노출 | pg/mysql 미설정 기본 |
| `require` + skip-verify | 방어 | 방어 | 노출 | mssql 신규 기본 |
| `verify-ca` | 방어 | 방어 | 동일 CA 내 hostname 치환 잔존 | CA 파일과 짝 |
| `verify-full` | 방어 | 방어 | 방어 | 1단 엔진 on 기본 |

- **공통 어휘 옵션**: A(최소공배수 2필드), B(공통 `sslmode` enum superset), **C(공통 core 2필드 + 엔진별 advanced 후속)**.
- **기본값·다운그레이드 벡터**: pg/mysql 미설정 `Prefer`, mssql 신규 `trust=true`, URL 파라미터 유실, 1단 엔진 기존 `tls=true, trust=None` 재해석(`verify-full` 고정 매핑 필수), dbType 전환 carry/reset 매트릭스, 구형 export envelope import.
- **잔여 위험**: skip-verify 가 존재하는 한 사용자의 자발적 MITM 허용은 경고까지만 가능하며, OS trust store 오염(Threat 2)은 범위 밖입니다.

## 3. 결정 (2026-07-17 grill, ADR 0053)

1. **공통 어휘(옵션 C)**: 전 엔진에 core 2필드(`tlsEnabled`, `trustServerCertificate`)를 통일하고, pg/mysql 은 `sslmode` enum(`disable`/`prefer`/`require`/`verify-full`)을 1차 범위에 포함합니다. `verify-ca`, CA·클라이언트 인증서, 1단 엔진 enum 확장, TOFU 인증서 핀 검토는 후속 #1649 로 분리합니다.
2. **mssql 신규 기본값**: `trust=true` 를 유지하되 폼 경고 문구를 추가합니다(기존 self-signed 연결 파손 방지).
3. **pg/mysql 기본값**: 미설정 시 `Prefer` 를 유지하고 pg/mysql 모두에 폼 힌트를 노출합니다(mysql UI 노출 포함).
4. **URL 붙여넣기**: `sslmode`/`tls`/`ssl-mode` 파라미터를 반영하고 매핑 불가 값은 「반영되지 않음」으로 고지합니다.
5. **파생 결정**: 1단 엔진에 trust(skip-verify)를 명시적 opt-in 과 폼 경고로 노출합니다. oracle 은 #904 때문에 parity 에서 제외하고 #1065 로 분리합니다. 1단 엔진의 기존 `tls=true, trust=None` 은 `verify-full` 로 고정 매핑합니다. 새 TLS 필드마다 dbType 전환 carry/reset 매트릭스를 확장합니다.

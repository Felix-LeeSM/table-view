---
title: "Oracle wallet/TLS + SID/TNS 접속 옵션: threat-model handoff (#1065)"
type: threat-model-handoff
description: Oracle wallet/TLS·SID/TNS 접속 옵션(#1065)의 크레이트 실증·위협 분석과 2026-07-17 확정 결정 기록
issue: "#1065"
updated: 2026-07-17
status: stable
decisions_locked: 2026-07-17
tags: [layer:human, topic:threat-model]
---

# Oracle wallet/TLS + SID/TNS 접속 옵션: Threat-model handoff (#1065)

소유자 grill 전 informed consent 를 위해 작성한 위협 모델이며, 2026-07-17 결정을 본 문서와 이슈 #1065 에 기록했습니다(관련: #904, #1072, #1453, ADR 0005/0021/0036/0040/0052).

## 1. 기준선 및 `oracle-rs 0.1.7` 크레이트 실증

- **현행 거부 지점**(`connect_config()`): SID(`SID=`), TNS/EZConnect(`DESCRIPTION=`/`CONNECT_DATA=`/`//`/`/`), 빈 password, `auth_source`/`replica_set` 재사용, `tls_enabled`/`trust_server_certificate` 를 모두 Validation 에러로 거부합니다.
- **지원 기능**: `with_sid`, `with_tls`(webpki-roots 번들), `with_wallet(path, Some(password))`(`ewallet.pem` trust store + mTLS), `TlsConfig::with_client_cert`.
- **미지원·주의점**: TNS descriptor 미파싱, `cwallet.sso`·`ewallet.p12` 미지원(`ewallet.pem` 만), `verify_server=false` no-op(항상 검증), `ssl_server_dn_match` 미구현, `build_connect_string()` 의 `format!` 무이스케이프(`)(` 주입 가능), `Config`/`TlsConfig` 의 `#[derive(Debug)]` 평문 노출.

## 2. 자산·위협 및 재사용 계약

- **보호 자산**: DB 비밀번호, wallet 디렉토리(client private key + trust store), wallet password, wallet 경로·TNS descriptor 문자열, 연결 무결성.
- **주요 위협**: (1) import envelope 를 통한 `)(` descriptor 주입과 부분 TNS 파서의 silent downgrade, (2) 느슨한 wallet 파일 권한(0644/0755)·에러/export 경로 노출·zip-slip, (3) `oracle-rs 0.1.x` 성숙도 및 `ssl_server_dn_match` 미구현, (4) `{:?}` Debug 로깅을 통한 비밀번호 평문 유출.
- **재사용 계약**: ADR 0005(IPC 평문 금지, `hasWalletPassword` 만 노출), ADR 0040(keyring 봉투 암호화), 3-state secret 갱신(`Some`/`None`/`Some("")`), ADR 0052 Q5(경로만 참조, 내용 미복제), `io.rs` export 경로 strip, #1453 에러 redact(경로·descriptor·DN 으로 확장), ADR 0021/0036.

## 3. 결정 (2026-07-17 grill)

1. **접속 방식 1차(A1)**: Service name + SID(`with_sid`)만 수용하고 TNS descriptor 는 1차 미지원으로 분리합니다(파서 공격면과 silent downgrade 차단).
2. **1-way TLS(TCPS + CA cert)**: 1차 범위에서 제외하고 #1649 CA 지원과 묶어 후속 #1650 으로 분리합니다. wallet 기반 mTLS(`with_wallet`)는 1차에 포함합니다.
3. **검증 인프라**: 로컬 TCPS Docker 컨테이너로 TLS/mTLS 경로를 검증하고 출하 전 실 ADB 에서 1회 수동 검증합니다.
4. **파생 결정**:
   - `connect_config()` 경계에서 host/service/SID 문자 whitelist 를 불변식으로 강제합니다.
   - wallet 은 경로만 참조하고(B1, 복제 금지) 권한이 느슨하면 경고만 띄우며 export 시 경로를 strip 합니다.
   - wallet password 는 `password_enc` 계약(ADR 0005/0040 + 3-state)으로 저장합니다.
   - wallet 형식은 `ewallet.pem` 단독 지원 + 위험 경고가 포함된 openssl 변환 가이드를 제공합니다.
   - `trust_server_certificate` 는 Oracle 에 노출하지 않습니다(D1, crate no-op).
   - 에러 redact 를 wallet 경로·descriptor·DN 으로 확장하고 `oracle_rs::Config` 의 Debug 출력을 금지합니다.
   - 배포 묶음은 #1072(Oracle full adapter 승격)와 같은 버전대로 맞춥니다.

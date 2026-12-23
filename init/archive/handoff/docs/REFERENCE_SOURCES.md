# 구현 검증용 공식 출처

아래는 이전 논의에서 확인한 공식 문서의 진입점이다. 특정 제품의 모든 기능을 검증했다는 뜻이 아니다. Agent는 실제 구현에서 사용할 버전을 고정하고 해당 버전의 문서·API·동작을 다시 확인해야 한다.

- Docker 구조: https://docs.docker.com/get-started/docker-overview/
- Docker Swarm 서비스·배치·마운트: https://docs.docker.com/engine/swarm/services/
- Docker 노드 역할: https://docs.docker.com/engine/swarm/how-swarm-mode-works/nodes/
- Docker Overlay: https://docs.docker.com/engine/network/drivers/overlay/
- Docker Socket/SSH 접근: https://docs.docker.com/engine/security/protect-access/
- Kuma 문서: https://kuma.io/docs/
- Kuma GUI: https://kuma.io/docs/3.0.x/production/gui/
- Kuma 관리/DP 포트: https://kuma.io/docs/3.0.x/production/use-mesh/
- Kuma Universal Outbound 외부 대상: https://kuma.io/docs/3.0.x/resources/meshexternalservice/
- Keycloak 호스트와 관리 API: https://www.keycloak.org/server/hostname
- Keycloak 프록시: https://www.keycloak.org/server/reverseproxy
- Vault file 저장소: https://developer.hashicorp.com/vault/docs/configuration/storage/filesystem
- Vault UI: https://developer.hashicorp.com/vault/docs/ui
- RabbitMQ Management: https://www.rabbitmq.com/docs/management
- RustFS Console: https://docs.rustfs.com/en/administration/console
- Redis Insight Docker: https://redis.io/docs/latest/operate/redisinsight/install/install-on-docker/
- MongoDB 웹 관리 도구 예: https://github.com/mongo-express/mongo-express
- pgAdmin Container: https://www.pgadmin.org/docs/pgadmin4/latest/container_deployment.html
- ClickStack 아키텍처: https://clickhouse.com/docs/clickstack/architecture
- ClickStack Session Replay: https://clickhouse.com/docs/clickstack/features/session-replay
- ClickStack Browser SDK: https://clickhouse.com/docs/clickstack/ingesting-data/sdks/browser
- Supabase PostgreSQL 연결: https://supabase.com/docs/guides/database/connecting-to-postgres

플러그인의 제품 정보에 공식 출처·버전·라이선스·실제 검증 범위를 남긴다. API/이미지 버전은 이 목록의 URL에 버전 문자열이 있다는 이유만으로 무조건 선택하지 않는다.

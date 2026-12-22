-- 타로 풀이 한 건
CREATE TABLE IF NOT EXISTS readings (
  id             CHAR(36)     NOT NULL PRIMARY KEY,           -- 공유 주소로 쓰는 UUID
  category       VARCHAR(20)  NOT NULL,                       -- job / money / reunion / love
  question       VARCHAR(300) NOT NULL,                       -- 사용자가 적은 고민
  cards          JSON         NOT NULL,                       -- 뽑은 카드와 조언 카드
  status         VARCHAR(10)  NOT NULL DEFAULT 'pending',     -- pending / done / failed
  result         JSON         NULL,                           -- AI 풀이
  owner_key_hash CHAR(64)     NOT NULL,                       -- 본인 확인 키의 해시
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP, -- 풀이를 (다시) 시작한 시각
  expires_at     DATETIME     NOT NULL,                       -- 7일 뒤 삭제
  INDEX idx_readings_expires (expires_at)
) DEFAULT CHARSET = utf8mb4;

-- 이어서 보기 대화. 풀이를 지우면 함께 지워진다.
CREATE TABLE IF NOT EXISTS messages (
  id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
  reading_id CHAR(36)    NOT NULL,
  role       VARCHAR(10) NOT NULL,                            -- user / assistant
  content    TEXT        NOT NULL,
  created_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_messages_reading (reading_id, id),
  FOREIGN KEY (reading_id) REFERENCES readings (id) ON DELETE CASCADE
) DEFAULT CHARSET = utf8mb4;

-- 하루 사용량. 풀이를 지워도 횟수는 남아야 해서 따로 둔다.
CREATE TABLE IF NOT EXISTS daily_usage (
  day       DATE        NOT NULL,
  usage_key VARCHAR(64) NOT NULL,                             -- 사용자 키 해시 또는 'total'
  count     INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (day, usage_key)
) DEFAULT CHARSET = utf8mb4;

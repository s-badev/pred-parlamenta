-- „Пред Парламента“: таблиците в Neon. Пуска се с `bun run db:setup`, може и повторно.
-- Тук са само гласовете и резултатите. Политиците, въпросите и отговорите са в src/data.
-- Браузърът няма достъп до базата: дали гласът е валиден, проверява src/lib/votes.server.ts.
-- Без функции и тригери: scripts/db-setup.ts дели файла по „;“ в края на реда.

create table if not exists votes (
  question_id text not null check (question_id ~ '^[a-z0-9-]{2,40}$'),
  hero_id     text not null check (hero_id ~ '^[a-z0-9-]{2,40}$'),
  device_id   uuid not null,
  created_at  timestamptz not null default now(),
  -- Един глас на устройство на въпрос; нов глас заменя стария.
  primary key (question_id, device_id)
);

create index if not exists votes_hero_idx on votes (hero_id);

-- За класацията на арената (Фаза 4). Още не се пълни.
create table if not exists match_results (
  -- Генерира се в браузъра за всеки мач: повторно изпращане не прави втори запис.
  match_id     uuid primary key,
  device_id    uuid not null,
  mode         text not null check (mode in ('quick', 'ladder')),
  hero_id      text not null check (hero_id ~ '^[a-z0-9-]{2,40}$'),
  opponent_id  text not null check (opponent_id ~ '^[a-z0-9-]{2,40}$'),
  arena_id     text not null check (arena_id in ('pavetata', 'plenarna', 'studio')),
  difficulty   text not null check (difficulty in ('obshtinski', 'deputatski', 'koalicionen')),
  duration_ms  integer not null,
  rating_left  smallint not null check (rating_left between 1 and 100),
  best_combo   smallint not null check (best_combo between 0 and 99),
  score        integer not null check (score between 0 and 1000000),
  created_at   timestamptz not null default now(),
  check (hero_id <> opponent_id),
  -- Груб филтър срещу невъзможни резултати. Не е защита от измама.
  check ((mode = 'quick'  and duration_ms between 5000 and 300000)
      or (mode = 'ladder' and duration_ms between 30000 and 1800000))
);

create index if not exists match_results_fast_idx on match_results (mode, difficulty, duration_ms);

create index if not exists match_results_device_idx on match_results (device_id, created_at);

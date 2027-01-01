-- Les compteurs de tunnel vivaient jusqu'ici uniquement dans une création à
-- l'exécution (`ensureSchema` dans lib/funnel.js). Un rôle qui peut lire et
-- écrire les compteurs mais pas créer de table rendait alors la mesure
-- illisible sans explication. La DDL a donc sa migration ; la création à
-- l'exécution reste en repli pour une base neuve.
--
-- Additif et idempotent. Aucune policy RLS : seul le rôle serveur lit et écrit.
create table if not exists funnel_daily_counters (
  day date not null,
  event text not null,
  total bigint not null default 0,
  primary key (day, event)
);

create index if not exists funnel_daily_counters_day_idx
  on funnel_daily_counters (day);

comment on table funnel_daily_counters is
  'Compteurs agrégés par jour et par événement allowlisté (lib/funnel.js). Aucune donnée personnelle : un jour, un nom, un total.';

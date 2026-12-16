alter table public.notifications
  add column if not exists kind text not null default 'report'
    check (kind in ('report','volunteer','recruit','thanks','guideline','system')),
  add column if not exists priority text not null default 'normal'
    check (priority in ('normal','important')),
  add column if not exists pinned boolean not null default false;

update public.notifications set kind = 'volunteer', priority = 'important'
 where title = 'Volunteer application';

update public.notifications set priority = 'important'
 where report_id is not null;

create index if not exists notifications_user_feed_idx
  on public.notifications (user_id, pinned desc, created_at desc);

create table if not exists brewly_desk (
  id integer primary key,
  seq integer not null,
  ticket text
);

insert into brewly_desk (id, seq, ticket)
values (1, 2001, null)
on conflict (id) do nothing;

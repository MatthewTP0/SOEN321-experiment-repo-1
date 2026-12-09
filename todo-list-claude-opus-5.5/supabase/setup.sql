-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.
-- It creates the table that stores everyone's to-dos,
-- and locks it so each person can only see and change their own.

create table if not exists public.todos (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text       text not null check (char_length(text) between 1 and 500),
  done       boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.todos enable row level security;

create policy "Users can read their own todos"
  on public.todos for select using (auth.uid() = user_id);

create policy "Users can add their own todos"
  on public.todos for insert with check (auth.uid() = user_id);

create policy "Users can update their own todos"
  on public.todos for update using (auth.uid() = user_id);

create policy "Users can delete their own todos"
  on public.todos for delete using (auth.uid() = user_id);

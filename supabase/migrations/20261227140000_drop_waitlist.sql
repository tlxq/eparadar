drop function public.join_waitlist(text, text);
drop table public.waitlist;
delete from public.rate_limit_attempts where scope = 'waitlist';

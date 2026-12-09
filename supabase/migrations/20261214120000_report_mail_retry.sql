create function public.release_report_mail(p_report_ids uuid[]) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update reports set mailed_at = null where id = any(p_report_ids);
  delete from report_mails where report_id = any(p_report_ids);
end;
$$;

revoke execute on function public.release_report_mail(uuid[]) from public, anon, authenticated;
grant execute on function public.release_report_mail(uuid[]) to service_role;

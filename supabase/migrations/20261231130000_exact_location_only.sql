update public.locations
set approximate_enabled = false,
    sharing_enabled = false
where approximate_enabled;

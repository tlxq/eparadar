alter table public.cars
  alter column make drop not null,
  alter column model drop not null,
  drop constraint cars_make_length,
  drop constraint cars_model_length,
  add constraint cars_make_length
    check (make is null or char_length(btrim(make)) between 1 and 40),
  add constraint cars_model_length
    check (model is null or char_length(btrim(model)) between 1 and 40);

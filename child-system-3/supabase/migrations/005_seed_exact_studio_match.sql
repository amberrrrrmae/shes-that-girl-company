-- 005_seed_exact_studio_match.sql
-- Syncs Fitte manager (Jaderic Saldua), all 19 customers into auth.users & public.profiles,
-- all 32 Studio orders (29 completed = P126,400 total, P4,359 AOV), and pending return rd-101.
create extension if not exists pgcrypto;

do $$
declare
  v_uid uuid;
begin
  -- Account: jadericsaldua.fitte@stg.ph (manager)
  select id into v_uid from auth.users where lower(email) = lower('jadericsaldua.fitte@stg.ph') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'jadericsaldua.fitte@stg.ph', crypt('<SET_MANAGER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Jaderic Saldua', 'role', 'manager'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'jadericsaldua.fitte@stg.ph', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'jadericsaldua.fitte@stg.ph', 'Jaderic Saldua', 'manager')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: sofia.zobel@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('sofia.zobel@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'sofia.zobel@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Sofia Zobel', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'sofia.zobel@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'sofia.zobel@gmail.com', 'Sofia Zobel', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: mikaela.s@outlook.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('mikaela.s@outlook.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'mikaela.s@outlook.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Mikaela Santos', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'mikaela.s@outlook.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'mikaela.s@outlook.com', 'Mikaela Santos', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: camille.reyes@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('camille.reyes@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'camille.reyes@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Camille Reyes', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'camille.reyes@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'camille.reyes@gmail.com', 'Camille Reyes', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: bea.valdes@studio.ph (customer)
  select id into v_uid from auth.users where lower(email) = lower('bea.valdes@studio.ph') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'bea.valdes@studio.ph', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Bea Valdes', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'bea.valdes@studio.ph', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'bea.valdes@studio.ph', 'Bea Valdes', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: kaye.m@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('kaye.m@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'kaye.m@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Kaye Morales', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'kaye.m@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'kaye.m@gmail.com', 'Kaye Morales', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: trina.lopez@yahoo.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('trina.lopez@yahoo.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'trina.lopez@yahoo.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Trina Lopez', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'trina.lopez@yahoo.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'trina.lopez@yahoo.com', 'Trina Lopez', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: patricia.ong@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('patricia.ong@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'patricia.ong@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Patricia Ong', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'patricia.ong@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'patricia.ong@gmail.com', 'Patricia Ong', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: aya.diaz@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('aya.diaz@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'aya.diaz@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Aya Diaz', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'aya.diaz@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'aya.diaz@gmail.com', 'Aya Diaz', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: lena.a@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('lena.a@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'lena.a@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Lena Alcantara', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'lena.a@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'lena.a@gmail.com', 'Lena Alcantara', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: bianca.p@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('bianca.p@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'bianca.p@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Bianca Pangilinan', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'bianca.p@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'bianca.p@gmail.com', 'Bianca Pangilinan', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: mia.roxas@ph.corp (customer)
  select id into v_uid from auth.users where lower(email) = lower('mia.roxas@ph.corp') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'mia.roxas@ph.corp', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Mia Roxas', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'mia.roxas@ph.corp', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'mia.roxas@ph.corp', 'Mia Roxas', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: chloe.navarro@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('chloe.navarro@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'chloe.navarro@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Chloe Navarro', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'chloe.navarro@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'chloe.navarro@gmail.com', 'Chloe Navarro', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: dani.c@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('dani.c@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'dani.c@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Dani Crisostomo', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'dani.c@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'dani.c@gmail.com', 'Dani Crisostomo', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: marielle.g@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('marielle.g@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'marielle.g@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Marielle Gomez', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'marielle.g@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'marielle.g@gmail.com', 'Marielle Gomez', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: pia.s@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('pia.s@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'pia.s@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Pia Soriano', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'pia.s@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'pia.s@gmail.com', 'Pia Soriano', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: nadine.b@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('nadine.b@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'nadine.b@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Nadine Bernardo', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'nadine.b@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'nadine.b@gmail.com', 'Nadine Bernardo', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: andrea.c@yahoo.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('andrea.c@yahoo.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'andrea.c@yahoo.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Andrea Cruz', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'andrea.c@yahoo.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'andrea.c@yahoo.com', 'Andrea Cruz', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: iya.roxas@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('iya.roxas@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'iya.roxas@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Iya Roxas', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'iya.roxas@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'iya.roxas@gmail.com', 'Iya Roxas', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: sasha.e@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('sasha.e@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'sasha.e@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Sasha Evangelista', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'sasha.e@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'sasha.e@gmail.com', 'Sasha Evangelista', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: mika.santos@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('mika.santos@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'mika.santos@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Mika Santos', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'mika.santos@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'mika.santos@gmail.com', 'Mika Santos', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

  -- Account: rina.veloso@gmail.com (customer)
  select id into v_uid from auth.users where lower(email) = lower('rina.veloso@gmail.com') limit 1;
  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
      'rina.veloso@gmail.com', crypt('<SET_USER_PASSWORD>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', 'Rina Veloso', 'role', 'customer'),
      now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_uid, v_uid::text,
      jsonb_build_object('sub', v_uid::text, 'email', 'rina.veloso@gmail.com', 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    ) on conflict do nothing;
  end if;
  insert into public.profiles (id, email, name, role)
  values (v_uid, 'rina.veloso@gmail.com', 'Rina Veloso', 'customer')
  on conflict (id) do update set email = excluded.email, name = excluded.name, role = excluded.role;

end $$;

-- Upsert Studio orders (32 total: 29 paid/fulfilled = P126,400)
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-1', 'FT-84920',
  (select id from public.profiles where lower(email) = lower('sofia.zobel@gmail.com') limit 1),
  'Sofia Zobel', 'sofia.zobel@gmail.com', '+63 917 882 1923',
  'Unit 24B, Pacific Plaza Towers, Bonifacio Global City', 'Taguig', 'Metro Manila', '1634',
  'Please leave with reception if not home.', '[{"product_id":"prod-1","product_slug":"amara-linen-slip-dress","name":"Amara Linen Slip Dress","category":"clothing","size":"S","color":"Terracotta","quantity":1,"unit_price":4280,"line_total":4280,"image":"/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"},{"product_id":"prod-10","product_slug":"ondine-pearl-hoops","name":"Ondine Pearl Hoops","category":"jewelry","size":"One size","color":"Gold","quantity":1,"unit_price":1880,"line_total":1880,"image":"/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"}]'::jsonb, 6160, 0, 6160,
  'fulfilled', 'card', 'web', '2026-11-20', 2, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-2', 'FT-73912',
  (select id from public.profiles where lower(email) = lower('mikaela.s@outlook.com') limit 1),
  'Mikaela Santos', 'mikaela.s@outlook.com', '+63 918 234 5678',
  '14 Mahogany Street, Ayala Alabang Village', 'Muntinlupa', 'Metro Manila', '1780',
  '', '[{"product_id":"prod-4","product_slug":"elowen-wide-leg-trouser","name":"Elowen Wide-Leg Trouser","category":"bottoms","size":"M","color":"Sage","quantity":1,"unit_price":3980,"line_total":3980,"image":"/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"}]'::jsonb, 3980, 0, 3980,
  'paid', 'bank_transfer', 'mobile', '2026-11-24', 1, 'Packed'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-3', 'FT-62819',
  (select id from public.profiles where lower(email) = lower('camille.reyes@gmail.com') limit 1),
  'Camille Reyes', 'camille.reyes@gmail.com', '+63 920 334 1122',
  '88 Escario Central, Gorordo Ave', 'Cebu City', 'Cebu', '6000',
  'Call before delivering.', '[{"product_id":"prod-7","product_slug":"cove-leather-shoulder-bag","name":"Cove Leather Shoulder Bag","category":"bags","size":"One size","color":"Espresso","quantity":1,"unit_price":6480,"line_total":6480,"image":"/assets/bcb818a22c1840863a7dc2ae6cc579bd_generated_b3ccd7ca.png"}]'::jsonb, 6480, 0, 6480,
  'fulfilled', 'card', 'web', '2026-11-15', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-4', 'FT-51923',
  (select id from public.profiles where lower(email) = lower('bea.valdes@studio.ph') limit 1),
  'Bea Valdes', 'bea.valdes@studio.ph', '+63 917 555 4321',
  'Atelier 3, Legaspi Village', 'Makati', 'Metro Manila', '1229',
  '', '[{"product_id":"prod-2","product_slug":"sienne-knit-cardigan","name":"Sienne Knit Cardigan","category":"clothing","size":"S","color":"Dusty Rose","quantity":1,"unit_price":3480,"line_total":3480,"image":"/assets/c9e88a567cd5a3cdeef9f012d70212ca_generated_1d84c8d9.png"},{"product_id":"prod-8","product_slug":"lune-suede-mule","name":"Lune Suede Mule","category":"footwear","size":"38","color":"Terracotta","quantity":1,"unit_price":4880,"line_total":4880,"image":"/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"}]'::jsonb, 8360, 0, 8360,
  'fulfilled', 'card', 'studio', '2026-11-10', 2, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-5', 'FT-48201',
  (select id from public.profiles where lower(email) = lower('kaye.m@gmail.com') limit 1),
  'Kaye Morales', 'kaye.m@gmail.com', '+63 922 881 7766',
  'Poblacion Uno', 'Davao City', 'Davao del Sur', '8000',
  'Cash on delivery.', '[{"product_id":"prod-10","product_slug":"ondine-pearl-hoops","name":"Ondine Pearl Hoops","category":"jewelry","size":"One size","color":"Gold","quantity":1,"unit_price":1880,"line_total":1880,"image":"/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"}]'::jsonb, 1880, 150, 2030,
  'pending', 'cash_on_delivery', 'mobile', '2026-11-28', 1, 'Placed'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-6', 'FT-39182',
  (select id from public.profiles where lower(email) = lower('trina.lopez@yahoo.com') limit 1),
  'Trina Lopez', 'trina.lopez@yahoo.com', '+63 917 123 9988',
  '29 Orchard Road, Nuvali', 'Santa Rosa', 'Laguna', '4026',
  '', '[{"product_id":"prod-6","product_slug":"adele-woven-tote","name":"Adele Woven Tote","category":"bags","size":"One size","color":"Natural","quantity":1,"unit_price":3880,"line_total":3880,"image":"/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png"}]'::jsonb, 3880, 0, 3880,
  'paid', 'e_wallet', 'web', '2026-11-22', 1, 'Packed'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-7', 'FT-28471',
  (select id from public.profiles where lower(email) = lower('patricia.ong@gmail.com') limit 1),
  'Patricia Ong', 'patricia.ong@gmail.com', '+63 917 772 1100',
  'Villa Angela Subd.', 'Bacolod', 'Negros Occidental', '6100',
  '', '[{"product_id":"prod-9","product_slug":"harlow-ballet-flat","name":"Harlow Ballet Flat","category":"footwear","size":"37","color":"Dusty Rose","quantity":1,"unit_price":3680,"line_total":3680,"image":"/assets/9a48ec03182f612eb5b74b959a24a60f_generated_59f70c08.png"}]'::jsonb, 3680, 0, 3680,
  'fulfilled', 'card', 'web', '2026-11-18', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-8', 'FT-19284',
  (select id from public.profiles where lower(email) = lower('aya.diaz@gmail.com') limit 1),
  'Aya Diaz', 'aya.diaz@gmail.com', '+63 917 662 3344',
  'Camp John Hay', 'Baguio', 'Benguet', '2600',
  '', '[{"product_id":"prod-2","product_slug":"sienne-knit-cardigan","name":"Sienne Knit Cardigan","category":"clothing","size":"M","color":"Sage","quantity":1,"unit_price":3480,"line_total":3480,"image":"/assets/c9e88a567cd5a3cdeef9f012d70212ca_generated_1d84c8d9.png"}]'::jsonb, 3480, 0, 3480,
  'fulfilled', 'card', 'mobile', '2026-10-30', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-9', 'FT-91823',
  (select id from public.profiles where lower(email) = lower('lena.a@gmail.com') limit 1),
  'Lena Alcantara', 'lena.a@gmail.com', '+63 918 334 2211',
  'Palma Gil St', 'Davao City', 'Davao del Sur', '8000',
  '', '[{"product_id":"prod-3","product_slug":"mira-cotton-blouse","name":"Mira Cotton Blouse","category":"clothing","size":"S","color":"Alabaster","quantity":1,"unit_price":2690,"line_total":2690,"image":"/assets/b7af675da3a0923cd7d531a2454c4f3c_generated_5a95f27e.png"}]'::jsonb, 2690, 0, 2690,
  'fulfilled', 'e_wallet', 'web', '2026-10-15', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-10', 'FT-82736',
  (select id from public.profiles where lower(email) = lower('bianca.p@gmail.com') limit 1),
  'Bianca Pangilinan', 'bianca.p@gmail.com', '+63 920 445 1199',
  'Salcedo Village', 'Makati', 'Metro Manila', '1227',
  '', '[{"product_id":"prod-5","product_slug":"juno-pleated-mini-skirt","name":"Juno Pleated Mini Skirt","category":"bottoms","size":"S","color":"Espresso","quantity":1,"unit_price":2980,"line_total":2980,"image":"/assets/9c126a5cfd48018ab4952939d58c3b12_generated_ff58f37e.png"}]'::jsonb, 2980, 0, 2980,
  'cancelled', 'cash_on_delivery', 'mobile', '2026-10-04', 1, 'Placed'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-11', 'FT-71625',
  (select id from public.profiles where lower(email) = lower('mia.roxas@ph.corp') limit 1),
  'Mia Roxas', 'mia.roxas@ph.corp', '+63 917 554 9911',
  'Greenmeadows Subd', 'Quezon City', 'Metro Manila', '1110',
  '', '[{"product_id":"prod-11","product_slug":"vesper-layered-necklace","name":"Vesper Layered Necklace","category":"jewelry","size":"One size","color":"Gold","quantity":2,"unit_price":1980,"line_total":3960,"image":"/assets/8a30d02625a0e92f49ae1ca31ba602a4_generated_5aaf8fb0.png"}]'::jsonb, 3960, 0, 3960,
  'fulfilled', 'card', 'web', '2026-09-21', 2, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-12', 'FT-62514',
  (select id from public.profiles where lower(email) = lower('chloe.navarro@gmail.com') limit 1),
  'Chloe Navarro', 'chloe.navarro@gmail.com', '+63 917 332 9900',
  'Pueblo de Panay', 'Iloilo City', 'Iloilo', '5000',
  '', '[{"product_id":"prod-8","product_slug":"lune-suede-mule","name":"Lune Suede Mule","category":"footwear","size":"39","color":"Terracotta","quantity":1,"unit_price":4880,"line_total":4880,"image":"/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"}]'::jsonb, 4880, 0, 4880,
  'fulfilled', 'bank_transfer', 'web', '2026-09-11', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-13', 'FT-53421',
  (select id from public.profiles where lower(email) = lower('dani.c@gmail.com') limit 1),
  'Dani Crisostomo', 'dani.c@gmail.com', '+63 919 443 2211',
  'San Fernando', 'San Fernando', 'Pampanga', '2000',
  '', '[{"product_id":"prod-1","product_slug":"amara-linen-slip-dress","name":"Amara Linen Slip Dress","category":"clothing","size":"M","color":"Alabaster","quantity":1,"unit_price":4280,"line_total":4280,"image":"/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"}]'::jsonb, 4280, 0, 4280,
  'refunded', 'card', 'web', '2026-08-25', 1, 'Placed'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-14', 'FT-44312',
  (select id from public.profiles where lower(email) = lower('marielle.g@gmail.com') limit 1),
  'Marielle Gomez', 'marielle.g@gmail.com', '+63 917 222 3456',
  'Coron Town Proper', 'Coron', 'Palawan', '5316',
  '', '[{"product_id":"prod-7","product_slug":"cove-leather-shoulder-bag","name":"Cove Leather Shoulder Bag","category":"bags","size":"One size","color":"Terracotta","quantity":1,"unit_price":6480,"line_total":6480,"image":"/assets/bcb818a22c1840863a7dc2ae6cc579bd_generated_b3ccd7ca.png"}]'::jsonb, 6480, 0, 6480,
  'fulfilled', 'card', 'mobile', '2026-08-14', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-15', 'FT-35201',
  (select id from public.profiles where lower(email) = lower('sofia.zobel@gmail.com') limit 1),
  'Sofia Zobel', 'sofia.zobel@gmail.com', '+63 917 882 1923',
  'Unit 24B, Pacific Plaza Towers, Bonifacio Global City', 'Taguig', 'Metro Manila', '1634',
  '', '[{"product_id":"prod-4","product_slug":"elowen-wide-leg-trouser","name":"Elowen Wide-Leg Trouser","category":"bottoms","size":"S","color":"Espresso","quantity":1,"unit_price":3980,"line_total":3980,"image":"/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"}]'::jsonb, 3980, 0, 3980,
  'fulfilled', 'card', 'web', '2026-07-29', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-16', 'FT-26192',
  (select id from public.profiles where lower(email) = lower('pia.s@gmail.com') limit 1),
  'Pia Soriano', 'pia.s@gmail.com', '+63 918 776 2211',
  'Lipa City Proper', 'Lipa', 'Batangas', '4217',
  '', '[{"product_id":"prod-9","product_slug":"harlow-ballet-flat","name":"Harlow Ballet Flat","category":"footwear","size":"38","color":"Dusty Rose","quantity":1,"unit_price":3680,"line_total":3680,"image":"/assets/9a48ec03182f612eb5b74b959a24a60f_generated_59f70c08.png"}]'::jsonb, 3680, 0, 3680,
  'fulfilled', 'e_wallet', 'mobile', '2026-07-12', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-17', 'FT-17083',
  (select id from public.profiles where lower(email) = lower('nadine.b@gmail.com') limit 1),
  'Nadine Bernardo', 'nadine.b@gmail.com', '+63 917 990 1234',
  'Hillsborough Alabang', 'Muntinlupa', 'Metro Manila', '1770',
  '', '[{"product_id":"prod-3","product_slug":"mira-cotton-blouse","name":"Mira Cotton Blouse","category":"clothing","size":"M","color":"Alabaster","quantity":1,"unit_price":2690,"line_total":2690,"image":"/assets/b7af675da3a0923cd7d531a2454c4f3c_generated_5a95f27e.png"},{"product_id":"prod-10","product_slug":"ondine-pearl-hoops","name":"Ondine Pearl Hoops","category":"jewelry","size":"One size","color":"Gold","quantity":1,"unit_price":1880,"line_total":1880,"image":"/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"}]'::jsonb, 4570, 0, 4570,
  'fulfilled', 'card', 'web', '2026-06-20', 2, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-18', 'FT-98174',
  (select id from public.profiles where lower(email) = lower('andrea.c@yahoo.com') limit 1),
  'Andrea Cruz', 'andrea.c@yahoo.com', '+63 917 665 4433',
  'Capitol Hills', 'Cebu City', 'Cebu', '6000',
  '', '[{"product_id":"prod-6","product_slug":"adele-woven-tote","name":"Adele Woven Tote","category":"bags","size":"One size","color":"Natural","quantity":1,"unit_price":3880,"line_total":3880,"image":"/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png"}]'::jsonb, 3880, 0, 3880,
  'fulfilled', 'bank_transfer', 'web', '2026-06-05', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-19', 'FT-89265',
  (select id from public.profiles where lower(email) = lower('camille.reyes@gmail.com') limit 1),
  'Camille Reyes', 'camille.reyes@gmail.com', '+63 920 334 1122',
  '88 Escario Central, Gorordo Ave', 'Cebu City', 'Cebu', '6000',
  '', '[{"product_id":"prod-1","product_slug":"amara-linen-slip-dress","name":"Amara Linen Slip Dress","category":"clothing","size":"M","color":"Terracotta","quantity":1,"unit_price":4280,"line_total":4280,"image":"/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"}]'::jsonb, 4280, 0, 4280,
  'fulfilled', 'card', 'mobile', '2026-05-18', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-20', 'FT-70356',
  (select id from public.profiles where lower(email) = lower('iya.roxas@gmail.com') limit 1),
  'Iya Roxas', 'iya.roxas@gmail.com', '+63 918 991 2233',
  'Pueblo de Oro', 'Cagayan de Oro', 'Misamis Oriental', '9000',
  '', '[{"product_id":"prod-10","product_slug":"ondine-pearl-hoops","name":"Ondine Pearl Hoops","category":"jewelry","size":"One size","color":"Gold","quantity":1,"unit_price":1880,"line_total":1880,"image":"/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"}]'::jsonb, 1880, 150, 2030,
  'fulfilled', 'cash_on_delivery', 'web', '2026-05-02', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-21', 'FT-61447',
  (select id from public.profiles where lower(email) = lower('sasha.e@gmail.com') limit 1),
  'Sasha Evangelista', 'sasha.e@gmail.com', '+63 917 444 8877',
  'Bel-Air Village', 'Makati', 'Metro Manila', '1209',
  '', '[{"product_id":"prod-4","product_slug":"elowen-wide-leg-trouser","name":"Elowen Wide-Leg Trouser","category":"bottoms","size":"S","color":"Sage","quantity":1,"unit_price":3980,"line_total":3980,"image":"/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"},{"product_id":"prod-3","product_slug":"mira-cotton-blouse","name":"Mira Cotton Blouse","category":"clothing","size":"S","color":"Alabaster","quantity":1,"unit_price":2690,"line_total":2690,"image":"/assets/b7af675da3a0923cd7d531a2454c4f3c_generated_5a95f27e.png"}]'::jsonb, 6670, 0, 6670,
  'fulfilled', 'card', 'studio', '2026-04-22', 2, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-22', 'FT-52538',
  (select id from public.profiles where lower(email) = lower('mika.santos@gmail.com') limit 1),
  'Mika Santos', 'mika.santos@gmail.com', '+63 920 119 8833',
  'San Agustin', 'Malolos', 'Bulacan', '3000',
  '', '[{"product_id":"prod-2","product_slug":"sienne-knit-cardigan","name":"Sienne Knit Cardigan","category":"clothing","size":"L","color":"Dusty Rose","quantity":1,"unit_price":3480,"line_total":3480,"image":"/assets/c9e88a567cd5a3cdeef9f012d70212ca_generated_1d84c8d9.png"}]'::jsonb, 3480, 0, 3480,
  'fulfilled', 'e_wallet', 'web', '2026-04-09', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-23', 'FT-43629',
  (select id from public.profiles where lower(email) = lower('bea.valdes@studio.ph') limit 1),
  'Bea Valdes', 'bea.valdes@studio.ph', '+63 917 555 4321',
  'Atelier 3, Legaspi Village', 'Makati', 'Metro Manila', '1229',
  '', '[{"product_id":"prod-7","product_slug":"cove-leather-shoulder-bag","name":"Cove Leather Shoulder Bag","category":"bags","size":"One size","color":"Espresso","quantity":1,"unit_price":6480,"line_total":6480,"image":"/assets/bcb818a22c1840863a7dc2ae6cc579bd_generated_b3ccd7ca.png"}]'::jsonb, 6480, 0, 6480,
  'fulfilled', 'card', 'web', '2026-03-25', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-24', 'FT-34710',
  (select id from public.profiles where lower(email) = lower('patricia.ong@gmail.com') limit 1),
  'Patricia Ong', 'patricia.ong@gmail.com', '+63 917 772 1100',
  'Villa Angela Subd.', 'Bacolod', 'Negros Occidental', '6100',
  '', '[{"product_id":"prod-1","product_slug":"amara-linen-slip-dress","name":"Amara Linen Slip Dress","category":"clothing","size":"M","color":"Terracotta","quantity":1,"unit_price":4280,"line_total":4280,"image":"/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"}]'::jsonb, 4280, 0, 4280,
  'fulfilled', 'card', 'web', '2026-03-12', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-25', 'FT-25801',
  (select id from public.profiles where lower(email) = lower('kaye.m@gmail.com') limit 1),
  'Kaye Morales', 'kaye.m@gmail.com', '+63 922 881 7766',
  'Poblacion Uno', 'Davao City', 'Davao del Sur', '8000',
  '', '[{"product_id":"prod-8","product_slug":"lune-suede-mule","name":"Lune Suede Mule","category":"footwear","size":"37","color":"Terracotta","quantity":1,"unit_price":4880,"line_total":4880,"image":"/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"}]'::jsonb, 4880, 0, 4880,
  'fulfilled', 'bank_transfer', 'web', '2026-02-28', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-26', 'FT-16992',
  (select id from public.profiles where lower(email) = lower('rina.veloso@gmail.com') limit 1),
  'Rina Veloso', 'rina.veloso@gmail.com', '+63 917 881 0022',
  'Antipolo Hills', 'Antipolo', 'Rizal', '1870',
  '', '[{"product_id":"prod-11","product_slug":"vesper-layered-necklace","name":"Vesper Layered Necklace","category":"jewelry","size":"One size","color":"Gold","quantity":1,"unit_price":1980,"line_total":1980,"image":"/assets/8a30d02625a0e92f49ae1ca31ba602a4_generated_5aaf8fb0.png"}]'::jsonb, 1980, 150, 2130,
  'fulfilled', 'cash_on_delivery', 'mobile', '2026-02-14', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-27', 'FT-07083',
  (select id from public.profiles where lower(email) = lower('sofia.zobel@gmail.com') limit 1),
  'Sofia Zobel', 'sofia.zobel@gmail.com', '+63 917 882 1923',
  'Unit 24B, Pacific Plaza Towers, Bonifacio Global City', 'Taguig', 'Metro Manila', '1634',
  '', '[{"product_id":"prod-6","product_slug":"adele-woven-tote","name":"Adele Woven Tote","category":"bags","size":"One size","color":"Natural","quantity":1,"unit_price":3880,"line_total":3880,"image":"/assets/3e6cee687d9043dff2be2d7086732280_generated_f8ebef04.png"}]'::jsonb, 3880, 0, 3880,
  'fulfilled', 'card', 'web', '2026-01-20', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-28', 'FT-98175',
  (select id from public.profiles where lower(email) = lower('lena.a@gmail.com') limit 1),
  'Lena Alcantara', 'lena.a@gmail.com', '+63 918 334 2211',
  'Palma Gil St', 'Davao City', 'Davao del Sur', '8000',
  '', '[{"product_id":"prod-1","product_slug":"amara-linen-slip-dress","name":"Amara Linen Slip Dress","category":"clothing","size":"XS","color":"Terracotta","quantity":1,"unit_price":4280,"line_total":4280,"image":"/assets/3e16ff8dea6796e9d9ce5ba607a11905_generated_3baffef2.png"}]'::jsonb, 4280, 0, 4280,
  'fulfilled', 'bank_transfer', 'web', '2026-01-08', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-29', 'FT-89266',
  (select id from public.profiles where lower(email) = lower('chloe.navarro@gmail.com') limit 1),
  'Chloe Navarro', 'chloe.navarro@gmail.com', '+63 917 332 9900',
  'Pueblo de Panay', 'Iloilo City', 'Iloilo', '5000',
  '', '[{"product_id":"prod-5","product_slug":"juno-pleated-mini-skirt","name":"Juno Pleated Mini Skirt","category":"bottoms","size":"M","color":"Espresso","quantity":1,"unit_price":2980,"line_total":2980,"image":"/assets/9c126a5cfd48018ab4952939d58c3b12_generated_ff58f37e.png"}]'::jsonb, 2980, 0, 2980,
  'fulfilled', 'e_wallet', 'mobile', '2025-12-18', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-30', 'FT-70357',
  (select id from public.profiles where lower(email) = lower('aya.diaz@gmail.com') limit 1),
  'Aya Diaz', 'aya.diaz@gmail.com', '+63 917 662 3344',
  'Camp John Hay', 'Baguio', 'Benguet', '2600',
  '', '[{"product_id":"prod-4","product_slug":"elowen-wide-leg-trouser","name":"Elowen Wide-Leg Trouser","category":"bottoms","size":"M","color":"Sage","quantity":1,"unit_price":3980,"line_total":3980,"image":"/assets/40a8f37430e0728447665ecb6b0ad68c_generated_2c85c5f8.png"}]'::jsonb, 3980, 0, 3980,
  'fulfilled', 'card', 'web', '2025-12-05', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-31', 'FT-61448',
  (select id from public.profiles where lower(email) = lower('nadine.b@gmail.com') limit 1),
  'Nadine Bernardo', 'nadine.b@gmail.com', '+63 917 990 1234',
  'Hillsborough Alabang', 'Muntinlupa', 'Metro Manila', '1770',
  '', '[{"product_id":"prod-8","product_slug":"lune-suede-mule","name":"Lune Suede Mule","category":"footwear","size":"38","color":"Terracotta","quantity":1,"unit_price":4880,"line_total":4880,"image":"/assets/cfc07a832d1b86435151b9bab8732521_generated_a888c13c.png"}]'::jsonb, 4880, 0, 4880,
  'fulfilled', 'card', 'studio', '2025-11-26', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;
insert into public.orders (
  id, order_number, user_id, customer_name, customer_email, customer_phone,
  address, city, province, postal_code, notes, items, subtotal, shipping, total,
  status, payment_method, channel, order_date, item_count, fulfilment_stage
) values (
  'ord-32', 'FT-52539',
  (select id from public.profiles where lower(email) = lower('marielle.g@gmail.com') limit 1),
  'Marielle Gomez', 'marielle.g@gmail.com', '+63 917 222 3456',
  'Coron Town Proper', 'Coron', 'Palawan', '5316',
  '', '[{"product_id":"prod-10","product_slug":"ondine-pearl-hoops","name":"Ondine Pearl Hoops","category":"jewelry","size":"One size","color":"Gold","quantity":1,"unit_price":1880,"line_total":1880,"image":"/assets/1dbf0e06b277843b453b9baf97ccf406_generated_46f21508.png"}]'::jsonb, 1880, 150, 2030,
  'fulfilled', 'cash_on_delivery', 'web', '2025-11-14', 1, 'Delivered'
) on conflict (id) do update set
  user_id = excluded.user_id, items = excluded.items, subtotal = excluded.subtotal,
  shipping = excluded.shipping, total = excluded.total, status = excluded.status,
  order_date = excluded.order_date, item_count = excluded.item_count, fulfilment_stage = excluded.fulfilment_stage;

-- Sync pending return & damage records to match /studio/returns
insert into public.return_damages (id, order_number, sku, product_id, product_name, type, qty, reason, disposition, status, refund_amount, created_at)
values
  ('rd-101', 'FT-71829', 'FIT-101', 'prod-1', 'Amara Linen Slip Dress', 'return', 1, 'Size exchange (S -> M)', 'Restock', 'Pending', 0, '2026-12-10T10:15:00Z'),
  ('rd-102', 'FT-68204', 'FIT-108', 'prod-8', 'Lune Suede Mule', 'damage', 1, 'Heel scuff in transit', 'Write-off', 'Approved', 4880, '2026-12-08T16:40:00Z')
on conflict (id) do update set status = excluded.status, disposition = excluded.disposition, refund_amount = excluded.refund_amount;

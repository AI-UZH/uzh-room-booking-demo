-- Booking rule hardening (found during the UZH design / clean-up pass).
--
-- 1. create_booking(): p_instant used to confirm ANY booking immediately,
--    so a member could skip approval for the Aula, Lichthof, etc. just by
--    calling the RPC with p_instant = true. Approval is now always decided
--    from the room's own requires_approval flag; p_instant is kept only so
--    existing callers don't break, and is ignored.
-- 2. create_booking(): rejects slots that have already started (Zurich
--    time), end-before-start, and more attendees than the room has seats,
--    with messages a non-technical person can act on.
-- 3. decide_booking(): only *pending* requests can be decided. Before, an
--    approver could "approve" a cancelled or rejected booking and bring it
--    back to life — possibly on top of a newer booking for the same slot.

create or replace function public.create_booking(
  p_room_id uuid,
  p_date date,
  p_start_time time,
  p_end_time time,
  p_attendees int default null,
  p_purpose text default null,
  p_instant boolean default false,
  p_event_request jsonb default null
)
returns bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requires_approval boolean;
  v_capacity int;
  v_status booking_status;
  v_row bookings;
begin
  if current_user_role() is null then
    raise exception 'Sign in to book a room';
  end if;

  select requires_approval, capacity into v_requires_approval, v_capacity
  from rooms where id = p_room_id and is_active;

  if v_requires_approval is null then
    raise exception 'Room not found or no longer bookable';
  end if;

  if p_end_time <= p_start_time then
    raise exception 'End time must be after start time';
  end if;

  if (p_date + p_start_time) <= (now() at time zone 'Europe/Zurich') then
    raise exception 'That time has already passed. Please choose a later time.';
  end if;

  if p_attendees is not null and p_attendees > v_capacity then
    raise exception 'This room has seats for % people', v_capacity;
  end if;

  v_status := case when v_requires_approval then 'pending' else 'confirmed' end;

  insert into bookings (room_id, user_id, date, start_time, end_time, attendees, purpose, status, event_request)
  values (p_room_id, auth.uid(), p_date, p_start_time, p_end_time, p_attendees, p_purpose, v_status, p_event_request)
  returning * into v_row;

  return v_row;
exception
  when exclusion_violation then
    raise exception 'This room is already booked for that time';
end;
$$;

revoke all on function public.create_booking from public;
grant execute on function public.create_booking to authenticated;

create or replace function public.decide_booking(
  p_booking_id uuid,
  p_status booking_status,
  p_note text default null
)
returns bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row bookings;
begin
  if current_user_role() not in ('approver', 'admin', 'super_admin') then
    raise exception 'Not authorized to decide on bookings';
  end if;
  if p_status not in ('confirmed', 'rejected') then
    raise exception 'Decision must be confirmed or rejected';
  end if;

  update bookings
  set status = p_status, decided_by = auth.uid(), decided_at = now(), decision_note = p_note
  where id = p_booking_id
    and status = 'pending'
  returning * into v_row;

  if v_row is null then
    raise exception 'Booking not found or no longer waiting for a decision';
  end if;

  return v_row;
exception
  when exclusion_violation then
    raise exception 'This room is already booked for that time';
end;
$$;

revoke all on function public.decide_booking from public;
grant execute on function public.decide_booking to authenticated;

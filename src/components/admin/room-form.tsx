"use client";

import { cloneElement, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { Callout } from "@/components/explainer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createRoomAction, updateRoomAction, type RoomFormInput } from "@/actions/room-actions";
import type { BuildingOption } from "@/lib/data/rooms";
import type { RoomType, Room } from "@/lib/rooms";

interface RoomFormProps {
  buildings: BuildingOption[];
  roomTypes: RoomType[];
  roomTypeIdBySlug: Record<string, string>;
  existing?: Room;
  onSaved: () => void;
  onCancel: () => void;
}

const emptyState = {
  code: "",
  name: "",
  shortCode: "",
  buildingId: "",
  roomTypeSlug: "",
  capacity: "",
  description: "",
  imageUrl: "",
  imageAlt: "",
  requiresApproval: false,
  wheelchairAccessible: true,
  hearingLoop: false,
  hasProjector: true,
  hasWhiteboard: true,
  hasVideoConferencing: false,
  hasNaturalLight: true,
  features: "",
};

export function RoomForm({
  buildings,
  roomTypes,
  roomTypeIdBySlug,
  existing,
  onSaved,
  onCancel,
}: RoomFormProps) {
  const [form, setForm] = useState(() =>
    existing
      ? {
          code: existing.code,
          name: existing.name,
          shortCode: existing.shortCode,
          buildingId: existing.buildingId,
          roomTypeSlug: existing.roomType?.slug ?? "",
          capacity: String(existing.capacity),
          description: existing.description,
          imageUrl: existing.image,
          imageAlt: existing.imageAlt,
          requiresApproval: existing.requiresApproval,
          wheelchairAccessible: existing.accessibility.wheelchairAccessible,
          hearingLoop: existing.accessibility.hearingLoop,
          hasProjector: existing.amenities.projector,
          hasWhiteboard: existing.amenities.whiteboard,
          hasVideoConferencing: existing.amenities.videoConferencing,
          hasNaturalLight: existing.amenities.naturalLight,
          features: existing.features.join(", "),
        }
      : emptyState,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async () => {
    const capacity = Number(form.capacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      setError("Please enter the number of seats as a whole number, e.g. 40.");
      return;
    }
    if (form.imageUrl.trim() && !form.imageUrl.trim().startsWith("/")) {
      setError("The photo must be a file in this app, starting with “/images/…”. Leave it empty to show a placeholder.");
      return;
    }
    setSaving(true);
    setError(null);

    const input: Partial<RoomFormInput> = {
      code: form.code.trim(),
      name: form.name.trim(),
      short_code: form.shortCode.trim() || form.code.trim(),
      building_id: form.buildingId,
      room_type_id: form.roomTypeSlug ? roomTypeIdBySlug[form.roomTypeSlug] ?? null : null,
      capacity,
      description: form.description.trim(),
      image_url: form.imageUrl.trim(),
      image_alt: form.imageAlt.trim() || form.name.trim(),
      requires_approval: form.requiresApproval,
      wheelchair_accessible: form.wheelchairAccessible,
      hearing_loop: form.hearingLoop,
      has_projector: form.hasProjector,
      has_whiteboard: form.hasWhiteboard,
      has_video_conferencing: form.hasVideoConferencing,
      has_natural_light: form.hasNaturalLight,
      features: form.features
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean),
    };

    const result = existing
      ? await updateRoomAction(existing.id, input)
      : await createRoomAction(input as RoomFormInput);

    setSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    toast.success(existing ? "Room updated" : "Room created");
    onSaved();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Code (slug)" hint="Lower case, used in links, e.g. hah-e-03">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="hah-e-03" />
        </Field>
        <Field label="Short code" hint="As shown on signs, e.g. HAH-E-03">
          <Input
            value={form.shortCode}
            onChange={(e) => set("shortCode", e.target.value)}
            placeholder="HAH-E-03"
          />
        </Field>
      </div>

      <Field label="Name">
        <Input
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="HAH-E-03 Hörsaal"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Building">
          <Select value={form.buildingId} onValueChange={(v) => set("buildingId", v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a building" />
            </SelectTrigger>
            <SelectContent>
              {buildings.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Room type">
          <Select value={form.roomTypeSlug} onValueChange={(v) => set("roomTypeSlug", v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a type" />
            </SelectTrigger>
            <SelectContent>
              {roomTypes.map((rt) => (
                <SelectItem key={rt.slug} value={rt.slug}>
                  {rt.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <Field label="Number of seats">
        <Input
          type="number"
          min={1}
          value={form.capacity}
          onChange={(e) => set("capacity", e.target.value)}
        />
      </Field>

      <Field label="Description">
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          className="w-full resize-y border border-input bg-white px-3.5 py-2.5 text-base text-uzh-ink outline-none focus-visible:border-uzh-blue focus-visible:outline-2 focus-visible:outline-uzh-blue"
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Photo (file path)" hint="Leave empty to show a placeholder">
          <Input value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="/images/rooms/…/1.jpg" />
        </Field>
        <Field label="Photo description" hint="Read aloud to blind visitors">
          <Input value={form.imageAlt} onChange={(e) => set("imageAlt", e.target.value)} />
        </Field>
      </div>

      <Field label="Features" hint="Separate with commas, e.g. Tiered seating, Lecture capture">
        <Input
          value={form.features}
          onChange={(e) => set("features", e.target.value)}
          placeholder="Tiered seating, Lecture capture"
        />
      </Field>

      <fieldset className="grid grid-cols-1 gap-x-6 gap-y-3 bg-uzh-tint p-4 sm:grid-cols-2">
        <legend className="sr-only">Settings and equipment</legend>
        <ToggleField
          label="Bookings need approval by a room manager"
          checked={form.requiresApproval}
          onChange={(v) => set("requiresApproval", v)}
        />
        <ToggleField
          label="Step-free access"
          checked={form.wheelchairAccessible}
          onChange={(v) => set("wheelchairAccessible", v)}
        />
        <ToggleField label="Hearing loop" checked={form.hearingLoop} onChange={(v) => set("hearingLoop", v)} />
        <ToggleField label="Projector" checked={form.hasProjector} onChange={(v) => set("hasProjector", v)} />
        <ToggleField label="Whiteboard" checked={form.hasWhiteboard} onChange={(v) => set("hasWhiteboard", v)} />
        <ToggleField
          label="Video conferencing"
          checked={form.hasVideoConferencing}
          onChange={(v) => set("hasVideoConferencing", v)}
        />
        <ToggleField
          label="Daylight"
          checked={form.hasNaturalLight}
          onChange={(v) => set("hasNaturalLight", v)}
        />
      </fieldset>

      {error && (
        <Callout tone="important" title="Please check this">
          {error}
        </Callout>
      )}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button
          onClick={() => void handleSubmit()}
          disabled={saving || !form.code || !form.name || !form.buildingId}
        >
          {saving ? "Saving…" : existing ? "Save changes" : "Create room"}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactElement }) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5 block text-base font-semibold text-uzh-ink">
        {label}
      </Label>
      {cloneElement(children as React.ReactElement<{ id?: string }>, { id })}
      {hint && <p className="mt-1 text-sm text-uzh-body">{hint}</p>}
    </div>
  );
}

function ToggleField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <CheckboxField id={id} checked={checked} onChange={onChange}>
      {label}
    </CheckboxField>
  );
}

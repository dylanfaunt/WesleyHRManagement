import type { MinistryAreaRow } from "@/lib/types";

interface MinistryAreaCheckboxesProps {
  areas: MinistryAreaRow[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function MinistryAreaCheckboxes({ areas, selectedIds, onChange }: MinistryAreaCheckboxesProps) {
  function toggle(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  if (areas.length === 0) {
    return <p className="text-sm text-brand">No ministry areas set up yet.</p>;
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium text-brand-dark">Ministry areas</span>
      <div className="grid grid-cols-2 gap-x-2 gap-y-1">
        {areas.map((area) => (
          <label key={area.id} className="flex items-center gap-2 text-sm text-brand-dark">
            <input
              type="checkbox"
              checked={selectedIds.includes(area.id)}
              onChange={() => toggle(area.id)}
            />
            {area.name}
          </label>
        ))}
      </div>
    </div>
  );
}

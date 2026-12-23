import type { DesignPreference } from '#/lib/design.ts'
import { DESIGNS } from '#/lib/design.ts'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select.tsx'

export function DesignSelect({
  value,
  onChange,
}: {
  value: DesignPreference
  onChange: (design: DesignPreference) => void
}) {
  return (
    <Select
      value={value}
      onValueChange={(next) => onChange(next as DesignPreference)}
    >
      <SelectTrigger aria-label="Design" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="auto">Site default</SelectItem>
          {DESIGNS.map(({ id, label }) => (
            <SelectItem key={id} value={id}>
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

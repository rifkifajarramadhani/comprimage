import FileDown from 'lucide-react/icons/file-down'
import ImageUpscale from 'lucide-react/icons/image-upscale'
import Info from 'lucide-react/icons/info'
import Layers3 from 'lucide-react/icons/layers-3'
import Maximize2 from 'lucide-react/icons/maximize-2'
import Repeat2 from 'lucide-react/icons/repeat-2'
import Settings from 'lucide-react/icons/settings'

export const PRIMARY_NAV = [
  { to: '/resize', label: 'Resize', icon: Maximize2 },
  { to: '/upscale', label: 'Upscale', icon: ImageUpscale },
  { to: '/compress', label: 'Compress', icon: FileDown },
  { to: '/convert', label: 'Convert', icon: Repeat2 },
  { to: '/batch', label: 'Batch', icon: Layers3 },
] as const

export const SECONDARY_NAV = [
  { to: '/about', label: 'About', icon: Info },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const

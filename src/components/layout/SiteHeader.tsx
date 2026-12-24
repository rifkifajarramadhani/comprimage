import { Link, useLocation } from '@tanstack/react-router'
import { lazy, Suspense, useRef, useState } from 'react'
import Menu from 'lucide-react/icons/menu'
import { Container } from './Container.tsx'
import { ThemeSwitch } from './ThemeSwitch.tsx'
import { PRIMARY_NAV, SECONDARY_NAV } from './navigation.ts'
import { Button } from '#/components/ui/button.tsx'
import { useNavMarker } from '#/hooks/use-nav-marker.ts'

// Keep the menu and its positioning code out of the initial page assets.
const MobileNavigation = lazy(() => import('./MobileNavigation.tsx'))

function NavLink({
  item,
}: {
  item: (typeof PRIMARY_NAV)[number] | (typeof SECONDARY_NAV)[number]
}) {
  return (
    <Link
      to={item.to}
      data-slot="nav-link"
      className="group relative isolate flex h-14 items-center px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring/30 terminal:outline-none blocks:mt-3.5 blocks:h-[3.125rem] blocks:px-5 blocks:pb-0.5 blocks:focus-visible:ring-0 blocks:focus-visible:-outline-offset-3 blocks:max-[1152px]:px-3"
      activeProps={{ className: 'font-semibold text-brand blocks:text-ink' }}
      inactiveProps={{
        className:
          'font-medium text-muted-foreground hover:text-foreground focus-visible:text-foreground blocks:text-white blocks:hover:bg-white/14',
      }}
    >
      {/* Blocks draws the whole tab, which slides to the tool you open. */}
      <span
        data-slot="nav-marker"
        className="invisible absolute inset-x-3 bottom-0 -z-1 h-0.5 origin-left bg-primary group-aria-[current=page]:visible blocks:inset-0 blocks:h-auto blocks:bg-background"
        aria-hidden
      />
      {item.label}
    </Link>
  )
}

export function SiteHeader() {
  const [menuRequest, setMenuRequest] = useState<'pointer' | 'keyboard' | null>(
    null,
  )
  const headerRef = useRef<HTMLElement>(null)
  useNavMarker(
    headerRef,
    useLocation({ select: (location) => location.pathname }),
  )
  const menuTrigger = (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Open navigation menu"
      aria-haspopup="menu"
      aria-expanded={false}
      aria-busy={menuRequest !== null}
      onClick={(event) =>
        setMenuRequest(event.detail === 0 ? 'keyboard' : 'pointer')
      }
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          setMenuRequest('keyboard')
        }
      }}
    >
      <Menu aria-hidden />
    </Button>
  )

  return (
    <header
      ref={headerRef}
      data-slot="site-header"
      className="sticky top-0 z-20 h-14 border-b bg-header backdrop-blur-sm blocks:h-16 blocks:border-b-0 blocks:text-white blocks:backdrop-blur-none"
    >
      {/* The full row needs 364px. Tighten it first, then drop the mark, so the
          name and every touch target stay on screen down to 320px. */}
      <Container className="flex h-14 items-center gap-5 terminal:max-[381px]:gap-2 terminal:max-[381px]:px-3.5 blocks:h-16 blocks:max-[421px]:gap-2 blocks:max-[421px]:px-3.5">
        <Link
          to="/"
          data-slot="wordmark"
          className="flex shrink-0 items-center rounded-sm text-base font-bold tracking-[-0.045em] text-foreground focus-visible:ring-2 focus-visible:ring-ring/30 terminal:outline-none blocks:gap-3 blocks:text-[clamp(1.1875rem,5vw,1.5rem)] blocks:tracking-[-0.01em] blocks:max-[421px]:gap-2"
          activeOptions={{ exact: true }}
        >
          <span
            data-slot="mark"
            className="mr-[0.55rem] grid grid-cols-[repeat(3,0.45rem)] gap-[0.2rem] max-[351px]:hidden blocks:mr-0 blocks:grid-cols-[repeat(3,0.5rem)] blocks:gap-0.5"
            aria-hidden
          >
            {/* Same squares as public/comprimage-mark.svg. */}
            {['1/1', '1/2', '1/3', '2/1', '2/2', '3/1', '3/3'].map((area) => (
              <span
                key={area}
                className="size-[0.45rem] bg-brand last:bg-mark-signal blocks:size-2 blocks:bg-white blocks:last:bg-signal"
                style={{ gridArea: area }}
              />
            ))}
          </span>
          <span className="blocks:inline-block blocks:first-letter:uppercase">
            comprimage
          </span>
        </Link>

        <nav
          aria-label="Image tools"
          className="ml-3 hidden items-center lg:flex"
        >
          {PRIMARY_NAV.map((item) => (
            <NavLink key={item.to} item={item} />
          ))}
        </nav>

        <div className="ml-auto hidden items-center lg:flex">
          {SECONDARY_NAV.map((item) => (
            <NavLink key={item.to} item={item} />
          ))}
          <span className="bg-border mx-3 h-5 w-px" aria-hidden />
          <ThemeSwitch />
        </div>

        <div className="ml-auto flex items-center gap-2 lg:hidden">
          <ThemeSwitch />
          {menuRequest !== null ? (
            <Suspense fallback={menuTrigger}>
              <MobileNavigation focusFirstItem={menuRequest === 'keyboard'} />
            </Suspense>
          ) : (
            menuTrigger
          )}
        </div>
      </Container>
    </header>
  )
}

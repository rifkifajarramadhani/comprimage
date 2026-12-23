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
      className="text-muted-foreground hover:text-foreground relative flex h-14 items-center px-3 text-sm font-medium outline-none transition-colors isolate focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
      activeProps={{
        className:
          'text-brand relative flex h-14 items-center px-3 text-sm font-semibold outline-none',
      }}
    >
      <span data-slot="nav-marker" aria-hidden />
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
      className="border-border bg-[var(--header-bg)] sticky top-0 z-20 h-14 border-b backdrop-blur-sm"
    >
      <Container className="flex h-14 items-center gap-5">
        <Link
          to="/"
          data-slot="wordmark"
          className="text-foreground flex shrink-0 items-center rounded-sm text-base font-bold tracking-[-0.04em] outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
          activeOptions={{ exact: true }}
        >
          <span
            className="hidden grid-cols-[repeat(3,0.5rem)] gap-0.5 blocks:grid"
            aria-hidden
          >
            {/* Same squares as public/comprimage-mark.svg. */}
            {['1/1', '1/2', '1/3', '2/1', '2/2', '3/1', '3/3'].map((area) => (
              <span
                key={area}
                className="size-2 bg-white last:bg-[var(--blocks-signal)]"
                style={{ gridArea: area }}
              />
            ))}
          </span>
          <span className="wordmark-name">
            <span className="label-bracket">[</span>comprimage
            <span className="label-bracket">]</span>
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

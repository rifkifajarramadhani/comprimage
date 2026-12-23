import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import {
  takeBrowserTransition,
  watchBrowserTransitions,
} from '#/lib/view-transition.ts'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  watchBrowserTransitions()
  return createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    // Styled in styles/motion.css. The first load has nothing to move from, and
    // a swipe back has already been animated by the browser.
    defaultViewTransition: {
      types: ({ fromLocation, pathChanged }) => {
        const animated = takeBrowserTransition()
        return fromLocation && pathChanged && !animated ? ['page'] : false
      },
    },
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

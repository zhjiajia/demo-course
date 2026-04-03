import { lazy } from 'react'
import type { ComponentType } from 'react'
import type { DemoEntry, DemoMeta } from './types'

type DemoComponentModule = {
  default: ComponentType
}

const topLevelMetaModules = import.meta.glob<DemoMeta>('./*/meta.ts', {
  eager: true,
  import: 'meta',
})

const topLevelComponentModules = import.meta.glob<DemoComponentModule>('./*/index.tsx')

const childMetaModules = import.meta.glob<DemoMeta>('./*/*/meta.ts', {
  eager: true,
  import: 'meta',
})

const childComponentModules = import.meta.glob<DemoComponentModule>('./*/*/index.tsx')

function sortEntries(entries: DemoEntry[]) {
  return [...entries].sort((left, right) => {
    const leftOrder = left.order ?? Number.MAX_SAFE_INTEGER
    const rightOrder = right.order ?? Number.MAX_SAFE_INTEGER

    if (leftOrder !== rightOrder) {
      return leftOrder - rightOrder
    }

    return left.slug.localeCompare(right.slug)
  })
}

function parseTopLevelPath(path: string) {
  const match = path.match(/^\.\/([^/]+)\/meta\.ts$/)

  if (!match) {
    throw new Error(`Unsupported top-level demo path: ${path}`)
  }

  return { slug: match[1] }
}

function parseChildPath(path: string) {
  const match = path.match(/^\.\/([^/]+)\/([^/]+)\/meta\.ts$/)

  if (!match) {
    throw new Error(`Unsupported child demo path: ${path}`)
  }

  return { parentSlug: match[1], slug: match[2] }
}

function topLevelComponentPath(path: string) {
  return path.replace('/meta.ts', '/index.tsx')
}

function childComponentPath(path: string) {
  return path.replace('/meta.ts', '/index.tsx')
}

function buildTopLevelComponent(path: string) {
  const loader = topLevelComponentModules[topLevelComponentPath(path)]

  if (!loader) {
    throw new Error(`Missing top-level demo component for ${path}`)
  }

  return lazy(loader)
}

function buildChildComponent(path: string) {
  const loader = childComponentModules[childComponentPath(path)]

  if (!loader) {
    throw new Error(`Missing child demo component for ${path}`)
  }

  return lazy(loader)
}

export const demos: DemoEntry[] = sortEntries(
  Object.entries(topLevelMetaModules).map(([path, meta]) => {
    const { slug } = parseTopLevelPath(path)

    return {
      ...meta,
      component: buildTopLevelComponent(path),
      routePath: `/${slug}`,
      slug,
    }
  }),
)

export const childDemos: DemoEntry[] = sortEntries(
  Object.entries(childMetaModules).map(([path, meta]) => {
    const { parentSlug, slug } = parseChildPath(path)

    return {
      ...meta,
      component: buildChildComponent(path),
      parentSlug,
      routePath: `/${parentSlug}/${slug}`,
      slug,
    }
  }),
)

const childDemosByParent = childDemos.reduce<Record<string, DemoEntry[]>>((groups, demo) => {
  if (!demo.parentSlug) {
    return groups
  }

  const siblings = groups[demo.parentSlug] ?? []
  siblings.push(demo)
  groups[demo.parentSlug] = siblings

  return groups
}, {})

export function getChildDemos(parentSlug: string) {
  return childDemosByParent[parentSlug] ?? []
}

export function findTopLevelDemo(slug?: string) {
  if (!slug) {
    return undefined
  }

  return demos.find((demo) => demo.slug === slug)
}

export function findChildDemo(parentSlug?: string, slug?: string) {
  if (!parentSlug || !slug) {
    return undefined
  }

  return childDemos.find((demo) => demo.parentSlug === parentSlug && demo.slug === slug)
}

export function findDemoByPath(pathname: string) {
  const normalizedPath = pathname.replace(/^\/+|\/+$/g, '')

  if (!normalizedPath) {
    return undefined
  }

  const matchingChildDemo = childDemos.find((demo) => {
    const route = demo.routePath.slice(1)
    return normalizedPath === route || normalizedPath.startsWith(`${route}/`)
  })

  if (matchingChildDemo) {
    return matchingChildDemo
  }

  return demos.find((demo) => {
    const route = demo.routePath.slice(1)
    return normalizedPath === route || normalizedPath.startsWith(`${route}/`)
  })
}

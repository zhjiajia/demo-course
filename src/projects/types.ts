import type { ComponentType, LazyExoticComponent } from 'react'

export type DemoStatus = 'draft' | 'active' | 'production-track'

export type DemoMeta = {
  title: string
  description: string
  summary: string
  status: DemoStatus
  tags: string[]
  order?: number
}

export type DemoEntry = DemoMeta & {
  slug: string
  routePath: string
  parentSlug?: string
  component: LazyExoticComponent<ComponentType>
}

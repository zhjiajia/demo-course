import { Suspense, useEffect, useRef, useState } from 'react'
import {
  BrowserRouter,
  Link,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom'
import './App.css'
import {
  demos,
  findChildDemo,
  findDemoByPath,
  findTopLevelDemo,
  getChildDemos,
} from './projects/registry'
import type { DemoEntry, DemoStatus } from './projects/types'

const statusLabels: Record<DemoStatus, string> = {
  draft: '草稿中',
  active: '进行中',
  'production-track': '生产化推进',
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<StageLayout />}>
          <Route index element={<HomePage />} />
          <Route path=":slug/:childSlug/*" element={<ChildDemoRoute />} />
          <Route path=":slug/*" element={<DemoRoute />} />
          <Route path="*" element={<MissingRoute />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

function StageLayout() {
  const location = useLocation()

  return (
    <div className="stage-layout">
      <StageOrb key={location.pathname} />
      <main className="stage-layout__content">
        <Outlet />
      </main>
    </div>
  )
}

function StageOrb() {
  const location = useLocation()
  const activeDemo = findDemoByPath(location.pathname)
  const currentHallSlug = activeDemo?.parentSlug ?? activeDemo?.slug
  const currentHallChildren = currentHallSlug ? getChildDemos(currentHallSlug) : []
  const [hovered, setHovered] = useState(false)
  const [pinnedOpen, setPinnedOpen] = useState(false)
  const orbRef = useRef<HTMLDivElement | null>(null)
  const isVisible = hovered || pinnedOpen

  useEffect(() => {
    if (!pinnedOpen) {
      return undefined
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!orbRef.current?.contains(event.target as Node)) {
        setPinnedOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPinnedOpen(false)
      }
    }

    window.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [pinnedOpen])

  return (
    <div
      className={isVisible ? 'stage-orb stage-orb--visible' : 'stage-orb'}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      ref={orbRef}
    >
      <button
        aria-expanded={isVisible}
        aria-label={isVisible ? '收起舞台入口' : '展开舞台入口'}
        className="stage-orb__button"
        onClick={() => setPinnedOpen((current) => !current)}
        type="button"
      >
        剧
      </button>

      <div className="stage-orb__panel">
        <div className="stage-orb__panel-head">
          <p className="stage-orb__eyebrow">舞台入口</p>
          <strong>{activeDemo?.title ?? '剧院总览'}</strong>
          <div className="stage-orb__meta">
            <span className="stage-orb__route">{activeDemo?.routePath ?? '/'}</span>
            <span
              className={
                activeDemo
                  ? `stage-orb__status stage-orb__status--${activeDemo.status}`
                  : 'stage-orb__status stage-orb__status--neutral'
              }
            >
              {activeDemo ? statusLabels[activeDemo.status] : '总览'}
            </span>
          </div>
        </div>

        <div className="stage-orb__section">
          <p className="stage-orb__eyebrow">总览</p>
          <div className="stage-orb__link-list">
            <NavLink
              className={({ isActive }) =>
                isActive ? 'stage-orb__link stage-orb__link--active' : 'stage-orb__link'
              }
              end
              to="/"
            >
              <span className="stage-orb__link-route">/</span>
              <span className="stage-orb__link-title">返回剧院总览</span>
            </NavLink>
          </div>
        </div>

        <div className="stage-orb__section">
          <p className="stage-orb__eyebrow">顶层排练厅</p>
          <div className="stage-orb__link-list">
            {demos.map((demo) => {
              const childCount = getChildDemos(demo.slug).length

              return (
                <NavLink
                  className={({ isActive }) =>
                    isActive
                      ? 'stage-orb__link stage-orb__link--active'
                      : 'stage-orb__link'
                  }
                  key={demo.routePath}
                  to={demo.routePath}
                >
                  <span className="stage-orb__link-route">{demo.routePath}</span>
                  <span className="stage-orb__link-title">{demo.title}</span>
                  {childCount > 0 ? (
                    <span className="stage-orb__count">{childCount} 个演员版本</span>
                  ) : null}
                </NavLink>
              )
            })}
          </div>
        </div>

        {currentHallChildren.length > 0 ? (
          <div className="stage-orb__section">
            <p className="stage-orb__eyebrow">当前演员版本</p>
            <div className="stage-orb__link-list">
              {currentHallChildren.map((demo) => (
                <NavLink
                  className={({ isActive }) =>
                    isActive
                      ? 'stage-orb__link stage-orb__link--active'
                      : 'stage-orb__link'
                  }
                  end
                  key={demo.routePath}
                  to={demo.routePath}
                >
                  <span className="stage-orb__link-route">{demo.routePath}</span>
                  <span className="stage-orb__link-title">{demo.title}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function HomePage() {
  return (
    <div className="home-page">
      <section className="hero">
        <div className="hero__panel">
          <p className="eyebrow">剧院总览</p>
          <h1>一个前端工作区，容纳多场独立演出。</h1>
          <p className="hero__lead">
            把所有实验留在同一个仓库里，让每个文件夹拥有自己的路由和节奏。等哪一场
            演出真的值得扩建时，再把它拆成独立工程。
          </p>

          <div className="hero__actions">
            <a className="button button--solid" href="#demo-grid">
              浏览演出
            </a>
            <span className="path-badge">
              路由：/frist-demo、/frist-demo/demo-1、/room2-技术可行性尝试、/room2-技术可行性尝试/script-a
            </span>
          </div>
        </div>

        <div className="hero__panel hero__panel--route">
          <p className="eyebrow">层级约定</p>
          <div className="route-card">
            <code>src/projects/frist-demo/meta.ts</code>
            <span>+</span>
            <code>src/projects/frist-demo/demo-1/index.tsx</code>
          </div>
          <p className="hero__aside">
            宿主会读取 <code>src/projects</code> 下的顶层排练厅，并允许它们继续容纳
            自己的子 demo，例如 <code>/frist-demo/demo-1</code> 或{' '}
            <code>/room2-技术可行性尝试/script-a</code>。
          </p>
        </div>
      </section>

      <section className="stats">
        <article className="stats__item">
          <strong>{demos.length}</strong>
          <span>个顶层排练厅</span>
        </article>
        <article className="stats__item">
          <strong>1</strong>
          <span>个圆形舞台入口</span>
        </article>
        <article className="stats__item">
          <strong>0</strong>
          <span>个额外工作树</span>
        </article>
      </section>

      <section className="section">
        <div className="section-heading">
          <p className="eyebrow">项目卡片</p>
          <h2>当前演出</h2>
        </div>

        <div className="demo-grid" id="demo-grid">
          {demos.map((demo) => (
            <Link className="demo-card" key={demo.routePath} to={demo.routePath}>
              <div className="demo-card__top">
                <span className="path-badge">{demo.routePath}</span>
                <span className={`status-pill status-pill--${demo.status}`}>
                  {statusLabels[demo.status]}
                </span>
              </div>
              <h3>{demo.title}</h3>
              <p>{demo.description}</p>
              <div className="tag-list">
                {demo.tags.map((tag) => (
                  <span className="tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="guide-grid">
        <article className="guide-card">
          <p className="eyebrow">为什么这样设计</p>
          <h2>快速分叉，而不被分支管理拖慢</h2>
          <p>
            每个文件夹都能像独立小应用一样生长，但你仍然只维护一套依赖图、一台开发服
            务器和一份 lint 配置。
          </p>
        </article>

        <article className="guide-card">
          <p className="eyebrow">共享边界</p>
          <h2>真正全局的只剩舞台入口</h2>
          <p>
            演示文件夹不应该彼此引用。只有当某些能力真的稳定复用时，才把它们抽到很
            薄的共享底座或工具层，其余部分继续保持本地化。
          </p>
        </article>

        <article className="guide-card">
          <p className="eyebrow">退出方案</p>
          <h2>先验证，再拆分</h2>
          <p>
            一旦某个演示真正值得生产化，它的文件夹已经具备清晰的分界线。到那时再抽
            离，而不是在价值还模糊的时候提前拆仓。
          </p>
        </article>
      </section>
    </div>
  )
}

function DemoRoute() {
  const { slug } = useParams()
  const demo = findTopLevelDemo(slug)

  if (!demo) {
    return <MissingRoute />
  }

  return <DemoShowcase demo={demo} />
}

function ChildDemoRoute() {
  const { slug, childSlug } = useParams()
  const demo = findChildDemo(slug, childSlug)

  if (!demo) {
    return <MissingRoute />
  }

  return <DemoShowcase demo={demo} />
}

function DemoShowcase({ demo }: { demo: DemoEntry }) {
  const DemoComponent = demo.component

  return (
    <Suspense fallback={<LoadingState slug={demo.routePath.slice(1)} />}>
      <DemoComponent />
    </Suspense>
  )
}

function LoadingState({ slug }: { slug: string }) {
  return (
    <div className="loading-state">
      <span className="loading-state__pulse" />
      <p>正在载入 /{slug} ...</p>
    </div>
  )
}

function MissingRoute() {
  return (
    <section className="empty-state">
      <p className="eyebrow">未找到</p>
      <h1>这个路由还没有对应的演示。</h1>
      <p>
        你可以在 <code>src/projects</code> 下创建新文件夹，或者先进入已经存在的演示。
      </p>
      <div className="tag-list">
        {demos.map((demo) => (
          <Link className="tag tag--link" key={demo.routePath} to={demo.routePath}>
            {demo.routePath}
          </Link>
        ))}
      </div>
    </section>
  )
}

export default App

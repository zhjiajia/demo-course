import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import './demo-1.css'

const stageStats = [
  {
    label: '导演',
    value: '人的判断',
    copy: '需求说明仍然来自人：审美、取舍、语气，以及最后需要负责的方向感。',
  },
  {
    label: '演员',
    value: '智能体群像',
    copy: '智能体接受剧本和边界，在不同位置上并行排练，而不是排队等待执行。',
  },
  {
    label: '观众',
    value: '真实用户',
    copy: '最后只有台上的结果算数：是否被看懂，是否被记住，是否真的传达了价值。',
  },
]

const premiseCards = [
  {
    eyebrow: '剧本',
    title: '提示词更像导演手记',
    copy: '好的提示词不是一行命令，而是一份关于情绪、重点、约束和节奏的调度说明。',
  },
  {
    eyebrow: '排练厅',
    title: '每条路由都能单独排练',
    copy: '我们不必把所有实验都塞进同一种界面模板。每个项目都可以探索自己的语气、节奏与结构。',
  },
  {
    eyebrow: '演出',
    title: '前端决定故事如何落地',
    copy: '动效、文案、节奏和转场都不是包装，而是信息本身的一部分，是故事抵达观众的方式。',
  },
]

const scenes = [
  {
    id: 'curtain',
    scene: '第一幕',
    cue: '先建立前提',
    glow: '#f2b45a',
    title: '拉开帷幕',
    summary:
      '页面不急着解释实现，而是先让观众知道，自己即将看到的是一种新的工作方式。',
    direction: '先把隐喻讲清楚，再引导人理解机制。让人先入戏，再拆结构。',
    stagecraft:
      '大字号、舞台光晕和开场陈述一起建立入场感，让用户立刻知道这不是普通说明页。',
    takeaway: '现代前端可以展示编排，而不只是把组件堆在一起。',
    tags: ['前提先行', '视觉定场', '入戏'],
    beats: [
      '人类不只是施工者，也是在做导演判断。',
      '智能体接收的是剧本、边界和演出目标。',
      '观众只会感受到最终呈现，不会替你脑补后台流程。',
    ],
  },
  {
    id: 'blocking',
    scene: '第二幕',
    cue: '展示编排关系',
    glow: '#67bcc7',
    title: '给演员走位',
    summary:
      '当前提被接受之后，我们再把导演、主演、配角、反馈回路之间的关系慢慢展开。',
    direction:
      '重点不是证明智能体替代了工艺，而是让人看到工艺正在上移，变成编排、取舍与节奏控制。',
    stagecraft:
      '左侧固定舞台监视器、右侧长卷场景，让用户在滚动时亲身感受到协作关系，而不是只读一段说明。',
    takeaway: '页面本身也可以教会人一种新的流程观。',
    tags: ['角色清晰', '持续跟线', '并行协作'],
    beats: [
      '同一场戏可以反复排练，而不需要推倒整个剧院。',
      '界面展现的是关系，而不是零散模块的堆砌。',
      '结构本身就成了论点的一部分。',
    ],
  },
  {
    id: 'transition',
    scene: '第三幕',
    cue: '让转场承接意义',
    glow: '#d86b4c',
    title: '让转场说话',
    summary:
      '部分与部分之间发生了什么，和部分本身一样重要。滚动距离在这里就是叙事时间。',
    direction: '每一次转场都要回答：为什么现在进入下一幕，它比上一幕多带来了什么。',
    stagecraft:
      '渐变、光斑、进度轨与高亮状态把滚动变成连续转景，而不是一段段孤立的卡片切换。',
    takeaway: '观众应该被带着走，而不是被丢进一堆内容里自己找线索。',
    tags: ['连续性', '滚动叙事', '视觉承接'],
    beats: [
      '移动本身就能制造重点，不一定要再加解释。',
      '路由开始显得像被导演过，而不是简单地纵向堆叠。',
      '连续感会让这个隐喻更容易被相信。',
    ],
  },
  {
    id: 'applause',
    scene: '第四幕',
    cue: '把价值交到观众手里',
    glow: '#f0c977',
    title: '让观众带着收获离场',
    summary:
      '最后的目标不是炫技，而是传达。观众离开时，应该带着更清晰的认知和继续探索的冲动。',
    direction:
      '第一版只需要把核心论点做得清楚、生动、可感。更细的库选择和更复杂的编排，可以留给下一轮排练。',
    stagecraft:
      '结尾把“已经证明了什么”和“下一轮该深化什么”分开放，让首版的价值和下一步的研究自然衔接。',
    takeaway: '先把体验放上舞台，再去调研最适合放大它的工具。',
    tags: ['信息留存', '首版聚焦', '研究下一步'],
    beats: [
      '第一版即使不完美，也完全可以有感染力。',
      '只要体验站得住，就值得继续投入更强的工具链。',
      '剧院这个比喻已经从诗意变成了可操作的方法。',
    ],
  },
]

const ensemble = [
  {
    title: '导演',
    copy: '定义主题、决定节奏，并在时间不够时判断什么必须被保留下来。',
  },
  {
    title: '主演智能体',
    copy: '把方向迅速转成页面、场景和原型，让讨论可以围绕真实结果展开。',
  },
  {
    title: '专项智能体',
    copy: '分别处理灯光、道具、对白、转场等局部问题，但始终在同一个戏里协作。',
  },
  {
    title: '观众信号',
    copy: '反馈、注意力和数据会决定哪些场景值得继续排练，哪些应该果断删掉。',
  },
]

const productionNotes = [
  '这一版已经把隐喻从一句口号，推进成了一个能被感受到的界面体验。',
  '固定场景监视器、分幕滚动和重点高亮，让路由有了被导演过的节奏感。',
  '它已经足够成为后续动效系统、视觉氛围和开源库调研的排练底座。',
]

const nextRehearsal = [
  '当分幕顺序和节奏稳定之后，再引入专门的动效库去强化演出张力。',
  '继续探索更丰富的滚动编排、景深层次和段落间的连续转场。',
  '细调文案密度与动效密度的关系，确保观众始终抓得住主线。',
]

export default function Demo1Stage() {
  const [activeScene, setActiveScene] = useState(scenes[0].id)
  const [scrollProgress, setScrollProgress] = useState(0)
  const stageRef = useRef<HTMLElement | null>(null)
  const actRefs = useRef<Array<HTMLElement | null>>([])

  useEffect(() => {
    const nodes = actRefs.current.filter((node): node is HTMLElement => node !== null)

    if (!nodes.length) {
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((entry) => entry.isIntersecting)

        if (!visibleEntries.length) {
          return
        }

        const nextActive = visibleEntries.reduce((leading, entry) =>
          entry.intersectionRatio > leading.intersectionRatio ? entry : leading,
        )

        const sceneId = nextActive.target.getAttribute('data-scene')

        if (sceneId) {
          setActiveScene(sceneId)
        }
      },
      {
        threshold: [0.18, 0.32, 0.46, 0.6, 0.74],
        rootMargin: '-18% 0px -18% 0px',
      },
    )

    nodes.forEach((node) => observer.observe(node))

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let frameId = 0

    const updateProgress = () => {
      frameId = 0

      if (!stageRef.current) {
        return
      }

      const rect = stageRef.current.getBoundingClientRect()
      const nextProgress = (window.innerHeight - rect.top) / (rect.height + window.innerHeight)
      const clampedProgress = Math.min(1, Math.max(0, nextProgress))

      setScrollProgress((current) =>
        Math.abs(current - clampedProgress) < 0.004 ? current : clampedProgress,
      )
    }

    const queueProgress = () => {
      if (frameId) {
        return
      }

      frameId = window.requestAnimationFrame(updateProgress)
    }

    queueProgress()
    window.addEventListener('scroll', queueProgress, { passive: true })
    window.addEventListener('resize', queueProgress)

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId)
      }

      window.removeEventListener('scroll', queueProgress)
      window.removeEventListener('resize', queueProgress)
    }
  }, [])

  const activeIndex = Math.max(
    0,
    scenes.findIndex((scene) => scene.id === activeScene),
  )
  const activeAct = scenes[activeIndex]

  const stageStyle = {
    ['--proj1-scene-glow' as const]: activeAct.glow,
  } as CSSProperties

  return (
    <div className="proj1-stage" style={stageStyle}>
      <section className="proj1-hero">
        <div className="proj1-topbar">
          <div className="proj1-topbar__group">
            <span className="proj1-path">/frist-demo/demo-1</span>
            <span className="proj1-path">frist-demo / demo-1 / 独立舞台</span>
          </div>
          <Link className="proj1-button proj1-button--ghost" to="/frist-demo">
            返回排练厅
          </Link>
        </div>

        <div className="proj1-hero__main">
          <div className="proj1-hero__copy">
            <p className="proj1-kicker">frist-demo / demo-1 / 剧场模式</p>
            <h2 className="proj1-title">前端，正在变成剧场。</h2>
            <p className="proj1-lead">
              人来设定主题和口吻，智能体来排练各自角色，页面则成为观众接收情绪与信息
              的舞台。先让观众看见主命题，再让每一幕依次登场。
            </p>

            <div className="proj1-actions">
              <a className="proj1-button proj1-button--solid" href="#proj1-scroll-stage">
                进入第一幕
              </a>
              <span className="proj1-path">首个演员版本 / 聚焦叙事 / 原生动效</span>
            </div>

            <div className="proj1-hero__summary">
              {stageStats.map((item) => (
                <article className="proj1-stat" key={item.label}>
                  <p className="proj1-stat__label">{item.label}</p>
                  <strong>{item.value}</strong>
                  <p>{item.copy}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="proj1-orbit">
            <div className="proj1-orbit__halo" />
            <div className="proj1-orbit__panel">
              <p className="proj1-panel__label">演出命题</p>
              <p className="proj1-panel__quote">
                我们不再只是搭页面，而是在导演注意力、调度演员，并设计观众离场时究竟会
                带走什么。
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="proj1-scroll-stage" id="proj1-scroll-stage" ref={stageRef}>
        <div className="proj1-section-head">
          <p className="proj1-section-head__eyebrow">滚动演出</p>
          <h3>分幕在不同高度出现，而舞台监视器始终替观众保住那条主线。</h3>
        </div>

        <div className="proj1-scroll-stage__layout">
          <aside className="proj1-monitor">
            <div
              className="proj1-monitor__glow"
              style={{
                top: `${16 + activeIndex * 18}%`,
                transform: `scale(${1 + scrollProgress * 0.28})`,
                opacity: 0.48 + scrollProgress * 0.34,
              }}
            />

            <div className="proj1-monitor__top">
              <p className="proj1-monitor__eyebrow">正在上演</p>
              <div className="proj1-monitor__headline">
                <span>{activeAct.scene}</span>
                <h4>{activeAct.title}</h4>
              </div>
              <p className="proj1-monitor__summary">{activeAct.summary}</p>
            </div>

            <div className="proj1-progress" aria-label="场次进度">
              <div className="proj1-progress__line">
                <span
                  className="proj1-progress__fill"
                  style={{ transform: `scaleY(${0.12 + scrollProgress * 0.88})` }}
                />
              </div>

              <div className="proj1-progress__items">
                {scenes.map((scene, index) => (
                  <article
                    className={
                      scene.id === activeScene
                        ? 'proj1-progress__item proj1-progress__item--active'
                        : 'proj1-progress__item'
                    }
                    key={scene.id}
                  >
                    <span className="proj1-progress__dot">{index + 1}</span>
                    <div>
                      <p>{scene.scene}</p>
                      <strong>{scene.title}</strong>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="proj1-monitor__bottom">
              <p className="proj1-monitor__eyebrow">观众收获</p>
              <p className="proj1-monitor__summary">{activeAct.takeaway}</p>
              <div className="proj1-tag-row">
                {activeAct.tags.map((tag) => (
                  <span className="proj1-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </aside>

          <div className="proj1-act-list">
            {scenes.map((scene, index) => (
              <article
                className={
                  scene.id === activeScene ? 'proj1-act proj1-act--active' : 'proj1-act'
                }
                data-scene={scene.id}
                key={scene.id}
                ref={(node) => {
                  actRefs.current[index] = node
                }}
              >
                <div className="proj1-act__header">
                  <div>
                    <p className="proj1-act__scene">{scene.scene}</p>
                    <h4>{scene.title}</h4>
                  </div>
                  <p className="proj1-act__cue">{scene.cue}</p>
                </div>

                <p className="proj1-act__summary">{scene.summary}</p>

                <div className="proj1-act__grid">
                  <article>
                    <p className="proj1-minihead">导演意图</p>
                    <p>{scene.direction}</p>
                  </article>
                  <article>
                    <p className="proj1-minihead">舞台表达</p>
                    <p>{scene.stagecraft}</p>
                  </article>
                </div>

                <div className="proj1-beat-list">
                  {scene.beats.map((beat) => (
                    <p key={beat}>{beat}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="proj1-premise">
        <div className="proj1-section-head">
          <p className="proj1-section-head__eyebrow">幕后注记</p>
          <h3>当主线被建立之后，再把这套工作方式的支点一项项展开。</h3>
        </div>

        <div className="proj1-premise__grid">
          {premiseCards.map((card) => (
            <article className="proj1-note" key={card.title}>
              <p className="proj1-note__eyebrow">{card.eyebrow}</p>
              <h4>{card.title}</h4>
              <p>{card.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="proj1-ensemble">
        <div className="proj1-section-head">
          <p className="proj1-section-head__eyebrow">演出班底</p>
          <h3>新的工作模式依然依赖清晰分工，以及一条能被看见的反馈回路。</h3>
        </div>

        <div className="proj1-ensemble__grid">
          {ensemble.map((role) => (
            <article className="proj1-role" key={role.title}>
              <h4>{role.title}</h4>
              <p>{role.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="proj1-finale">
        <article className="proj1-finale__panel">
          <p className="proj1-section-head__eyebrow">这一版已经证明了什么</p>
          <h3>这个隐喻不只可以被理解，也已经可以被感受到。</h3>
          <div className="proj1-list">
            {productionNotes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </article>

        <article className="proj1-finale__panel proj1-finale__panel--accent">
          <p className="proj1-section-head__eyebrow">下一轮排练</p>
          <h3>等故事站稳之后，我们再去调研最适合放大它的开源工具。</h3>
          <div className="proj1-list">
            {nextRehearsal.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </article>
      </section>
    </div>
  )
}

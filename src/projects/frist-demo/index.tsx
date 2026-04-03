import { Link } from 'react-router-dom'
import { getChildDemos } from '../registry'
import './frist-demo.css'

const statusLabels = {
  draft: '草稿中',
  active: '进行中',
  'production-track': '生产化推进',
} as const

const rehearsalNotes = [
  '同一主题可以由不同演员版本来演，不必把所有判断都压进一个页面里。',
  '顶层排练厅负责聚拢版本，子 demo 负责用自己的节奏和风格说服观众。',
  '未来只要继续新增 demo-2、demo-3，就能横向比较哪种实现最有感染力。',
]

const reservedSlots = ['demo-2', 'demo-3']

export default function FristDemoHub() {
  const demos = getChildDemos('frist-demo')

  return (
    <div className="frist-demo-lobby">
      <section className="frist-demo-hero">
        <div className="frist-demo-hero__copy">
          <p className="frist-demo-kicker">frist-demo / 演员排练厅</p>
          <h2>把同一命题交给不同演员版本，一场场对照着演。</h2>
          <p className="frist-demo-lead">
            这里是一个分组排练厅。顶层只负责汇总和分发，真正的表达放在 demo-1、
            demo-2、demo-3 这些演员版本里，让它们各自上台争取观众的注意力。
          </p>

          <div className="frist-demo-actions">
            {demos.map((demo) => (
              <Link className="frist-demo-button frist-demo-button--primary" key={demo.routePath} to={demo.routePath}>
                进入 {demo.slug}
              </Link>
            ))}
            <span className="frist-demo-pill">未来可继续加入 demo-2、demo-3</span>
          </div>
        </div>

        <div className="frist-demo-hero__aside">
          <p className="frist-demo-minihead">当前规则</p>
          <div className="frist-demo-route-list">
            <span>/frist-demo</span>
            {demos.map((demo) => (
              <span key={demo.routePath}>{demo.routePath}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="frist-demo-grid">
        {demos.map((demo) => (
          <article className="frist-demo-card" key={demo.routePath}>
            <div className="frist-demo-card__top">
              <span className="frist-demo-pill">{demo.routePath}</span>
              <span className={`frist-demo-status frist-demo-status--${demo.status}`}>
                {statusLabels[demo.status]}
              </span>
            </div>

            <h3>{demo.title}</h3>
            <p>{demo.description}</p>

            <div className="frist-demo-tag-row">
              {demo.tags.map((tag) => (
                <span className="frist-demo-tag" key={tag}>
                  {tag}
                </span>
              ))}
            </div>

            <Link className="frist-demo-button frist-demo-button--secondary" to={demo.routePath}>
              查看 {demo.slug}
            </Link>
          </article>
        ))}

        {reservedSlots.map((slot) => (
          <article className="frist-demo-card frist-demo-card--ghost" key={slot}>
            <div className="frist-demo-card__top">
              <span className="frist-demo-pill">/frist-demo/{slot}</span>
              <span className="frist-demo-status frist-demo-status--draft">预留席位</span>
            </div>

            <h3>{slot}</h3>
            <p>这里预留给下一位演员版本。未来可以直接把新的实现放进这个位置，与现有版本并排比较。</p>
          </article>
        ))}
      </section>

      <section className="frist-demo-notes">
        <p className="frist-demo-minihead">这一层负责什么</p>
        <div className="frist-demo-notes__grid">
          {rehearsalNotes.map((note) => (
            <article className="frist-demo-note" key={note}>
              <p>{note}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

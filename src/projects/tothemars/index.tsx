import { Link } from 'react-router-dom'
import { getChildDemos } from '../registry'
import './tothemars.css'

const hubSlug = 'tothemars'

export default function ToTheMarsHub() {
  const demos = getChildDemos(hubSlug)

  return (
    <div className="mars-hub">
      <section className="mars-hub__hero">
        <div className="mars-hub__copy">
          <p className="mars-hub__eyebrow">tothemars / AI 启蒙课</p>
          <h2>以科幻故事为载体的 AI 启蒙课程交互展示。</h2>
          <p className="mars-hub__lead">
            使用 Lesson 1 前三个知识点（什么是智能、什么是AI、AI vs
            自动化），fullpage.js 整屏翻页 + 离散步进入场动画。
          </p>

          <div className="mars-hub__actions">
            {demos.map((demo) => (
              <Link className="mars-hub__button" key={demo.routePath} to={demo.routePath}>
                进入 {demo.title}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mars-hub__grid">
        {demos.map((demo) => (
          <article className="mars-hub__card" key={demo.routePath}>
            <span className="mars-hub__pill">{demo.routePath}</span>
            <h3>{demo.title}</h3>
            <p>{demo.description}</p>
            <div className="mars-hub__tags">
              {demo.tags.map((tag) => (
                <span className="mars-hub__tag" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <Link className="mars-hub__button mars-hub__button--secondary" to={demo.routePath}>
              查看实验
            </Link>
          </article>
        ))}
      </section>
    </div>
  )
}

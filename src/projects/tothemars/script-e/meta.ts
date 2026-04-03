import type { DemoMeta } from '../../types'

export const meta: DemoMeta = {
  title: '方案E：fullpage.js + 离散步进入场',
  description: 'fullpage.js 整屏翻页，页内每次滚动触发一个元素入场，无连续滚动条。',
  summary:
    '每页内监听 wheel 事件，每次触发推进一个步骤（标题→描述→图示），所有步骤完成后才允许翻到下一页。明亮主题，无页内滚动条。',
  status: 'active',
  tags: ['fullpage.js', 'Motion', '离散步进', '明亮主题'],
  order: 5,
}

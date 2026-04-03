export interface PageData {
  bg: string
  label: string
  eyebrow: string
  title: string
  subtitle: string
  description: string
  cardTitle: string
  cardBody: string
  cardItems: string[]
  tailTitle?: string
  tailItems?: string[]
}

export const pages: PageData[] = [
  {
    bg: 'radial-gradient(circle at 50% 12%, rgba(56, 189, 248, 0.16), transparent 24%), linear-gradient(180deg, #03101a 0%, #071a27 100%)',
    label: '引入',
    eyebrow: 'Boot Sequence',
    title: '什么是智能？',
    subtitle: '从一个问题开始，粒子先聚成疑问，再聚成结构。',
    description:
      '当我们说"这个人很聪明"时，真正指的不是某一次答对，而是一整套持续处理环境信息的能力。',
    cardTitle: '智能不是一个标签',
    cardBody: '它更像一条工作链：外界输入被捕捉、分析、记住，再转成动作。',
    cardItems: ['外界输入', '内部处理', '行动输出'],
    tailTitle: '本页预告的四个环节',
    tailItems: ['感知', '理解', '学习', '决策'],
  },
  {
    bg: 'radial-gradient(circle at 18% 20%, rgba(103, 232, 249, 0.16), transparent 26%), linear-gradient(180deg, #04131f 0%, #0a1724 100%)',
    label: '发现石头',
    eyebrow: 'Obstacle Detected',
    title: '你正在走路，前面突然有块石头。',
    subtitle: '看似简单的一次停顿，已经意味着系统开始处理环境变化。',
    description:
      '如果只是机械地向前，动作会继续执行；但真正的智能会因为"前面不一样了"而中断原来的路径。',
    cardTitle: '智能从"被打断"开始',
    cardBody: '环境中的异常会触发新的处理流程，行动不再只是惯性延续。',
    cardItems: ['环境变化', '动作中断', '需要重新判断'],
  },
  {
    bg: 'radial-gradient(circle at 72% 20%, rgba(34, 211, 238, 0.18), transparent 28%), linear-gradient(180deg, #061321 0%, #0a1a29 100%)',
    label: '感知',
    eyebrow: 'Perception',
    title: '第一步：感知',
    subtitle: '系统必须先把"世界发生了什么"接进来。',
    description:
      '人是用眼睛看到石头，AI 则可能通过摄像头、麦克风、传感器，把现实转换成可处理的信号。',
    cardTitle: '感知 = 接收外界信息',
    cardBody: '没有输入，后面的理解、学习和决策都无从谈起。',
    cardItems: ['位置', '形状', '距离'],
  },
  {
    bg: 'radial-gradient(circle at 50% 22%, rgba(129, 140, 248, 0.16), transparent 28%), linear-gradient(180deg, #081523 0%, #11172a 100%)',
    label: '理解',
    eyebrow: 'Understanding',
    title: '第二步：理解',
    subtitle: '看见还不够，还要判断"这意味着什么"。',
    description:
      '系统会把输入和已有模式联系起来：它是不是障碍？会不会让我摔倒？我是不是应该改变动作？',
    cardTitle: '理解 = 分析与判断',
    cardBody: '信息只有被赋予意义，才会真正影响接下来的行为。',
    cardItems: ['模式匹配', '风险判断', '生成解释'],
  },
  {
    bg: 'radial-gradient(circle at 24% 18%, rgba(167, 139, 250, 0.15), transparent 24%), linear-gradient(180deg, #071521 0%, #13162a 100%)',
    label: '学习',
    eyebrow: 'Learning',
    title: '第三步：学习',
    subtitle: '过去发生过什么，会改变下一次的反应。',
    description:
      '如果你以前被石头绊倒过，这次你会更快意识到危险。学习，就是让经验留下痕迹。',
    cardTitle: '学习 = 让经验进入系统',
    cardBody: '它不是回放旧画面，而是把"过去的结果"变成"未来的优势"。',
    cardItems: ['保留经验', '修正模式', '提高反应速度'],
  },
  {
    bg: 'radial-gradient(circle at 76% 14%, rgba(249, 115, 22, 0.14), transparent 24%), linear-gradient(180deg, #09131e 0%, #141722 100%)',
    label: '决策',
    eyebrow: 'Decision-Making',
    title: '第四步：决策',
    subtitle: '智能不是只会分析，它最终要落到行动。',
    description:
      '当几条路径同时摆在面前，系统会比较风险和收益，然后选择最合适的动作，比如绕开石头继续前进。',
    cardTitle: '决策 = 选择下一步怎么做',
    cardBody: '这一步让智能真正可见，因为外界终于能观察到它的选择。',
    cardItems: ['比较方案', '选择路径', '执行动作'],
  },
  {
    bg: 'radial-gradient(circle at 50% 18%, rgba(103, 232, 249, 0.16), transparent 24%), linear-gradient(180deg, #040f18 0%, #0c1722 100%)',
    label: '智能循环',
    eyebrow: 'Closed Loop',
    title: '智能 = 不断循环的处理系统',
    subtitle: '感知、理解、学习、决策并不是四个孤立动作，而是首尾相连的闭环。',
    description:
      '只要系统能持续从环境中接收信息、更新内部状态、并输出适应性选择，它就具备了智能的基本特征。',
    cardTitle: '最后的结论',
    cardBody: '智能不等于"复杂"，而等于"会根据环境持续调整自己"。',
    cardItems: ['持续输入', '持续更新', '持续选择'],
    tailTitle: '这一课的核心记忆点',
    tailItems: ['感知', '理解', '学习', '决策'],
  },
]

export const sectionLabels = pages.map((page) => page.label)

export function getPageElementCount(page: PageData) {
  return page.tailItems?.length ? 5 : 4
}

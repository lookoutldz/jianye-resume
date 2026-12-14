export type Profile = {
  name: string
  role: string
  phone: string
  email: string
  city: string
  website: string
  photo: string
  extra: { label: string, value: string }[]
}
export type Entry = { title: string, role: string, dates: string, detail: string, honors?: string[] }
export type Section = {
  kind: 'summary' | 'work' | 'project' | 'education' | 'skills' | 'custom'
  title: string
  hidden: boolean
  text: string
  entries: Entry[]
}
export const templates = ['现代简约', '经典商务', '清新雅致']
export const defaultSectionIcons = [true, false, true]
export const fonts = ['无衬线', '宋体', '楷体']
export const colors = ['#305fef', '#0b897a', '#244568', '#8051c5', '#bf5837', '#272c36']
export const initialStyle = { template: 0, font: 0, color: colors[0], size: 16, leading: 1.75, gap: 27, margin: 52 }
export type Resume = {
  title: string
  profile: Profile
  sections: Section[]
  style: typeof initialStyle & { sectionIcons?: boolean[] }
}
export function showSectionIcons(style: Resume['style']) {
  return (style.sectionIcons ?? defaultSectionIcons)[style.template]
}
export type Update = (change: Partial<Resume>, key?: string) => void
export const emptyEntry: Entry = { title: '', role: '', dates: '', detail: '' }
export function section(kind: Section['kind'], title: string, text = '', entries: Entry[] = []): Section {
  return { kind, title, text, entries, hidden: false }
}
export function blank(): Resume {
  return {
    title: '未命名简历',
    profile: { name: '', role: '', phone: '', email: '', city: '', website: '', photo: '', extra: [] },
    sections: [section('summary', '个人简介'), section('work', '工作经历'), section('project', '项目经历'), section('education', '教育背景'), section('skills', '专业技能')],
    style: initialStyle,
  }
}
export const sample: Resume = {
  title: '林知夏的简历',
  profile: {
    name: '林知夏', role: '高级产品设计师', phone: '138 0013 8000',
    city: '上海', email: 'zhixia.lin@example.com', website: 'www.zhixia.design',
    photo: '/headshot.jpg', extra: [],
  },
  sections: [
    section('summary', '个人简介', '5 年互联网产品设计经验，专注于 B 端与 C 端产品的用户体验设计。擅长从用户研究中挖掘需求，通过数据驱动设计决策，兼顾用户体验与商业目标。'),
    section('work', '工作经历', '', [
      {
        title: '字节跳动', role: '高级产品设计师', dates: '2022.07 — 至今',
        detail: '负责飞书协作工具的核心体验设计，主导文档编辑器与知识库的体验升级。\n搭建设计组件库与交互规范，覆盖 80+ 个核心组件，提升团队协作效率 30%。\n通过用户访谈与可用性测试，优化新用户引导流程，激活率提升 18%。',
      },
      {
        title: '小红书', role: '产品设计师', dates: '2020.07 — 2022.06',
        detail: '负责社区内容发布与创作者中心的交互和视觉设计，提升内容创作体验。\n主导笔记发布流程改版，简化图片编辑路径，发布完成率提升 15%。',
      },
    ]),
    section('project', '项目经历', '', [
      {
        title: '飞书知识库体验升级', role: '设计负责人', dates: '2023.03 — 2023.09',
        detail: '重构知识空间信息架构与导航系统，降低多层级文档的查找成本。\n联合产品与研发团队完成 3 轮方案验证，用户平均查找时长缩短 26%。',
      },
    ]),
    section('education', '教育背景', '', [
      { title: '同济大学', role: '视觉传达设计 · 本科', dates: '2016.09 — 2020.06', detail: '', honors: ['英语六级（CET-6）', '校级优秀毕业生'] },
    ]),
    section('skills', '专业技能', 'Figma、Sketch、Principle、用户研究、交互设计、设计系统'),
  ],
  style: initialStyle,
}

function fields(value: object, model: object) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === Object.keys(model).length
    && Object.keys(model).every(k => typeof Reflect.get(value,k) === typeof Reflect.get(model,k))
}

export function mergeHonors(current: string[], text: string) {
  const names = text.split(/[,，、;；\r\n]+/).map(name => name.trim()).filter(Boolean)
  return [...new Set([...current,...names])]
}

export const honorMaxLength = 60

function validEntry(entry: Entry, kind: Section['kind']) {
  if (!entry || typeof entry !== 'object') return false
  const { honors, ...base } = entry
  return fields(base,emptyEntry) && (honors === undefined ||
    (kind === 'education' && Array.isArray(honors) &&
      honors.every(name => typeof name === 'string' && name.trim() && name.length <= honorMaxLength) &&
      new Set(honors).size === honors.length))
}

export function parseResume(raw: string): Resume {
  const r: Resume = JSON.parse(raw)
  return validateResume(r)
}

function validateResume(r: Resume): Resume {
  if (!fields(r,sample)) throw Error('请提供简历标题、个人信息、模块和样式。')
  const { profile: p, style: s } = r
  if (!fields(p,sample.profile) || !Array.isArray(p.extra)
    || !p.extra.every(item => fields(item, { label:'', value:'' }))) {
    throw Error('个人信息 profile 格式不正确，请对照导出示例检查。')
  }
  if (p.photo && p.photo !== sample.profile.photo && !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(p.photo)) {
    throw Error('照片格式不正确，请使用内嵌 JPEG 或将 photo 设为空字符串。')
  }
  if (!Array.isArray(r.sections)) throw Error('模块 sections 必须是数组。')
  r.sections.forEach((item,i) => {
    if (!fields(item,sample.sections[0])
      || !['summary','work','project','education','skills','custom'].includes(item.kind)
      || !Array.isArray(item.entries) || !item.entries.every(entry => validEntry(entry,item.kind))) {
      throw Error('第 '+(i+1)+' 个模块格式不正确，请检查模块类型和条目。')
    }
  })
  if (!s) throw Error('缺少样式 style。')
  const {sectionIcons = defaultSectionIcons, ...baseStyle} = s
  const valid = fields(baseStyle,initialStyle) && [0,1,2].includes(s.template) && [0,1,2].includes(s.font)
    && Array.isArray(sectionIcons) && sectionIcons.length === templates.length && sectionIcons.every(value => typeof value === 'boolean')
    && /^#[a-f0-9]{6}$/i.test(s.color)
    && s.size >= 13 && s.size <= 20 && s.leading >= 1.3 && s.leading <= 2
    && s.gap >= 12 && s.gap <= 40 && s.margin >= 30 && s.margin <= 72
  if (!valid) throw Error('样式 style 格式不正确或数值超出范围。')
  return r
}

export const maxJsonBytes = 5 * 1024 * 1024

export function serializeResume(resume: Resume) {
  return JSON.stringify({ version: 1, ...resume }, null, 2) + '\n'
}

export function readResumeJSON(text: string): Resume {
  if (new Blob([text]).size > maxJsonBytes) throw Error('请选择 5 MB 以内的简历。')
  let data
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw Error('JSON 语法错误，请检查引号、逗号和括号。')
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('简历必须是 JSON 对象。')
  const { version, ...draft } = data
  if (version !== undefined && version !== 1) throw Error('暂不支持这个版本的简历，请使用版本 1。')
  const resume = validateResume(draft)
  // Keep pasted files from turning a small JSON payload into thousands of DOM nodes.
  const content = JSON.stringify({ ...resume, profile:{...resume.profile,photo:''} })
  if (content.length > 200000 || content.split('\\n').length > 2000 ||
      resume.sections.length > 100 || resume.profile.extra.length > 100 ||
      resume.sections.reduce((count,s) => count + s.entries.length,0) > 500) {
    throw Error('简历内容过多，请减少文字或条目后重试。')
  }
  return resume
}

export function move<T>(items: T[], from: number, to: number) {
  const result = [...items]
  result.splice(to, 0, ...result.splice(from, 1))
  return result
}

// A heading stays with the first line of content that follows it.
export function paginate(rows: { height: number, keepNext: boolean }[], available: number) {
  const pages: number[][] = [[]]
  let used = 0
  rows.forEach((row, i) => {
    let height = row.height
    for (let k = i; rows[k].keepNext && rows[k + 1]; k++) height += rows[k + 1].height
    if (used && used + height > available) {
      pages.push([])
      used = 0
    }
    pages[pages.length - 1].push(i)
    used += row.height
  })
  return pages
}

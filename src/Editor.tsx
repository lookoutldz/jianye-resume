import { useRef, useState, type ReactNode } from 'react'
import {
  ArrowDown, ArrowUp, Camera, Check, ChevronDown, CirclePlus, Eye, EyeOff,
  Globe, GripVertical, LayoutTemplate, Mail, MapPin,
  PencilLine, Phone, Plus, RotateCcw, SlidersHorizontal, Trash2, UserRound, X, type LucideIcon,
} from 'lucide-react'
import { blank, colors, defaultSectionIcons, emptyEntry, fonts, honorMaxLength, initialStyle, mergeHonors, move, sample, section, showSectionIcons, templates, type Entry, type Profile, type Resume, type Section, type Update } from './model'
import { sectionIcons } from './sectionIcons'
import { useSectionSort } from './useSectionSort'

type Props = { resume: Resume, update: Update }
const tabs = [ ['内容编辑', PencilLine], ['简历模板', LayoutTemplate], ['样式设置', SlidersHorizontal] ] as const

function Field({ label, value, change, icon: Icon, placeholder, length = 70 }: {
  label: string, value: string, change: (value:string) => void, icon?: LucideIcon, placeholder?: string, length?: number
}) {
  return <label className="field">{label}
    <span>{Icon && <Icon size={16} />}<input maxLength={length} value={value} placeholder={placeholder || '请输入' + label} onChange={e => change(e.target.value)} /></span>
  </label>
}

function Panel({ title, icon: Icon, open, toggle, controls, children, marker = '' }: {
  title: string, icon: LucideIcon, open: boolean, toggle: () => void, controls?: ReactNode, children: ReactNode
  marker?: string
}) {
  return <section className={'panel ' + marker}>
    <div className="panel-head">
      <button className="panel-title" aria-expanded={open} onClick={toggle}><span><Icon size={19} /></span>{title}</button>
      {controls}
      <button className="icon" title={open ? '收起' : '展开'} onClick={toggle}><ChevronDown size={19} className={open ? 'up' : ''} /></button>
    </div>
    {open && <div className="panel-body">{children}</div>}
  </section>
}

async function resizePhoto(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw Error()
  const img = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const ratio = Math.min(1, 900 / Math.max(img.width, img.height))
  canvas.width = Math.max(1, Math.round(img.width * ratio))
  canvas.height = Math.max(1, Math.round(img.height * ratio))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  return canvas.toDataURL('image/jpeg', 0.91)
}

function Basic({ resume: { profile: p }, update }: Props) {
  const photoInput = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')
  const set = (patch: Partial<Profile>, key?: string) => update({ profile: { ...p, ...patch } }, key)
  const field = (label: string, k: keyof Omit<Profile,'extra'>, icon?: LucideIcon) =>
    <Field label={label} value={p[k]} icon={icon} change={value => set({ [k]: value }, k)} length={k === 'name' ? 32 : 64} />
  return <div className="basic">
    <div className="identity">
      <div>{field('姓名','name')}{field('求职意向','role')}</div>
      <div className="photo">
        <button className="portrait" onClick={() => photoInput.current?.click()} disabled={status === '处理中…'}>
          {p.photo && <img src={p.photo} alt="简历证件照" />}
          <span><Camera size={15}/>{p.photo ? '更换照片' : '上传照片'}</span>
        </button>
        {p.photo && <button className="remove-photo" title="移除照片" onClick={() => set({ photo: '' })}><X size={13}/></button>}
        <input hidden type="file" ref={photoInput} accept="image/jpeg,image/png,image/webp" onChange={async e => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          setStatus('处理中…')
          try {
            set({ photo: await resizePhoto(file) })
            setStatus('')
          } catch { setStatus('请选择 10 MB 以内的 JPG、PNG 或 WebP 照片') }
        }} />
      </div>
    </div>
    {status && <small role="status">{status}</small>}
    <div className="fields">
      {field('手机号码','phone',Phone)}{field('电子邮箱','email',Mail)}
      {field('所在城市','city',MapPin)}{field('个人网站','website',Globe)}
    </div>
    {p.extra.map((item, i) => <div className="extra" key={i}>
      {(['label','value'] as const).map(k => <Field label={k === 'label' ? '字段名称' : '内容'} key={k} value={item[k]} length={k === 'label' ? 10 : 40}
        change={value => set({ extra: p.extra.with(i, { ...item, [k]: value }) }, k+i)}/>)}
      <button className="icon" title="删除字段" onClick={() => set({ extra: p.extra.filter((_,j) => i !== j) })}><X size={16}/></button>
    </div>)}
    {p.extra.length < 6 && <button className="link" onClick={() => set({ extra: [...p.extra, { label:'', value:'' }] })}><CirclePlus size={16}/>添加更多信息</button>}
  </div>
}

function Honors({ values, change }: { values: string[], change: (values: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [draft,setDraft] = useState('')
  const [message,setMessage] = useState('')
  function add(text:string) {
    const next = mergeHonors(values,text)
    if (next.some(name => name.length > honorMaxLength)) {
      setMessage('单个标签最多 ' + honorMaxLength + ' 个字符，请拆分后添加。')
      return
    }
    if (next.length > values.length) change(next)
    setMessage(next.length === values.length && text.trim() ? '请填写新的荣誉或证书，重复项会自动忽略。' : '')
    setDraft('')
  }
  return <div className="honors">
    <div className="honor-input">
      <label className="field">荣誉与证书
        <input ref={input} value={draft} enterKeyHint="done" placeholder="如 CET-6、优秀毕业生"
          onChange={event => { setDraft(event.target.value); setMessage('') }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
            if (event.key === 'Enter') {
              event.preventDefault()
              add(draft)
            }
          }}
          onPaste={event => {
            const pasted = event.clipboardData.getData('text')
            if (!/[\r\n]/.test(pasted)) return
            event.preventDefault()
            const { selectionStart, selectionEnd } = event.currentTarget
            setDraft(draft.slice(0,selectionStart ?? 0) + pasted.trim().replace(/[\r\n]+/g,'、') + draft.slice(selectionEnd ?? draft.length))
            setMessage('')
          }}/>
      </label>
      <button disabled={!draft.trim()} aria-label="添加荣誉与证书" onClick={() => { add(draft); input.current?.focus() }}>
        <Plus size={16}/>添加
      </button>
    </div>
    <small role="status" className={message ? 'danger' : ''}>{message || '按回车添加，多个标签用顿号或逗号分隔'}</small>
    {values.length > 0 && <div className="honor-tags">{values.map((name,i) =>
      <span key={name}>{name}
        <button aria-label={'移除' + name} onClick={() => { setMessage(''); change(values.filter((_,j) => j !== i)) }}><X size={14}/></button>
      </span>)}</div>}
  </div>
}

function Entries({ item, change }: { item: Section, change: (patch: Partial<Section>, key?:string) => void }) {
  const [keys] = useState(editorKeys<Entry>)
  const labels = item.kind === 'work' ? ['公司名称','职位名称'] : item.kind === 'education' ? ['学校名称','专业与学历'] : ['项目名称','担任角色']
  return <>
    {item.entries.map((entry,i) => {
      const id = keys.get(entry)
      function edit<K extends keyof Entry>(k: K, value: Entry[K]) {
        const next = { ...entry,[k]:value }
        keys.bind(next,id)
        change({ entries:item.entries.with(i,next) }, k === 'honors' ? undefined : k+id)
      }
      return <div key={id} className="entry">
        <div className="row">
          <b>{entry.title || item.title + ' ' + (i+1)}</b>
          <button className="icon" title="上移条目" disabled={!i} onClick={() => change({ entries: move(item.entries, i, i-1) })}><ArrowUp size={16}/></button>
          <button className="icon" title="下移条目" disabled={i === item.entries.length-1} onClick={() => change({ entries: move(item.entries, i, i+1) })}><ArrowDown size={16}/></button>
          <button className="icon" title="删除条目" onClick={() => change({ entries: item.entries.filter((_,j) => i !== j) })}><Trash2 size={16}/></button>
        </div>
        <div className="fields">
          <Field label={labels[0]} value={entry.title} change={v => edit('title',v)}/>
          <Field label={labels[1]} value={entry.role} change={v => edit('role',v)}/>
        </div>
        <Field label="起止时间" placeholder="如 2023.06 — 至今" length={30} value={entry.dates} change={v => edit('dates',v)}/>
        {item.kind === 'education' && <Honors values={entry.honors ?? []} change={values => edit('honors',values)}/>}
        <label className="field">经历描述
          <textarea rows={4} value={entry.detail} placeholder="每行填写一个要点" onChange={e => edit('detail',e.target.value)}/>
        </label>
      </div>
    })}
    <button className="add" onClick={() => change({ entries: [...item.entries,{...emptyEntry}] })}><Plus size={17}/>添加{item.title}</button>
  </>
}

// Track editor identity across immutable edits, reordering and undo without
// adding UI-only identifiers to saved resumes or JSON exports.
function editorKeys<T extends object>() {
  const keys = new WeakMap<T,number>()
  let next = 1
  return {
    get(item:T) {
      if (!keys.has(item)) keys.set(item,next++)
      return keys.get(item)!
    },
    bind(item:T, key:number) { keys.set(item,key) },
  }
}

function Content({ resume, update }: Props) {
  const sections = resume.sections
  const [keys] = useState(editorKeys<Section>)
  const [opens, setOpens] = useState<Record<number,boolean>>({})
  const toggle = (id:number, open:boolean) => setOpens({ ...opens,[id]: !open })
  const basicOpen = opens[0] ?? true
  const { handleProps, indicator, marker, announcement } = useSectionSort(sections, (from,to) =>
    update({ sections: move(sections,from,to) }))
  return <>
    <Panel title="基本信息" icon={UserRound} open={basicOpen} toggle={() => toggle(0,basicOpen)}><Basic resume={resume} update={update}/></Panel>
    {sections.map((item,i) => {
      const id = keys.get(item)
      const open = opens[id] ?? (item.kind === 'summary')
      const change = (patch: Partial<Section>, key?:string) => {
        const next = { ...item,...patch }
        keys.bind(next,id)
        update({ sections: sections.with(i,next) }, key && id+'-'+key)
      }
      const limit = item.kind === 'summary' ? 300 : 2500
      return <Panel key={id} title={item.title || '自定义模块'} icon={sectionIcons[item.kind]} open={open} toggle={() => toggle(id,open)} marker={marker(i)}
        controls={<>
          <button {...handleProps(i)}><GripVertical size={19}/></button>
          <button className={'icon' + (item.hidden ? ' hidden-section' : '')} title={item.hidden ? '显示在简历中' : '从简历隐藏'} onClick={() => change({ hidden:!item.hidden })}>
            {item.hidden ? <EyeOff size={18}/> : <Eye size={18}/>}
          </button>
        </>}>
        {item.kind === 'custom' && <Field label="模块名称" value={item.title} length={24} change={title => change({title}, 'title')}/>}
        {['work','project','education'].includes(item.kind) ? <Entries item={item} change={change}/> :
          <div className="text-box">
            <textarea aria-label={item.title || '自定义模块'} rows={3} maxLength={limit} placeholder={'请输入' + item.title} value={item.text} onChange={e => change({ text:e.target.value },'text')}/>
            <span>{item.text.length} / {limit}</span>
          </div>}
        {item.kind === 'custom' && <button className="link danger" onClick={() => update({ sections: sections.filter((_,j) => i !== j) })}><Trash2 size={15}/>删除模块</button>}
      </Panel>
    })}
    <button className="add" onClick={() => {
      const item = section('custom','自定义模块')
      update({sections: [...sections, item]})
      setOpens({ ...opens, [keys.get(item)]:true })
    }}><Plus size={17}/>添加自定义模块</button>
    <span className="sort-announcement" role="status">{announcement}</span>
    {indicator && indicator.to >= 0 && <div className="sort-ghost" aria-hidden="true"
      style={{top:indicator.top, left:indicator.left, width:indicator.width}}>
      <GripVertical size={18}/><strong>{sections[indicator.from]?.title || '自定义模块'}</strong>
      <span>第 {indicator.to+1} 位</span>
    </div>}
    <div className="reset">{['清空简历','恢复示例'].map((title,i) => <button key={title} onClick={() => {
      if (confirm('确定要'+title+'吗？当前内容将被替换。')) {
        update(i ? sample : blank())
        setOpens({})
        document.querySelector('.edit-scroll')?.scrollTo(0,0)
      }
    }}>{title}</button>)}</div>
  </>
}

function Settings({ resume: { style }, update, gallery }: Props & { gallery:boolean }) {
  const change = (patch: Partial<typeof style>, key?:string) => update({style:{ ...style,...patch }}, key)
  const ranges = [['size','正文字号',13,20,1],['leading','行间距',1.3,2,0.05],['gap','模块间距',12,40,1],['margin','页边距',30,72,2]] as const
  if (gallery) return <div className="gallery">{templates.map((name,template) =>
    <button key={name} aria-pressed={template===style.template} onClick={() => change({template})}>
      <div aria-hidden="true" className={'mini mini-'+template} style={{color:style.color}}><strong>林知夏</strong><i/><i/>
        {[1,2,3].map(k => <div key={k}><b/><i/><i/><i/></div>)}
      </div>
      {name}{template===style.template && <Check size={17}/>}
    </button>)}</div>
  const iconsEnabled = showSectionIcons(style)
  return <div className="settings">
    <h3>主题颜色</h3>
    <div className="swatches">{colors.map(color => <button key={color} aria-label={color} style={{backgroundColor:color}} onClick={() => change({color})}>{style.color===color && <Check size={19}/>}</button>)}
      <input type="color" title="自定义颜色" value={style.color} onChange={e => change({color:e.target.value}, 'color')}/>
    </div>
    <button className="icon-switch" role="switch" aria-checked={iconsEnabled}
      onClick={() => change({ sectionIcons: (style.sectionIcons ?? defaultSectionIcons).with(style.template,!iconsEnabled) })}>
      显示模块图标<span aria-hidden="true"/>
    </button>
    <h3>简历字体</h3>
    <div className="font-choices">{fonts.map((name,font) => <button key={name} aria-pressed={font===style.font} onClick={() => change({font})}>{name}</button>)}</div>
    {ranges.map(([field,label,min,max,step]) => <label key={field}>{label}<output>{style[field]}{field==='leading' ? ' 倍' : ' px'}</output>
      <input type="range" value={style[field]} min={min} max={max} step={step} onChange={e => change({ [field]:e.target.valueAsNumber },field)}/>
    </label>)}
    <button className="link" onClick={() => update({style:initialStyle})}><RotateCcw size={15}/>恢复默认样式</button>
  </div>
}

export function Editor(props: Props) {
  const [tab,setTab] = useState(0)
  return <aside className="editor">
    <nav>{tabs.map(([name,Icon],i) => <button key={name} aria-pressed={tab===i} onClick={() => setTab(i)}><Icon size={18}/>{name}</button>)}</nav>
    <div className="edit-scroll" key={tab}>{tab === 0 ? <Content {...props}/> : <Settings {...props} gallery={tab===1}/>}</div>
  </aside>
}

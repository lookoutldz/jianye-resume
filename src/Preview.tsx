import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Globe, Mail, MapPin, Minus, Phone, Plus, Scan, type LucideIcon } from 'lucide-react'
import { paginate, showSectionIcons, type Profile, type Resume } from './model'
import { sectionIcons } from './sectionIcons'
import './paper.css'

const W = 794, H = 1123
const faces = ['', '"Songti SC", SimSun, serif', 'Kaiti SC, KaiTi, STKaiti, cursive']

function Identity({ profile: p }: { profile:Profile }) {
  const contacts: [LucideIcon,string][] = [[Phone,p.phone],[Mail,p.email],[MapPin,p.city],[Globe,p.website]]
  return <div className="paper-identity">
    <div>
      {p.name && <h1>{p.name}</h1>}
      {p.role && <div className="job">{p.role}</div>}
      <div className="contacts">
        {contacts.map(([Icon,value],i) => value && <span key={i}><Icon size={16}/>{value}</span>)}
      </div>
    </div>
    {p.photo && <img alt="证件照" src={p.photo}/>}
  </div>
}

function renderRows({profile,sections,style}: Resume) {
  const rows: { content: ReactNode, keepNext: boolean }[] = []
  const push = (content:ReactNode, keepNext=false) => rows.push({ content, keepNext })
  if (Object.values(profile).some(v => v.length)) push(<Identity profile={profile}/>)
  for (const item of profile.extra) {
    if (item.value) push(<div className="paper-extra">{item.label && item.label + ' · '}{item.value}</div>)
  }
  function paragraph(text:string, bullet=false) {
    for (const line of text.split('\n').filter(s => s.trim())) {
      // Bound the height of indivisible blocks even for pasted, unbroken text.
      const parts = line.match(/.{1,350}/gu) || []
      parts.forEach((part,i) => push(<div className={bullet ? i ? 'continued' : 'bullet' : 'paragraph'}>{part}</div>))
    }
  }
  for (const item of sections) {
    const entries = item.entries.filter(({title,role,dates,detail,honors}) =>
      honors?.length || [title,role,dates,detail].some(value => value.trim()))
    if (item.hidden || (!item.text.trim() && !entries.length)) continue
    if (item.title) {
      const Icon = sectionIcons[item.kind]
      push(<h2>{showSectionIcons(style) && <Icon aria-hidden="true" size="1.12em"/>}{item.title}</h2>,true)
    }
    paragraph(item.text)
    entries.forEach(({title,role,dates,detail,honors = []},i) => {
      if (title || role || dates) push(<div className={'paper-entry' + (i ? ' subsequent':'')}>
        <div>{title && <strong>{title}</strong>}{role && <span>{role}</span>}</div>
        <time>{dates}</time>
      </div>,!!detail.trim() || honors.length > 0)
      // Allow long lists to break across pages while keeping the first group with the school.
      for (let start = 0; start < honors.length; start += 6) {
        push(<div className="paper-honors">
          {honors.slice(start,start+6).map(name => <span key={name}>{name}</span>)}
        </div>)
      }
      paragraph(detail,true)
    })
  }
  return rows
}

function Pages({resume, scale}: {resume:Resume, scale:number}) {
  const { style } = resume
  const measure = useRef<HTMLDivElement>(null)
  const rows = useMemo(() => renderRows(resume), [resume])
  const [pages,setPages] = useState<ReactNode[][]>([[]])
  useLayoutEffect(() => {
    const nodes = Array.from(measure.current!.children)
    const metrics = nodes.map((node,i) => ({ height:node.getBoundingClientRect().height, keepNext:rows[i].keepNext }))
    const layout = paginate(metrics, H - style.margin * 2 - 8)
    setPages(layout.map(indices => indices.map(i => <div key={i}>{rows[i].content}</div>)))
  },[rows,style])
  const css = {
    '--accent':style.color, '--gap':style.gap+'px', '--margin':style.margin+'px',
    fontSize:style.size, lineHeight:style.leading, fontFamily:faces[style.font],
  } as CSSProperties
  const className = 'paper template-'+style.template
  return <>
    <div aria-hidden="true" className="measure"><div ref={measure} className={className} style={css}>
      {rows.map((row,i) => <div key={i}>{row.content}</div>)}
    </div></div>
    <div className="sheets">
      {pages.map((page,j) => <div key={j} className="sheet" style={{ width: W*scale, height: H*scale }}>
        <div style={{ transform: 'scale('+scale+')' }} className="scaled">
          <article aria-label={'第 '+(j+1)+' 页'} className={className} style={css}>
            {page}
          </article>
        </div>
      </div>)}
    </div>
  </>
}

export function Preview({resume}: {resume:Resume}) {
  const area = useRef<HTMLDivElement>(null)
  const [width,setWidth] = useState(0)
  const [zoom,setZoom] = useState<number>()
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(area.current!)
    return () => observer.disconnect()
  },[])
  const fit = Math.min(100, Math.max(25, Math.floor(width/W*100)))
  const percent = zoom ?? fit
  return <main className="preview">
    <div className="preview-tools" style={{maxWidth: Math.min(W,width)}}>
      <span className="live"><i/>实时预览</span>
      <div className="zoom">
        <button className="icon" title="缩小" disabled={percent<=25} onClick={() => setZoom(Math.max(25,percent-10))}><Minus size={16}/></button>
        <button className="percent" title="原始大小" onClick={() => setZoom(100)}>{percent}%</button>
        <button className="icon" title="放大" disabled={percent>=160} onClick={() => setZoom(Math.min(160,percent+10))}><Plus size={16}/></button>
        <i/>
        <button className="icon" title="适应宽度" onClick={() => setZoom(undefined)}><Scan size={17}/></button>
      </div>
    </div>
    <div className="preview-scroll" ref={area}>
      <Pages resume={resume} scale={percent/100}/>
    </div>
  </main>
}

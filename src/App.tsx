import { useEffect, useRef, useState } from 'react'
import { ChevronDown, CloudCheck, CloudOff, Download, Eye, FileJson, LoaderCircle, Pencil, Printer, Redo2, Undo2, X } from 'lucide-react'
import { Editor } from './Editor'
import { Preview } from './Preview'
import { parseResume, sample, type Resume, type Update } from './model'
import { downloadPDF } from './export'
import { ResumeJSON } from './ResumeJSON'
import './App.css'

const storageKey = 'jianye.resume.v1'
function loadDraft() {
  try {
    const raw = localStorage.getItem(storageKey)
    return { resume: raw ? parseResume(raw) : sample, failed:false }
  } catch { return { resume:sample, failed:true } }
}

type History = { past: Resume[], current: Resume, future: Resume[], key?:string, time?:number }

function App() {
  const [start] = useState(loadDraft)
  const [saved,setSaved] = useState(!start.failed)
  const [history,setHistory] = useState<History>({ past:[], current:start.resume, future:[] })
  const { current:resume, past, future } = history
  const [preview,setPreview] = useState(false)
  const [renaming,setRenaming] = useState(false)
  const [exporting,setExporting] = useState(false)
  const [error,setError] = useState('')
  const [menu,setMenu] = useState(false)
  const [jsonOpen,setJsonOpen] = useState(false)
  const [documentId,setDocumentId] = useState(0)
  const options = useRef<HTMLDivElement>(null)

  const update: Update = (patch,key) => {
    const time = Date.now()
    setHistory(h => ({
      past: key && h.key === key && time - (h.time ?? 0) < 900 ? h.past : [...h.past.slice(-59),h.current],
      current:{ ...h.current,...patch }, future:[], key, time,
    }))
  }
  function undo() {
    setHistory(h => h.past.length ? { past:h.past.slice(0,-1), current:h.past.at(-1)!, future:[h.current,...h.future] } : h)
  }
  function redo() {
    setHistory(h => h.future.length ? { past:[...h.past,h.current], current:h.future[0], future:h.future.slice(1) } : h)
  }

  useEffect(() => {
    if (start.failed && resume === start.resume) return
    queueMicrotask(() => {
      try {
        localStorage.setItem(storageKey,JSON.stringify(resume))
        setSaved(true)
      } catch { setSaved(false) }
    })
  },[resume,start])

  useEffect(() => {
    function keydown(e:KeyboardEvent) {
      if (e.isComposing || jsonOpen) return
      if (e.key === 'Escape') { setMenu(false); setPreview(false) }
      if (!(e.ctrlKey || e.metaKey) || e.altKey || exporting) return
      const key = e.key.toLowerCase()
      if (key === 'z' || key === 'y') {
        if (e.target instanceof HTMLInputElement && e.target.name === 'title') return
        e.preventDefault()
        if (key === 'y' || e.shiftKey) redo()
        else undo()
      }
    }
    function outside(e:PointerEvent) {
      if (!options.current?.contains(e.target as Node)) setMenu(false)
    }
    document.addEventListener('keydown',keydown)
    document.addEventListener('pointerdown',outside)
    return () => {
      document.removeEventListener('keydown',keydown)
      document.removeEventListener('pointerdown',outside)
    }
  },[exporting,jsonOpen])

  async function exportPDF() {
    setExporting(true)
    setMenu(false)
    setError('')
    try {
      await downloadPDF(resume.title)
    } catch {
      setError('导出失败，请重试或使用「打印 / 另存为 PDF」。')
    } finally { setExporting(false) }
  }
  return <div className={'app'+ (preview ? ' full':'')}>
    <header className="topbar">
      <div className="brand"><img src="/favicon.svg" alt=""/><span>简页</span></div>
      <div className="divider"/>
      {renaming ?
        <input className="rename" name="title" aria-label="简历名称" autoFocus maxLength={50} defaultValue={resume.title}
          onFocus={e => e.target.select()}
          onBlur={e => {
            const title = e.target.value.trim()
            if (title && title !== resume.title) update({title})
            setRenaming(false)
          }}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing) return
            if (e.key==='Enter') e.currentTarget.blur()
            if (e.key==='Escape') { e.currentTarget.value = resume.title; e.currentTarget.blur() }
          }} /> :
        <button className="file-name" title="修改简历名称" onClick={() => setRenaming(true)}><span>{resume.title}</span><Pencil size={15}/></button>}
      <span className={'save-state'+ (saved ? '' : ' warning')} title={saved ? '简历已保存在此浏览器' : '本地存储不可用或数据异常，请及时导出'}>
        {saved ? <CloudCheck size={18}/> : <CloudOff size={18}/>}{saved ? '已自动保存' : '保存异常'}
      </span>
      <div className="spacer"/>
      <div className="history">
        <button className="icon" title="撤销" disabled={!past.length} onClick={undo}><Undo2 size={19}/></button>
        <button className="icon" title="重做" disabled={!future.length} onClick={redo}><Redo2 size={19}/></button>
      </div>
      <div className="divider right"/>
      <button className="tool-button json-button" aria-label="JSON 导入导出" title="JSON 导入导出" disabled={exporting}
        onClick={() => { setMenu(false); setJsonOpen(true) }}><FileJson size={18}/><span>JSON</span></button>
      <button className="tool-button toggle-preview" aria-label={preview ? '返回编辑' : '预览'} onClick={() => setPreview(!preview)}>{preview ? <X size={17}/> : <Eye size={18}/>}<span>{preview ? '返回编辑' : '预览'}</span></button>
      <div ref={options} className="export">
        <button className="download" aria-label="导出 PDF" disabled={exporting} onClick={exportPDF}>{exporting ? <LoaderCircle className="spin" size={17}/> : <Download size={17}/>}<span>{exporting ? '导出中' : '导出 PDF'}</span></button>
        <button title="更多导出选项" className="more" aria-expanded={menu} onClick={() => setMenu(!menu)}><ChevronDown size={15}/></button>
        {menu && <div className="menu"><button onClick={() => { setMenu(false); window.print() }}><Printer size={17}/>打印 / 另存为 PDF</button></div>}
      </div>
    </header>
    <div className="workspace" key={documentId} inert={exporting}>
      <Editor resume={resume} update={update}/>
      <Preview resume={resume}/>
    </div>
    {jsonOpen && <ResumeJSON resume={resume} close={() => setJsonOpen(false)} onImport={draft => {
      update(draft)
      setPreview(false)
      setError('')
      setDocumentId(id => id + 1)
    }}/>}
    {error && <div className="toast" role="alert">{error}<button title="关闭提示" onClick={() => setError('')}><X size={16}/></button></div>}
  </div>
}
export default App

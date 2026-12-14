import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, FileJson, FileUp, X } from 'lucide-react'
import { maxJsonBytes, readResumeJSON, serializeResume, type Resume } from './model'
import './ResumeJSON.css'

type Props = {
  resume: Resume
  onImport: (draft: Resume) => void
  close: () => void
}

export function ResumeJSON({ resume, onImport, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const [source] = useState(() => serializeResume(resume))
  const [importing,setImporting] = useState(false)
  const [text,setText] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [copied,setCopied] = useState(false)

  useEffect(() => {
    const modal = dialog.current!
    modal.showModal()
    return () => modal.close()
  },[])

  async function copy() {
    setError('')
    try {
      await navigator.clipboard.writeText(source)
      setCopied(true)
    } catch {
      editor.current?.select()
      setError('无法自动复制，已选中 JSON，请手动复制。')
    }
  }

  function download() {
    setError('')
    try {
      const url = URL.createObjectURL(new Blob([source], {type:'application/json;charset=utf-8'}))
      const link = document.createElement('a')
      link.href = url
      link.download = (resume.title.trim() || '简历').replace(/[\\/:*?"<>|]/g,'_') + '.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      setError('下载失败，请复制 JSON 保存到本地。')
    }
  }

  async function selectFile(input: HTMLInputElement) {
    const selected = input.files?.[0]
    input.value = ''
    if (!selected) return
    setText('')
    setError('')
    if (selected.size > maxJsonBytes) {
      setError('请选择 5 MB 以内的简历。')
      return
    }
    setBusy(true)
    try {
      const raw = await selected.text()
      if (!raw.trim()) throw Error()
      setText(raw)
    } catch {
      setError('文件为空或无法读取，请重新选择。')
    } finally {
      setBusy(false)
    }
  }

  async function apply() {
    setBusy(true)
    setError('')
    try {
      const draft = readResumeJSON(text)
      if (draft.profile.photo.startsWith('data:')) {
        const image = new Image()
        image.src = draft.profile.photo
        try { await image.decode() } catch { throw Error('无法读取内嵌照片，请检查照片数据。') }
      }
      if (!dialog.current?.open) return
      onImport(draft)
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入失败，请检查简历格式。')
    } finally {
      setBusy(false)
    }
  }

  return <dialog ref={dialog} className="json-dialog" aria-labelledby="json-heading" onCancel={close}>
    <header>
      <FileJson size={22}/>
      <h2 id="json-heading">简历 JSON</h2>
      <button className="icon" title="关闭" onClick={close}><X size={20}/></button>
    </header>
    <div className="json-modes">
      {['导出 JSON','导入 JSON'].map((label,i) =>
        <button key={label} disabled={busy} aria-pressed={importing === !!i} onClick={() => {
          setImporting(!!i)
          setError('')
          setCopied(false)
        }}>{label}</button>)}
    </div>
    <div className="json-tools">
      <span>{importing ? '选择文件或粘贴 JSON' : '当前简历数据'}</span>
      {importing ? <>
        <input hidden type="file" ref={file} accept=".json,application/json" onChange={e => selectFile(e.target)}/>
        <button className="link" disabled={busy} onClick={() => file.current?.click()}><FileUp size={16}/>选择文件</button>
      </> : <button className="link" onClick={copy}>{copied ? <Check size={16}/> : <Copy size={16}/>}{copied ? '已复制' : '复制 JSON'}</button>}
    </div>
    <textarea ref={editor} key={String(importing)} aria-label="简历 JSON 数据" readOnly={!importing || busy}
      placeholder="在此粘贴简页导出的 JSON 内容…" wrap="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
      value={importing ? text : source} onChange={e => {setText(e.target.value); setError('')}}/>
    {error && <p role="alert">{error}</p>}
    <p>{importing ? '确认导入将替换当前简历并自动保存。本次编辑期间可撤销。' : '包含个人信息、照片、隐藏模块和样式。文件未加密，请妥善保管。'}</p>
    <footer>
      <button className="secondary" onClick={close}>{importing ? '取消' : '关闭'}</button>
      {importing
        ? <button className="primary" disabled={busy || !text.trim()} onClick={apply}>{busy ? '读取中…' : '确认导入'}</button>
        : <button className="primary" onClick={download}><Download size={16}/>下载 JSON</button>}
    </footer>
  </dialog>
}

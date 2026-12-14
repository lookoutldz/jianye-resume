export async function downloadPDF(title:string) {
  const [{jsPDF},{toJpeg}] = await Promise.all([import('jspdf'),import('html-to-image')])
  const pdf = new jsPDF({ unit:'mm', format:'a4', compress:true })
  const pages = Array.from(document.querySelectorAll<HTMLElement>('.sheets article'))
  await document.fonts.ready
  for (const [index,page] of pages.entries()) {
    await Promise.all(Array.from(page.querySelectorAll('img')).map(img => img.decode()))
    const jpg = await toJpeg(page, { quality:0.98, pixelRatio:2.5, backgroundColor:'#fff', skipFonts:true })
    if (index) pdf.addPage()
    pdf.addImage(jpg,'JPEG',0,0,210,297)
  }
  pdf.save((title.trim() || '简历').replace(/[\\/:*?"<>|]/g,'_')+'.pdf')
}

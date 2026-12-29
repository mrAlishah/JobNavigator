// Draws a PDF's pages as pictures (fork-owned; mobile.js loads this on a phone only).
// Phone browsers do not show a PDF inside a page: Android leaves the frame empty and
// iOS shows the first page. The legacy build also runs on phones a few years old.
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import PdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs?worker'

GlobalWorkerOptions.workerPort = new PdfWorker()

// → one canvas per page, `width` CSS pixels wide and sharp enough to zoom into
export async function drawPdf(url, width) {
  const task = getDocument({ data: await (await fetch(url)).arrayBuffer() })
  try {
    const pdf = await task.promise
    const pages = []
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const viewport = page.getViewport({ scale: (width * 3) / page.getViewport({ scale: 1 }).width })
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(viewport.width), height: Math.round(viewport.height) })
      canvas.setAttribute('role', 'img')
      canvas.setAttribute('aria-label', `Page ${n} of ${pdf.numPages}`)
      await page.render({ canvas, viewport }).promise
      pages.push(canvas)
    }
    return pages
  } finally { task.destroy() }
}

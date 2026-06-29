import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, extname } from 'path'
import Docxtemplater from 'docxtemplater'
import PizZip from 'pizzip'
import type { DataRow } from '../../shared/types'

function sanitizeFilename(name: string): string {
  return name.replace(/[<>:"/\\|?*]/g, '_').trim() || 'document'
}

function buildFilename(
  row: DataRow,
  index: number,
  filenameColumn?: string
): string {
  if (filenameColumn && row[filenameColumn]) {
    return `${sanitizeFilename(row[filenameColumn])}.docx`
  }

  const fallback =
    row['filename'] ||
    row['file_name'] ||
    row['имя_файла'] ||
    row['ФИО'] ||
    row['fio'] ||
    row['name']

  if (fallback) {
    return `${sanitizeFilename(fallback)}.docx`
  }

  return `document_${String(index + 1).padStart(4, '0')}.docx`
}

export function generateDocumentFromTemplate(
  templatePath: string,
  row: DataRow,
  outputPath: string
): void {
  const templateBuffer = readFileSync(templatePath)
  const zip = new PizZip(templateBuffer)

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '{', end: '}' }
  })

  doc.render(row)

  const outputBuffer = doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE'
  })

  writeFileSync(outputPath, outputBuffer)
}

export function generateDocumentsBatch(options: {
  templatePath: string
  rows: DataRow[]
  outputDir: string
  filenameColumn?: string
  onProgress?: (current: number, total: number, filename: string) => void
}): Array<{ row: number; message: string }> {
  const { templatePath, rows, outputDir, filenameColumn, onProgress } = options

  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true })
  }

  if (extname(templatePath).toLowerCase() !== '.docx') {
    throw new Error('Шаблон должен быть файлом .docx')
  }

  const errors: Array<{ row: number; message: string }> = []
  const usedNames = new Map<string, number>()

  rows.forEach((row, index) => {
    let filename = buildFilename(row, index, filenameColumn)
    const baseName = filename.replace(/\.docx$/i, '')

    if (usedNames.has(baseName)) {
      const count = (usedNames.get(baseName) ?? 1) + 1
      usedNames.set(baseName, count)
      filename = `${baseName}_${count}.docx`
    } else {
      usedNames.set(baseName, 1)
    }

    const outputPath = join(outputDir, filename)

    try {
      generateDocumentFromTemplate(templatePath, row, outputPath)
      onProgress?.(index + 1, rows.length, filename)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Неизвестная ошибка'
      errors.push({ row: index + 1, message })
    }
  })

  return errors
}

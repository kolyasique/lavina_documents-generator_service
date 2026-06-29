import { readFileSync } from 'fs'
import { extname } from 'path'
import { parse } from 'csv-parse/sync'
import * as XLSX from 'xlsx'
import type { DataRow, ReadDataResult } from '../../shared/types'

function normalizeRow(row: Record<string, unknown>): DataRow {
  const normalized: DataRow = {}

  for (const [key, value] of Object.entries(row)) {
    const trimmedKey = key.trim()
    if (!trimmedKey) continue
    normalized[trimmedKey] = value == null ? '' : String(value).trim()
  }

  return normalized
}

function readCsv(filePath: string): ReadDataResult {
  const content = readFileSync(filePath, 'utf-8')
  const records = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true
  }) as Record<string, unknown>[]

  const rows = records.map(normalizeRow)
  const columns = rows.length > 0 ? Object.keys(rows[0]) : []

  return { rows, columns }
}

function readXlsx(filePath: string): ReadDataResult {
  const workbook = XLSX.readFile(filePath)
  const sheetName = workbook.SheetNames[0]

  if (!sheetName) {
    return { rows: [], columns: [] }
  }

  const sheet = workbook.Sheets[sheetName]
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: ''
  })

  const rows = records.map(normalizeRow)
  const columns = rows.length > 0 ? Object.keys(rows[0]) : []

  return { rows, columns }
}

export function readDataFile(filePath: string): ReadDataResult {
  const extension = extname(filePath).toLowerCase()

  switch (extension) {
    case '.csv':
      return readCsv(filePath)
    case '.xlsx':
    case '.xls':
      return readXlsx(filePath)
    default:
      throw new Error(`Неподдерживаемый формат данных: ${extension}`)
  }
}

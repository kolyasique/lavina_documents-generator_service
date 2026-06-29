export type DataRow = Record<string, string>

export interface FileFilter {
  name: string
  extensions: string[]
}

export interface ReadDataResult {
  rows: DataRow[]
  columns: string[]
}

export interface GenerateOptions {
  templatePath: string
  dataPath: string
  outputDir: string
  filenameColumn?: string
}

export interface GenerateProgress {
  current: number
  total: number
  filename: string
}

export interface GenerateResult {
  generated: number
  outputDir: string
  errors: Array<{ row: number; message: string }>
}

export interface ElectronAPI {
  selectFile: (filters: FileFilter[]) => Promise<string | null>
  selectDirectory: () => Promise<string | null>
  readDataPreview: (dataPath: string) => Promise<ReadDataResult>
  generateDocuments: (
    options: GenerateOptions,
    onProgress?: (progress: GenerateProgress) => void
  ) => Promise<GenerateResult>
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}

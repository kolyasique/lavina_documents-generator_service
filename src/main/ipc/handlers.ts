import type { Dialog, IpcMain } from 'electron'
import { readDataFile } from '../services/dataReader'
import { generateDocumentsBatch } from '../services/documentGenerator'
import type { GenerateOptions, GenerateResult } from '../../shared/types'

export function registerIpcHandlers(ipcMain: IpcMain, dialog: Dialog): void {
  ipcMain.handle('dialog:selectFile', async (_event, filters) => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    return result.filePaths[0]
  })

  ipcMain.handle('dialog:selectDirectory', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory']
    })

    if (result.canceled || result.filePaths.length === 0) {
      return null
    }

    return result.filePaths[0]
  })

  ipcMain.handle('data:preview', async (_event, dataPath: string) => {
    return readDataFile(dataPath)
  })

  ipcMain.handle('documents:generate', async (event, options: GenerateOptions) => {
    const { rows } = readDataFile(options.dataPath)

    const errors = generateDocumentsBatch({
      templatePath: options.templatePath,
      rows,
      outputDir: options.outputDir,
      filenameColumn: options.filenameColumn,
      onProgress: (current, total, filename) => {
        event.sender.send('documents:progress', { current, total, filename })
      }
    })

    const result: GenerateResult = {
      generated: rows.length - errors.length,
      outputDir: options.outputDir,
      errors
    }

    return result
  })
}

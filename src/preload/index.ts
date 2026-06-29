import { contextBridge, ipcRenderer } from 'electron'
import type { ElectronAPI, GenerateOptions, GenerateProgress } from '../shared/types'

const api: ElectronAPI = {
  selectFile: (filters) => ipcRenderer.invoke('dialog:selectFile', filters),
  selectDirectory: () => ipcRenderer.invoke('dialog:selectDirectory'),
  readDataPreview: (dataPath) => ipcRenderer.invoke('data:preview', dataPath),
  generateDocuments: (options: GenerateOptions, onProgress) => {
    const progressHandler = (_event: Electron.IpcRendererEvent, progress: GenerateProgress) => {
      onProgress?.(progress)
    }

    if (onProgress) {
      ipcRenderer.on('documents:progress', progressHandler)
    }

    return ipcRenderer
      .invoke('documents:generate', options)
      .finally(() => {
        if (onProgress) {
          ipcRenderer.removeListener('documents:progress', progressHandler)
        }
      })
  }
}

contextBridge.exposeInMainWorld('api', api)

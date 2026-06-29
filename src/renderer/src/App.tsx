import { useState } from 'react'
import type { GenerateProgress, GenerateResult, ReadDataResult } from '../../shared/types'

const DOCX_FILTER = [{ name: 'Word', extensions: ['docx'] }]
const DATA_FILTERS = [
  { name: 'Таблицы', extensions: ['csv', 'xlsx', 'xls'] }
]

export default function App() {
  const [templatePath, setTemplatePath] = useState('')
  const [dataPath, setDataPath] = useState('')
  const [outputDir, setOutputDir] = useState('')
  const [filenameColumn, setFilenameColumn] = useState('')
  const [preview, setPreview] = useState<ReadDataResult | null>(null)
  const [progress, setProgress] = useState<GenerateProgress | null>(null)
  const [result, setResult] = useState<GenerateResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  async function pickTemplate() {
    const path = await window.api.selectFile(DOCX_FILTER)
    if (path) {
      setTemplatePath(path)
      setError(null)
    }
  }

  async function pickData() {
    const path = await window.api.selectFile(DATA_FILTERS)
    if (path) {
      setDataPath(path)
      setError(null)
      try {
        const data = await window.api.readDataPreview(path)
        setPreview(data)
        if (data.columns.length > 0 && !filenameColumn) {
          const preferred = data.columns.find((col) =>
            ['filename', 'file_name', 'имя_файла', 'ФИО', 'fio', 'name'].includes(col)
          )
          if (preferred) setFilenameColumn(preferred)
        }
      } catch (err) {
        setPreview(null)
        setError(err instanceof Error ? err.message : 'Не удалось прочитать файл данных')
      }
    }
  }

  async function pickOutputDir() {
    const path = await window.api.selectDirectory()
    if (path) {
      setOutputDir(path)
      setError(null)
    }
  }

  async function handleGenerate() {
    if (!templatePath || !dataPath || !outputDir) {
      setError('Выберите шаблон, файл данных и папку для сохранения')
      return
    }

    setIsGenerating(true)
    setError(null)
    setResult(null)
    setProgress(null)

    try {
      const generationResult = await window.api.generateDocuments(
        {
          templatePath,
          dataPath,
          outputDir,
          filenameColumn: filenameColumn || undefined
        },
        setProgress
      )
      setResult(generationResult)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка генерации')
    } finally {
      setIsGenerating(false)
      setProgress(null)
    }
  }

  const canGenerate = templatePath && dataPath && outputDir && !isGenerating

  return (
    <div className="app">
      <header className="header">
        <h1>Lavina — генератор документов</h1>
        <p>Массовая генерация DOCX из шаблона и таблицы CSV/XLSX</p>
      </header>

      <main className="content">
        <section className="card">
          <h2>1. Шаблон</h2>
          <p className="hint">
            В DOCX используйте плейсхолдеры вида <code>{'{имя_колонки}'}</code> — они
            совпадают с заголовками столбцов в таблице.
          </p>
          <div className="field-row">
            <input type="text" value={templatePath} readOnly placeholder="Путь к .docx шаблону" />
            <button type="button" onClick={pickTemplate}>Выбрать</button>
          </div>
        </section>

        <section className="card">
          <h2>2. Данные</h2>
          <p className="hint">Первая строка — заголовки колонок, далее — строки для генерации.</p>
          <div className="field-row">
            <input type="text" value={dataPath} readOnly placeholder="Путь к CSV или XLSX" />
            <button type="button" onClick={pickData}>Выбрать</button>
          </div>

          {preview && (
            <div className="preview">
              <p>
                Найдено строк: <strong>{preview.rows.length}</strong>, колонок:{' '}
                <strong>{preview.columns.length}</strong>
              </p>
              <label className="select-label">
                Колонка для имени файла (необязательно)
                <select
                  value={filenameColumn}
                  onChange={(e) => setFilenameColumn(e.target.value)}
                >
                  <option value="">Авто (document_0001.docx)</option>
                  {preview.columns.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </label>
              {preview.rows.length > 0 && (
                <table>
                  <thead>
                    <tr>
                      {preview.columns.map((col) => (
                        <th key={col}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.slice(0, 5).map((row, index) => (
                      <tr key={index}>
                        {preview.columns.map((col) => (
                          <td key={col}>{row[col]}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {preview.rows.length > 5 && (
                <p className="hint">Показаны первые 5 строк из {preview.rows.length}</p>
              )}
            </div>
          )}
        </section>

        <section className="card">
          <h2>3. Папка вывода</h2>
          <div className="field-row">
            <input type="text" value={outputDir} readOnly placeholder="Куда сохранить документы" />
            <button type="button" onClick={pickOutputDir}>Выбрать</button>
          </div>
        </section>

        {error && <div className="alert alert-error">{error}</div>}

        {progress && (
          <div className="alert alert-info">
            Генерация: {progress.current} / {progress.total} — {progress.filename}
          </div>
        )}

        {result && (
          <div className={`alert ${result.errors.length ? 'alert-warn' : 'alert-success'}`}>
            Создано документов: {result.generated}. Папка: {result.outputDir}
            {result.errors.length > 0 && (
              <ul>
                {result.errors.map((item) => (
                  <li key={item.row}>
                    Строка {item.row}: {item.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <button
          type="button"
          className="generate-btn"
          disabled={!canGenerate}
          onClick={handleGenerate}
        >
          {isGenerating ? 'Генерация...' : 'Сгенерировать документы'}
        </button>
      </main>
    </div>
  )
}

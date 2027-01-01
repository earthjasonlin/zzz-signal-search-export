jest.mock('electron', () => ({
  app: { getPath: () => 'downloads' },
  ipcMain: { handle: jest.fn() },
  dialog: { showSaveDialogSync: () => 'signals.xlsx' }
}), { virtual: true })
jest.mock('fs-extra', () => ({ ensureFile: jest.fn(), writeFile: jest.fn() }), { virtual: true })
jest.mock('./getData', () => ({ getData: jest.fn() }))
jest.mock('./config', () => ({ lang: 'zh-cn' }))
jest.mock('./i18n', () => ({
  excel: { header: { name: 'Name' }, customFont: 'Arial', filePrefix: 'Signals', fileType: 'Excel' },
  ui: { data: { star4: 'S' } }
}))

const { ipcMain } = require('electron')
const fs = require('fs-extra')
const { getData } = require('./getData')
const ExcelJS = require('./module/exceljs.min.js')
require('./excel')
const exportExcel = ipcMain.handle.mock.calls.find(([name]) => name === 'SAVE_EXCEL')[1]

test.each([
  ['en-us', undefined, 'Exclusive Channel'],
  [undefined, undefined, '独家频段'],
  ['ja-jp', new Map(), '独家频段'],
  ['zh-cn', new Map([['2', '自定义']]), '自定义']
])('exports imported %s records using a saved or localized sheet name', async (lang, typeMap, expected) => {
  const uid = '100000001'
  const log = { id: '1', name: 'Agent', rank_type: '4', gacha_type: '2', time: '2026-01-02 12:00:00' }
  const result = new Map([['2', [log]], ['999', [{ ...log, id: '2', gacha_type: '999' }]]])
  getData.mockReturnValue({ current: uid, dataMap: new Map([[uid, { uid, lang, typeMap, result }]]) })
  fs.writeFile.mockClear()

  await exportExcel()

  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(fs.writeFile.mock.calls[0][1])
  expect(workbook.worksheets.map(sheet => sheet.name)).toEqual([expected, '999', 'rawData'])
  expect(workbook.getWorksheet(expected).getCell('B2').value).toBe('Agent')
  expect(workbook.getWorksheet('rawData').getCell('B3').value).toBe('999')
})

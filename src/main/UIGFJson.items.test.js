jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn() },
  dialog: { showOpenDialogSync: () => ['signals.json'] }
}), { virtual: true })
jest.mock('fs-extra', () => ({ readJsonSync: jest.fn() }), { virtual: true })
jest.mock('./getData', () => ({
  getData: () => ({ dataMap: new Map() }),
  saveData: jest.fn(),
  changeCurrent: jest.fn(),
  convertTimeZone: time => time
}))
jest.mock('./config', () => ({ lang: 'zh-cn' }))
jest.mock('./i18n', () => ({ uigf: { fileType: 'UIGF' } }))
jest.mock('./utils', () => ({ sendMsg: jest.fn() }))
jest.mock('../idJson.json', () => ({
  'zh-cn': { '12001': { name: '本地名称', item_type: '音擎', rank_type: 2 } }
}))

const { ipcMain } = require('electron')
const fs = require('fs-extra')
require('./UIGFJson')
const importJson = ipcMain.handle.mock.calls.find(([name]) => name === 'IMPORT_UIGF_JSON')[1]

async function importSignals(lang, list) {
  const uid = '100000001'
  fs.readJsonSync.mockReturnValue({
    info: { version: 'v4.1' },
    nap: [{ uid, lang, timezone: 8, list }]
  })
  const { dataMap } = await importJson()
  return dataMap.get(uid).result
}

test('an unknown item keeps its imported fields alongside localized items', async () => {
  const common = { gacha_type: '2', time: '2026-01-02 12:00:00' }
  const known = { ...common, id: '1', item_id: '12001', name: 'Original', item_type: 'W-Engine' }
  const unknown = { ...common, id: '2', item_id: '90001', name: 'New agent', item_type: 'Agent', rank_type: '4' }
  const minimal = { ...common, id: '3', item_id: '90002' }
  const result = await importSignals('zh-cn', [known, unknown, minimal])

  expect(result.get('2')).toMatchObject([
    { ...known, name: '本地名称', item_type: '音擎', rank_type: '2' },
    unknown,
    minimal
  ])
})

test.each(['fr-fr', undefined])('an empty history can be imported with language %j', async lang => {
  expect(await importSignals(lang, [])).toEqual(new Map())
})

test('fills missing ranks from the Chinese dictionary without changing the import language', async () => {
  const uid = '100000001'
  const common = { gacha_type: '2', time: '2026-01-02 12:00:00', item_id: '12001' }
  const list = [
    { ...common, id: '1', name: 'Original', item_type: 'W-Engine' },
    { ...common, id: '2', name: 'Original', item_type: 'W-Engine', rank_type: '3' }
  ]
  fs.readJsonSync.mockReturnValue({
    info: { version: 'v4.1' },
    nap: [{ uid, lang: 'fr-fr', timezone: 8, list }]
  })
  const { dataMap } = await importJson()
  const account = dataMap.get(uid)
  expect(account.lang).toBe('fr-fr')
  expect(account.result.get('2').map(item => item.rank_type)).toEqual(['2', '3'])
})

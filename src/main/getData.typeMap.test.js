jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn() },
  dialog: { showOpenDialogSync: () => ['signals.json'] }
}), { virtual: true })
jest.mock('fs-extra', () => ({
  ensureDir: jest.fn(), readdir: jest.fn(), readJsonSync: jest.fn()
}), { virtual: true })
jest.mock('./config', () => ({ current: '100000001', lang: 'zh-cn', save: jest.fn() }))
jest.mock('./i18n', () => ({ uigf: { fileType: 'UIGF' } }))
jest.mock('./utils', () => ({
  readJSON: jest.fn(), saveJSON: jest.fn(), sendMsg: jest.fn(), userDataPath: 'data'
}))
jest.mock('./module/system-proxy', () => ({}))
jest.mock('./module/node-mitmproxy', () => ({}))

const uid = '100000001'
const signals = [['2', [{ id: '1', count: '1', name: 'Agent' }]]]

function setup() {
  jest.resetModules()
  const fs = require('fs-extra')
  const { ipcMain } = require('electron')
  const { saveData } = require('./getData')
  const { readJSON, saveJSON } = require('./utils')
  fs.readdir.mockImplementation((dir, done) => done(null, [`gacha-list-${uid}.json`]))
  const readData = ipcMain.handle.mock.calls.find(([name]) => name === 'READ_DATA')[1]
  return { readData, saveData, readJSON, saveJSON, fs, ipcMain }
}

test('channel names and signal records survive a JSON save and reload', async () => {
  const { readData, saveData, readJSON, saveJSON } = setup()
  const typeMap = new Map([['2', 'Exclusive Channel']])
  const data = { uid, lang: 'en-us', typeMap, result: new Map(signals), region_time_zone: -5, deleted: false }
  await saveData(data)
  readJSON.mockReturnValue(JSON.parse(JSON.stringify(saveJSON.mock.calls[0][1])))

  const { dataMap } = await readData()

  expect(dataMap.get(uid)).toEqual(data)
  expect(data.typeMap).toBe(typeMap)
})

test.each([
  [{}, []],
  [{ 2: '独家频段' }, [['2', '独家频段']]],
  [[['2', '独家频段']], [['2', '独家频段']]],
  [undefined, []]
])('loads signal records with saved channel data %j without rewriting them', async (typeMap, entries) => {
  const { readData, readJSON, saveJSON } = setup()
  readJSON.mockReturnValue({ uid, typeMap, result: signals })

  const { dataMap } = await readData()

  expect(dataMap.get(uid)).toEqual({ uid, typeMap: new Map(entries), result: new Map(signals) })
  expect(saveJSON).not.toHaveBeenCalled()
})

test('importing more signals preserves the saved channel names and other fields', async () => {
  const { readData, readJSON, saveJSON, fs, ipcMain } = setup()
  require('./UIGFJson')
  const importData = ipcMain.handle.mock.calls.find(([name]) => name === 'IMPORT_UIGF_JSON')[1]
  const saved = { uid, typeMap: [['2', '独家频段']], lang: 'zh-cn', region_time_zone: 8, deleted: false }
  readJSON.mockReturnValue({ ...saved, result: signals })
  fs.readJsonSync.mockReturnValue({
    info: { version: 'v4.1' },
    nap: [{ uid, lang: 'en-us', timezone: 8, list: [
      { id: '2', gacha_type: '2', item_id: '12001', time: '2026-01-02 12:00:00' }
    ] }]
  })
  await readData()

  const { dataMap } = await importData()

  expect(dataMap.get(uid).typeMap).toEqual(new Map(saved.typeMap))
  expect(dataMap.get(uid).result.get('2').map(item => item.id)).toEqual(['1', '2'])
  expect(saveJSON).toHaveBeenCalledWith(`gacha-list-${uid}.json`, expect.objectContaining(saved))
})

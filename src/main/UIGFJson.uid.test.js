jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn() },
  dialog: { showOpenDialogSync: () => ['signals.json'] }
}), { virtual: true })
jest.mock('fs-extra', () => ({
  ensureDir: jest.fn(),
  readdir: jest.fn(),
  readJsonSync: jest.fn()
}), { virtual: true })
jest.mock('./config', () => ({ current: 0, lang: 'zh-cn', save: jest.fn() }))
jest.mock('./i18n', () => ({ uigf: { fileType: 'UIGF' } }))
jest.mock('./utils', () => ({
  readJSON: jest.fn(), saveJSON: jest.fn(), sendMsg: jest.fn(), userDataPath: 'data'
}))
jest.mock('./module/system-proxy', () => ({}))
jest.mock('./module/node-mitmproxy', () => ({}))

test.each([
  ['v4.0', '100000002', '100000002', 100000002],
  ['v4.1', 100000002, '100000002', '100000002'],
  ['v4.1', '100000002', 100000002, '100000002'],
  ['v4.0', 100000002, 100000002, 100000002],
  ['v4.1', '0100000002', '0100000002', '0100000002']
])('%s merges saved UID %j, current UID %j and imported UID %j', async (version, saved, current, incoming) => {
  jest.resetModules()
  const { ipcMain } = require('electron')
  const fs = require('fs-extra')
  const { readJSON, saveJSON } = require('./utils')
  require('./config').current = current
  require('./UIGFJson')
  const handler = event => ipcMain.handle.mock.calls.find(([name]) => name === event)[1]
  const uid = String(saved)
  const other = '100000001'
  const record = { id: '1', gacha_type: '2', item_id: '12001', time: '2026-01-02 12:00:00' }
  const files = [other, saved].map(id => `gacha-list-${id}.json`)
  fs.readdir.mockImplementation((dir, done) => done(null, files))
  readJSON.mockImplementation((dir, file) => ({
    uid: file === files[0] ? other : saved,
    lang: 'zh-cn', region_time_zone: 8, result: [['2', [record]]]
  }))
  fs.readJsonSync.mockReturnValue({
    info: { version },
    nap: [{ uid: incoming, lang: 'zh-cn', timezone: 8, list: [{ ...record, id: '2' }] }]
  })

  const loaded = await handler('READ_DATA')()
  expect(loaded.current).toBe(uid)
  expect(loaded.dataMap.get(uid).uid).toBe(uid)
  const imported = await handler('IMPORT_UIGF_JSON')()
  expect(imported.current).toBe(uid)
  expect([...imported.dataMap.keys()]).toEqual([other, uid])
  expect(imported.dataMap.get(uid).result.get('2').map(item => item.id)).toEqual(['1', '2'])
  expect(saveJSON).toHaveBeenCalledWith(files[1], expect.objectContaining({ uid }))
})

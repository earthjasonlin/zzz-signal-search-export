const { mergeData, mergeList } = require('./mergeData')

test('mergeData keeps local channels when the import is empty', () => {
  const records = [{ id: '1682521800010412850' }]
  const local = { uid: '100000001', result: new Map([['2', records]]) }
  const merged = mergeData(local, { uid: local.uid, result: new Map() })

  expect(merged).toEqual(local.result)
  expect(merged.get('2')).not.toBe(records)
})

test('mergeData merges every imported channel and keeps local-only channels', () => {
  const first = { id: '1682521800010412850' }
  const second = { id: '1682521800010412851' }
  const third = { id: '1682521800010412852' }
  const fourth = { id: '1682521800010412853' }
  const local = {
    uid: '100000001',
    result: new Map([['2', [second]], ['5', [third]]])
  }
  const incoming = {
    uid: local.uid,
    result: new Map([['2', [first, second]], ['102', [fourth]]])
  }

  const merged = mergeData(local, incoming)
  expect(merged.get('2')).toEqual([first, second])
  expect(merged.get('5')).toEqual([third])
  expect(merged.get('102')).toEqual([fourth])
  expect(merged.get('102')).not.toBe(incoming.result.get('102'))
})

test('mergeList successed', () => {
  const listA = [{
    "id": "1682521800010412850",
  },
  {
    "id": "1682521800010412950",
  }]

  const listB = [{
    "id": "1682521800010412900",
  }]

  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412850",
    },
    {
      "id": "1682521800010412900",
    },
    {
      "id": "1682521800010412950",
    }
  ])
})

test('mergeList with repeated data successed', () => {
  const listA = [{
    "id": "1682521800010412850",
  },
  {
    "id": "1682521800010412950",
  }]

  const listB = [{
    "id": "1682521800010412950",
  }]

  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412850",
    },
    {
      "id": "1682521800010412950",
    }
  ])
})

test('mergeList empty successed', () => {
  const listA = []
  const listB = [{
    "id": "1682521800010412900",
  }]
  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412900",
    }
  ])
})

test('mergeList empty 2 successed', () => {
  const listA = [{
    "id": "1682521800010412900",
  }]
  const listB = []
  expect(mergeList(listA, listB)).toEqual([
    {
      "id": "1682521800010412900",
    }
  ])
})
import * as IconComponents from '@element-plus/icons-vue'

const weaponTypeNames = new Set([
  '音擎', 'W-Engines', '音動機', 'W-엔진'
])

const bangbooTypeNames = new Set([
  '邦布', 'Bangboo', 'ボンプ', '「Bangboo」'
])

const characterTypeNames = new Set([
  '代理人', 'Agents', 'エージェント', '에이전트'
])

const isCharacter = (name) => characterTypeNames.has(name)
const isWeapon = (name) => weaponTypeNames.has(name)
const isBangboo = (name) => bangbooTypeNames.has(name)

const IconInstaller = (app) => {
  Object.values(IconComponents).forEach(component => {
    app.component(component.name, component)
  })
}

export {
  isWeapon,
  isCharacter,
  isBangboo,
  IconInstaller,
}

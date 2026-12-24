import type { CapacitorConfig } from '@capacitor/cli'
// P0-319：APK 壳配置——dist 全量内置，appId 与 release keystore 对齐（私钥不入库，构建说明见 specs/2026-12-25-P0-319-apk-packaging/）
const config: CapacitorConfig = {
  appId: 'com.cdz.order',
  appName: '充电桩订单助手',
  webDir: 'dist',
}
export default config

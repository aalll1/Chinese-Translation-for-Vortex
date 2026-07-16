# Vortex 2.3.0 翻译更新说明

本次更新以 Windows 版 Vortex 2.3.0 的实际安装资源为基准，保留了仓库中所有原有文件、翻译键和译文，只追加新版内容。

本次更新由 Codex 完成。

## 新增范围

- 浏览 Nexus Mods 与整合包的新界面
- 健康检查与 Premium 提示界面
- 现代工具页、顶部菜单、隐私与分析设置
- 安装超时、C# 脚本安全警告和游戏商店切换提示
- Collections、Gamebryo、The Witcher 3、Baldur's Gate 3、Stardew Valley、7 Days to Die 等内置扩展的新文案

## 校验

```powershell
node scripts/validate-translations.mjs D:\Vortex
```

校验脚本会检查：

- 所有中文 JSON 是否可解析
- 当前 Vortex 外置英文命名空间是否都有对应译文
- 英文资源中的插值占位符是否在中文译文中保留

仓库原有的 `common.json` 中有一条历史空译文，校验时会保留并报告为警告；本次更新不会修改该基础内容。

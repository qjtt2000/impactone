# 每日必读国际版固定二维码

固定扫码地址：https://www.impactone.news/today.html

同一个二维码长期使用。Vercel每次构建通过scripts/link-daily-issues.mjs调用scripts/latest-international.mjs，按美东日期从daily/YYYY-MM-DD.html中选择最新已存在的国际版，排除纽约版、将来日期及无效日期。当天未发布则打开最近一期。入口通过location.replace和meta refresh直接跳到该期全文，无需额外点击；no-store缓存设置避免浏览器长期保存旧刊入口。

生成器如找不到任何国际版会令构建失败，避免发布空入口。未来调整版式、广告、焦点图片不会改变二维码。

素材：
- images/qr/impactone-daily-international-qr-card.png：640×840宣传卡（最新文案版）
- images/qr/impactone-daily-international-qr.png：900×900纯码
- images/qr/impactone-daily-international-qr.svg：矢量纯码

二维码采用H级纠错、四模块白边、深蓝高对比码点；无中心覆盖。ReportLab编码、独立jsQR解码校验，解码结果与固定地址完全一致。宣传卡文字在二维码四模块白边之外。

2026-12-04首次上线目标：/daily/2026-12-04.html?from=qr。每日发布无需手动换码或另改入口。

## 2026-12-04 宣传卡文案更新

去掉金色横线和技术网址说明。上方：精选全球要闻 · 财经视角 · 独立洞察。下方主文案：订阅每日必读，把握天下大势。利益提示：每天5分钟，读懂全球重要变化。扫码提示：扫码阅读最新国际版。二维码内容、纯码及固定跳转入口保持不变；扫码功能仍为阅读，不代表自动完成订阅。

最新宣传卡：images/qr/impactone-daily-international-qr-card-v2.png，640×880；原宣传卡地址同步显示新版。首版保留为images/qr/impactone-daily-international-qr-card-v1.png。


## 2026-12-04 精简版 V3

最终仅保留品牌排头和三句文案：上方“每天5分钟，把握天下大势”，下方“订阅每日必读，读懂全球变化”，底部“扫码阅读最新国际版”。去掉其余说明，二维码及固定跳转入口保持不变。

最新宣传卡：images/qr/impactone-daily-international-qr-card-v3.png，640×840；通用宣传卡地址同步更新。V1、V2版本文件保留。


## 2026-12-04 另制宣传版 V4

单独新增 images/qr/impactone-daily-international-qr-card-v4.png，640×840。上方为“筛选全球资讯，把握天下大势。”，下方为“订阅每日必读，读懂全球变化”和“扫码阅读最新国际版”。品牌排头、二维码及扫码地址保持不变。此版本供另行选择，不覆盖V3或现有通用宣传卡。

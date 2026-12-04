# 每日必读国际版固定二维码

固定扫码地址：https://www.impactone.news/today.html

同一个二维码长期使用。Vercel每次构建通过scripts/link-daily-issues.mjs调用scripts/latest-international.mjs，按美东日期从daily/YYYY-MM-DD.html中选择最新已存在的国际版，排除纽约版、将来日期及无效日期。当天未发布则打开最近一期。入口通过location.replace和meta refresh直接跳到该期全文，无需额外点击；no-store缓存设置避免浏览器长期保存旧刊入口。

生成器如找不到任何国际版会令构建失败，避免发布空入口。未来调整版式、广告、焦点图片不会改变二维码。

素材：
- images/qr/impactone-daily-international-qr-card.png：640×840宣传卡
- images/qr/impactone-daily-international-qr.png：900×900纯码
- images/qr/impactone-daily-international-qr.svg：矢量纯码

二维码采用H级纠错、四模块白边、深蓝高对比码点；无中心覆盖。ReportLab编码、独立jsQR解码校验，解码结果与固定地址完全一致。宣传卡文字在二维码四模块白边之外。

2026-12-04首次上线目标：/daily/2026-12-04.html?from=qr。每日发布无需手动换码或另改入口。

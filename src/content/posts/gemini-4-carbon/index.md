---
title: "Gemini 4 Carbon 到底强在哪？"
date: 2026-12-01
category: "夜天之书"
tags:
  - "开源"
  - "软件工程"
  - "Agentic Coding"
---

谨以此文悼念已然遥远的聪明哈基米。

![](./rip-hachimi-grave.png)

虽然叽米已逝，但只要市面上再次出现能表现出 Gemini 4 Carbon 特质的模型，本文的相关经验就仍然成立。

<!-- more -->

---

八月份，我跟为 Flash AI 代言的 Gemini 神·圣·分·离的场景犹在眼前。短短三个月之后，带着元素周期表归来的 Gemini 4 竟至于一变，而成为我的主力模型，人尽皆知的 SOTA 了么。

![](./session-shift.png)

可以看到，在 Gemini 4 Argon 发布之前，我已经很久没有临幸叽米了。

巧合的是，Argon 发布的十月下旬，正赶上我为 [ScopeDB Public Preview](https://www.scopedb.io/blog/scopedb-cloud-public-preview) 冲刺的一周。众所周知，GPT 的文风虽然不叫 Claudish 但也足够变态，以至于我在准备发布材料的时候被它偷偷藏在用户案例里的极端免责声明气晕。

![https://x.com/tison1096/status/2115358922450370960](./tweet-case-disclaimer.png)

正好当时 Argon 的风评转好，无奈之下，我先试用了免费的 Gemini 3.8 Flash 改进文案，竟觉得还算不错。于是我果断回归 Google AI Ultra 订阅，并在 Argon 的支持下完成了大量 ScopeDB Public Preview 发布所需要的文字工作。

再往后就是 Carbon 和 Neon 的发布，加上 Antigravity 从勉强能用逐渐演进到还算好用，新模型的能力促使我考虑更 Agentic 的工作方式，以释放它带来的生产力提升潜力。结果就是，我直接开 Codex 聊天窗口的次数一路往下掉，Antigravity 配 Gemini 4 Carbon 接管了日常开发；反过来，Antigravity 在后台用命令行非交互调用的 `codex exec` 涨到了每周两百多次。

其实，单看模型服务速度的话，Carbon 并不快，跟 Astra 齐平，又没有烧钱加速的 Fast 模式。平心而论，Carbon 的模型智能在巅峰时期也就跟 Astra 五五开，甚至 Astra 写代码还要更细致些。

但是，Gemini 4 系列模型却带来了额外的生产力，推事情要顺畅得多。这其中的核心原因，就是模型对话体验的极大优化，让我能够 One-Level Up 甚至 Two-Level Up 地开展工作。

![https://x.com/tison1096/status/2123663578561642549](./tweet-two-levels-up.png)

## Codex 都做了哪些坏事？

正所谓全靠同行衬托，要想明白 Carbon 到底强在哪，首先要搞明白的就是 Codex 近几个月的模型差在哪。

如前所述，在 Reset 加持的配额下，爽开 Fast 模式的 Codex 并不算慢，至少不比 Carbon 慢；而且在针对具体指令执行的准确性方面，两者可说不相上下。

然而，所有用过 Codex 的人都知道，Codex 的 Report 就是一个大脑升级的立体防御矩阵 🤯

![调查兵团二等兵 Codex 出列！](./gpt-disclaimer.png)

举一个具体的例子：我想在 Apache DataSketches Rust 中实现 UDDSketch 和 XorFilter，以满足 ScopeDB 相关估算场景的需求。GPT-6 Astra Max 调研出来的结果如下：

![茅盾文学奖得主 Codex](./codex-uddsketch-disclaimer.jpg)

我看到有人吐槽 Gemini 4 的流水账式报告。但是，大部分人都能掌握略读的能力，不重要的细节可以被快速浏览并忽略。相反，设计阶段的对话和完成工作后的报告，如果充斥着上面这种 Codex 典型的免责声明，则每一个不等于/不构成/不代表都会警醒大脑中枢不得不停下来思考：Codex 说这里可能有问题，那么到底有没有问题呢？

也就是说，Codex 并不能减少驾驶员的认知负担。恰恰相反，它甚至是不断提示犄角旮旯的奇葩问题，增加驾驶员的决策负担。某种意义上说，软件开发就是对现实世界的建模，而现实世界是非常糟糕、非良定义的。因此，很多问题我们只能选择性忽略，或者抓大放小，先花 20% 的时间解决 80% 的问题，再把脑子切换成清理细致末节和对齐概念毛刺的模式，解决剩下 20% 的问题。

Codex 并非如此。每次我想收尾一项工作，希望它做一轮终审的时候，熟悉 Codex 的朋友们都知道，它几乎总能继续给你刨出下一个神秘的 P2/P3 问题。

![](./p2-loop.png)

我曾不止一次被 Codex 带跑偏，不停地指示它进一步修复查出来的问题，到最后整个设计都烂掉了，不得不推倒重来，依靠人工审查仔细阅读源码，确定哪些属于误报，甚至上手微调。这种被迫的 Human-in-the-loop 实在是效率杀手。

![](./hawkeye-spdx-overengineering.jpg)

换句话说，Codex 是一个需要微操的模型，我之前流畅的工作基本都是我想清楚了绝大部分设计，让 Codex 做一个纯牛马模型贯彻我的意志，它一旦犯错，我不用多想就知道这是错的，而且很清楚应该怎么校正。相反，如果是探索型的任务，比如上面提到的新 Sketches 算法落地，对比算法的优劣，如果依赖 Codex 的决策，就会掉进坑里。

## Gemini 4 交互式确定设计

![https://x.com/jakevin/status/2127359743354347949](./tweet-jakevin.png)

卡比昨天提到，Gemini 也是一个需要微操的模型。如果不加判断地直接接受叽米的判断，整个工程最终也只是热寂的命。

但是，Gemini 4 跟 Codex 相比的核心差别在这里就体现出来了：Gemini 4 的报告“说人话”，因此你可以在跟 Gemini 4 的交互过程中逐步确定项目的设计，而不是一上来就在跟 Codex 惜字如金的发癫反馈搏斗中死去。

比如，九月底的时候，我在 Codex 里尝试推过 Logforth 的新设计。大部分设计思路已经在我脑海里成型，我需要的是一个合理的调研助手，并能做出初步实现，再继续迭代。

但是，Codex 一上来就往外扩 `ToValue` / `LogValue` 新接口设计，把 Logger 命名、Target 历史债务的处理、结构化键值与 Diagnostic 上下文全揉进一个巨型 PR 里面，分析报告里还满是“都能产生 KV 不足以证明都应该自动合并”“它不足以成为新增 trait 的理由”这类绕圈子的话。

我当时就直接吐槽：“这个 `to_value` 有点奇怪，有必要加这个 trait 吗？我表示怀疑 … 你现在给了我一个很大的变更集合，搞得太复杂了。”

实在拗不过 Codex 的思想钢印，这个工作不得不搁置了一个多月。直到上周我开始找项目实验 Carbon 的相关实践，我才先确定设计原则，拆分模块分批次实现，中间略有几次歧出，最后一致收口完成交付。

- [docs: add architectural design document for 1.0](https://github.com/fast/logforth/pull/247)
- [Tracking issue: crate-by-crate review for logforth-core 1.0 and next release](https://github.com/fast/logforth/issues/262)

这整个过程产出了大量有益的实践，有些我已经推广到了 Apache OpenDAL、Apache Asyncband 和 ScopeDB 等一众项目上，并取得了不错的效果。具体细节我后续可能会单独发一篇文章来介绍。

回到本文的主题，为什么 Gemini 就能完成这个流程而 Codex 不行？按理说，你按照一样的流程让 Codex 做一样的事情，它也应该能做到才对？

因为 Codex 一上来就打击你，给你提示风险，写代码先设五道门槛，完全没有意识到有些假设是可以被打破的。

相反，Gemini 4 的报告以鼓励为主。虽然我也说过几次，叽米喜欢谄媚，你要小心别被它骗了。但是驾驶员开始启动 Coding Agent 的时候，往往心中已经有一些方向了，你按照我的方向实现，出问题了责任算我的就好。

我在迭代 Logforth 的过程中，也发现了一些 Design 不正确的地方，需要反复调整。Gemini 4 基本都能充分调研，80% 的情况会 Follow 我的意见，20% 的情况会建议我不要改。

Codex 就比较变态了，它经常把之前的设计当成需要兼容的对象，开始提示你如果要做调整，以前的设计要如何兼容，设计出一个难以理解的怪物。

当然，有人会说，只要把兼容范围说清楚，或者强化 AGENTS 规则，就可以缓解。这个道理是这样的，但实际执行起来的体验却完全不同。只能说要么是系统提示词太强悍，要么是后训练力度太大，Codex 这些问题，我实测下来是掰不动的。

P.S. DDSketch 和 UDDSketch 在 Codex 烂尾之后，上个月都在 Gemini 4 里抢救回来了。当然，这里面还有一个新工具叫“按 Intention Group 跟我说明变更内容”，它也可以极大降低 Review 的认知负担，我或许也在后续单独分享。

- [feat: add DDSketch](https://github.com/apache/datasketches-rust/pull/400)
- [feat: add UDDSketch](https://github.com/apache/datasketches-rust/pull/401)

## Agentic Software Engineering

Gemini 4 将我从跟 Codex 的立体防御装置的无尽搏斗中解放出来以后，我终于有足够的大脑带宽思考如何实现智能体驱动的软件工程，并真正在应用上这些方案之后感受到了来自叽米的正向反馈。

比如，我以前发过一个发版前 PUA 大模型的 Deslopify 提示词，如今可以内化到各个项目里开始历史问题大清扫了：

![https://github.com/apache/asyncband/blob/b6b8adff/.agents/skills/deslopify/SKILL.md](./asyncband-deslopify-skill.jpg)

这个 Skill 应用在 ScopeDB 里，已经未雨绸缪地解决了多个领域概念毛刺带来的潜在问题，并导向了一系列更加正交、对称和完整的设计。

比如，我可以说清楚测试应该怎么写，让 Apache DataSketches Rust 一口气清理了两千多行冗余的白盒测试代码：

![https://github.com/apache/datasketches-rust/pull/419](./datasketches-deslopify.png)

这个经验被 Apache OpenDAL 借鉴，同样一次性清退了几千行冗余测试，并且今天还在持续发力。

![https://github.com/apache/opendal/pull/9424](./opendal-9424.jpg)

还有很多具体的实践，我就不在这里一一展开了。可能后续讨论到相关的软件工程实践时，再介绍它们的 Agentic 版本。

最后，毕竟 Codex 还有好多张充值卡，还有没用完的额度，Google AI Ultra 订阅里还有 Claude Opus 5.5 的额度，于是我设计了一个 SOTA 三大将的三司会审模式，充分基于各自的 Characteristic 利用闲置 Token 干活：

![](./multi-model-arch.png)

## 结论

一言以蔽之，并不是 Gemini 4 的模型能力比其他家的模型强，而是 Gemini 4 的交互体验相当流畅，让强大的我能够更流畅地调度一个足够强大的模型。

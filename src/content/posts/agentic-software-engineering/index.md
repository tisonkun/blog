---
title: "Gemini 4 实现了 Agentic 软件工程"
date: 2026-12-04
category: "夜天之书"
tags:
  - "开源"
  - "软件工程"
  - "Agentic Coding"
---

最近一周，我利用等待模型处理本职工作的闲暇时间，完成了 Rust 日志库 Logforth 的重构。这一轮改造主要由 Carbon 模型完成，采用 Swarm 模式，并通过 astra-fill 技能联合 Opus 和 Astra 在重构过程中进行评审。整个改造过程燃烧了 18 亿词元，总共涉及 3 个主会话和 25 个旁路会话，前后累计有 400 多次交互。

![一如既往的一柱擎天：SOTA 的生产力，小子 🥵](./contributor-tison.png)

在这个过程中，我充分体验到 Carbon 模型带来的生产力二次跃迁：在模型能力上，Carbon 与 Astra 或许并没有太大差别，甚至 Astra 的代码写作能力体感还要略强一些。但是，Carbon 的思考与回答的方式，使得 Agentic 软件工程成为可能。也就是说，哪怕在追求软件质量的工程场景中，工程师现在总算可以依赖 Agents 进行架构讨论、设计权衡，并直接使用高抽象层级的提示词，稳定落地软工实践了。

本文分享我用 Carbon 实现 Agentic 软件工程的全过程，最后做个小结，说明为什么只有 Gemini 4 能做到这些。读者如果想先看结论，可以直接跳到最后一节。

<!-- more -->

## 事情起因

事情的起因是上周 [@xuanwo](https://x.com/xuanwo) 找我要一个 Logforth 的新版本，帮助 Apache OpenDAL 升级依赖。

Logforth 是我在 2024 年发起的 Rust 生态结构化日志项目，包括日志接口、多种后端实现以及丰富的生态集成。项目原定于 2025 年 8 月发布 1.0 版本，但是显然跳票才是软件开发的常态。

Logforth 的上一轮版本是今年 6 月发布的 0.30 系列，再上一个版本 0.29 则要追溯到去年 11 月。我大抵知道一个日志库应该如何设计，以及有哪些关键的取舍点。但是，让我自己去调研所有各类语言生态的过往实践，逐一判断在具体落地过程中哪些可用、哪些不合适，则不免会耗费太多时间。

所幸，这正是大语言模型最擅长的地方：它们拥有庞大的世界知识，只要你知道关键词是什么，就可以组织 Prompt 激活对应知识，辅助你进行思考。

正好近期我充分感受到 Gemini 4 系列模型在 One-Level Up 对话上的流畅体验，赶上 Xuanwo 对 Logforth 有个具体的发版要求，ScopeDB 饱受 rust-lang/log 折磨已久，我也正想了结一桩心事，于是就开始调度 Carbon 模型，着手把一直以来的想法落地。

## 设计先行

在设计先行之前，我走了一点弯路。一上来，我感觉自己前所未有的强大，灵感与想法如泉涌出，于是我意气风发地说了一句：

![可以看到，我也是给过 Codex 机会的，可惜给你机会你不中用啊！](./codex-false-start.jpg)

然而，这种不清不楚的提示词显然也无法让模型抓住重点。面对 Carbon 列出的 5 大中心、12 个基本点，我赶紧刹车：“我们一个一个来处理吧，先处理第一个，这些其实都需要动动脑子。”

第一刀砍向错误处理。我直接开麦跟 Carbon 吐槽：

> 以前叫 Trap 其实我觉得有点蛋疼，最好是 ErrorSink 对吧，或者 ErrorHandler 也行。你去看一下像什么 C# 啊、Java 呀那些成熟的日志库是怎么做的。Rust 就不要抄了，Rust 里面没什么正经经验。

Carbon 按照指示翻了一圈 Logback、Log4j2、Serilog 和 Zap 的做法，很快理出了头绪：初始化阶段配错了直接返回 Result 报错；管线内部统一返回 Result 往上抛；运行期只有最外层的执行入口持有 ErrorSink 实例。顺着这轮讨论，它手脚麻利地提了一个改掉 20 个文件的 PR 上来。

![https://github.com/fast/logforth/pull/246](./pr-246-closed.jpg)

可以看到，这个 PR 的命运并不好。

因为我照单全收了 Carbon 给的步骤和思路，它一次性直出的 PR 当中，多塞了没必要的类型别名，又把 ErrorSink 做成了带闭包分支的大枚举，而且改着改着马上撞上了更顶层的问题，也就是 Logger 与 Dispatch 和 Filter 以及当年模仿 log 门面留下的 Record::target 到底该怎么分工。

我意识到再继续这样的对话，头痛医头脚痛医脚，很快我的注意力也会被牵着走，逐渐涣散陷入细节，然后被海量互相矛盾的细节淹没，无法高屋建瓴地设计出解决核心问题的框架。

于是我果断停下来，首先让 Carbon 回到第一性原理，讨论宏观设计中包含哪些概念，这些概念的职责边界在哪里，以及它们之间该如何互动。第一轮设计的讨论大概进行了 25 个来回，最终形成了第一版 DESIGN 文档：

![https://github.com/fast/logforth/pull/247](./pr-247-design-doc.jpg)

当然，这份设计文档绝不是一次就定稿的。实际上，它后来经历过一次大修和若干次小修。

大修发生在我初步完成 logforth-core 模块的实现之后。此时，DESIGN 文档里再详细叙述那些已由代码自行说明的接口设计就显得过时，且会创造两个事实来源，实无必要。

小修则发生在每一个具体实现和微调的 PR 当中，只要发现 DESIGN 文档有不符事实的内容，或者有些设计可以再 One-Level Up 而由新增的实现支撑其设计方向，或者干脆就是改着改着发现 DESIGN 本身也要修正，我都会在同一个 PR 里直接更新 DESIGN 文档。

设计先行。确定了项目迭代的方向和大致的终局形态以后，我让 Carbon 把设计文档作为一个 Artifact 挂在当前会话上，并按照 crates 之间的依赖关系，拟定一个逐个击破的重写计划，同样做成一个 Artifact 挂在当前会话上，再顺手开一个 GitHub 上的 Tracking Issue 公开同步进展。

![https://github.com/fast/logforth/issues/262](./issue-262-tracking.jpg)

![](./roadmap-artifact.jpg)

具体的执行逻辑我就不赘述了，这是项目独有的结构和实现细节。

不过值得一提的是，Phase 0 一上来，我就把所有存量的 examples 和测试都删掉了。也就是说，我在完全清楚这个库应该如何设计的情况下，现有的测试反而是误导 Coding Agent 去兼容过往折衷逻辑的错误上下文。虽然无法做对比实验，但我基本可以确信，直接删掉所有存量测试，随着重构逐个 crate 构建起清晰的上下文，再挨个加回必要的行为测试和回归测试，是一个正确的实践。

Codex 就做不到这种 One-Level Up 的对话体验：它的报告我看不懂，曾经尝试让它写 DESIGN 文档，结果全是立体防御词汇。我想搞上面这样大破大立的工作，Codex 的心里只有兼容。甚至在 Logforth 0.31 胜利发布的隔天，我还要在 OpenDAL 仓库里处理 6.2 Sol 在更新依赖的时候突发恶疾，为了强行兼容 0.30 不重要的内部细节搞出来的海量防御代码：

![https://github.com/apache/opendal/pull/9529](./opendal-pr-9529.jpg)

所以，客观地说，从赋能人类工程师的角度来看，Gemini 4 就是比 Codex 强一档及以上的 SOTA 模型。

## 三司会审

在拿 Logforth 做实验，实践 Agentic Software Engineering 的过程中，我逐渐建立起由 Carbon 主导的多模型三司会审结构。这里的三司会审指的是 Carbon 统领全局，Opus 进行对抗评审复核，Codex 完成编码工作并做细致检查的结构。

这个结构并不新奇，也未必是最好的。主要是因为我手上有 ChatGPT 的订阅，Google AI Ultra 的订阅里同时提供了 Gemini 和 Claude Opus 的额度。

但是，让不同的模型交错评审确实是有意义的。不同模型的训练过程不一样，关注点也各有不同。

一开始，我只有在当前会话钻牛角尖或者缺少某种特质的时候，才会让主会话启动一个具有干净上下文的 Subagent 重新评估，提供新的视角。

后来，[@andylokandy](https://x.com/andylokandy) 老板在群里提到：

> 自从我禁止哈基米写代码，全部外包给 Astra，代码写得又快又好。Carbon 写架构、定名字，Astra 只能在函数 body 里面填空。哈基米写代码容易漏东西，Astra 容易想太多了，刚好对冲了。

于是我按照这个思路，在 Antigravity Swarm 模式下，实现了让 Carbon 主控，Hydrogen 做初步调研，Opus 和 Codex 做复核，astra-fill 实现，Codex 和 Carbon 终审验收的蜂群工作结构。

![](./multi-model-arch.png)

应该说效果还行，很好地保护了 Gemini 的额度，解决了在 Antigravity 里不知道什么时候用 Opus 模型，以及不怎么打开 Codex App 如何消耗 ChatGPT 额度的问题 🤣

## 首鼠两端

不得不提的是，哈基米的谄媚基因还是一如既往地强大。它只是具备与你进行高水平对话的能力。这个时候 Codex 大人就要说了：这并不代表 Gemini 4 模型跟人的对话都是高水平、高质量的。

![我说的真的对吗？](./gemini-flattery-question.jpg)

我这次说的还真的是对的。Logforth 0.31 发布的时候，我们没有采用哈基米在第一版 DESIGN.md 里想出来的 Diagnostics 设计。

![我直接认账，诶嘿 (๑><๑）](./gemini-flattery-confession.jpg)

总之，Gemini 4 是一个需要微操的模型，但是它会让你微操得很舒服，综合来看对生产力提升是正面效果。

## 展望未来

限于篇幅，我无法一一展开说明这个过程中间开发出来的 Agentic Coding 技巧，仅在本节分享一个已经推广开来的实践：为每个仓库定制一个 Deslopify 技能。

- [fast/logforth: .agents/skills/deslopify/SKILL.md](https://github.com/fast/logforth/blob/12a25520/.agents/skills/deslopify/SKILL.md)
- [apache/asyncband: .agents/skills/deslopify/SKILL.md](https://github.com/apache/asyncband/blob/a3c42f50/.agents/skills/deslopify/SKILL.md)
- [apache/datasketches-rust: .agents/skills/deslopify/SKILL.md](https://github.com/apache/datasketches-rust/blob/62cf5bca/.agents/skills/deslopify/SKILL.md)

顾名思义，这个技能能够引导 Coding Agents 发现并清理 Codebase 里积压的 AI Slop 债务。我把它设计成一个先发现，经过人工确认再执行清理的两阶段工作流。

这个技能的核心是提示 Coding Agents 后退一步，从全局视角跨模块发现简化空间，按照 DESIGN.md 文件定义的概念范畴和限界上下文设计，针对不同类型的代码提出 Deslopify 潜在机会。

![https://x.com/tison1096/status/2126151971992445035](./tweet-asyncband-deslopify.png)

Deslopify Skill 确实极大降低了开源参与的门槛。它的整个设置过程，把原本只有核心维护者才知道的项目设计和权衡方式，敞开来放在了所有潜在贡献者的面前。

而在另一端，持有闲置 Token 的潜在贡献者要想参与这个项目，也不再是无头苍蝇乱转，而是能够得到一张「独立标记的正确性与契约缺陷」、「内部化简、流式开销与测试清理」和「跨模块重设计与公共 API 契约对齐提案」的候选名单。主动挑选其中的选项往下走，只要不是完全由 autonomous agent 代行，我想任何人坚持跑完这个循环，最终都能彻底搞懂项目背后的设计与实现取舍。

类似这样的工作还有很多。总结来说，这就是我们作为软件工程师，可以直接使用高抽象层级的提示词，稳定落地软工实践了。

展望未来。不同语言、不同领域的工程师，逐渐能够把各自的经验通过项目结构和工作流分享出来；许多过往因为时间不够，人力所不能及而遗憾放弃的工程工作，现在都能全部低成本甚至无成本地执行下去。

在未来一段时间，我或许会做一系列未必有趣，但足够朴实的经验分享，逐个讨论：在 Coding Agents 总算能够作为 Peer Programmer 落地软件工程之后，过往的软件工程实践都发生了哪些变化？现在还有用吗？有用的话，如何执行？

## 为什么只有 Gemini 4 能做到？

还是那句话：强的不是你，哈基米；强的其实是我。哈基米的世界知识或许足够丰富，但如果没有适当的提示词来激活对应的知识，全是 Unknown Knowns 也无法自动帮助项目成功。

代码有没有坏味道，项目演进的方向是否正确，模块应该怎么拆分，按什么顺序逐个重写 … 哪些软件工程的实践是正经实践，具体应该怎么落地，这些问题的答案在我的脑海里都非常清晰。

但是，就像纵使你懂得许多道理，也经常过不好自己的人生，如何将认知落到实处，一直以来都存在一个执行成本的问题。

Sol/Astra 在很大程度上把编写代码的成本降到了零：只要你明确知道某段代码 One-Level Up 应该怎么写，Codex 就能准确地写出来。

但是，Astra 无法在具体实现的上一层参与工作。如同我在[《Gemini 4 Carbon 到底强在哪？》](/posts/gemini-4-carbon)一文中提到的：模型智能两者或许并无重大实质差别，但阅读报告的流畅程度影响了人类工程师能够与智能体合作开展的工作类型。

希望后续发布的大语言模型能见贤思齐、好自为之，把与掌握需求和验收标准的人类进行正常对话的能力作为基础能力，进一步提高模型释放人类潜能的基线水平。

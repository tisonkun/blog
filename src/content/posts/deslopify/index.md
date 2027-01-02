---
title: "Deslopify Skill：专杀 AI Slop"
date: 2027-01-02
description: "AI 写代码越快，代码库熵增越猛。分享逐仓定制的 Deslopify Skill 实践：两阶段只读调研结合 DESIGN.md 约束，把 Plan Mode、Spec 与设计重构重新盘活。"
category: "夜天之书"
tags:
  - "开源"
  - "软件工程"
  - "Agentic Coding"
---

Agent 生产代码的速度越快，代码库当中积累熵（Entropy）的速度也就越快。

每次让 Agent 实现一个功能，看着动辄成千上万行的代码变更，Reviewer 的心里免不了犯嘀咕：这些改动真的都是必要的吗？Agent 又写了一堆测试，到底在测什么我也看不懂呀。还有那些生产代码里大段大段的重构，真的都是对的吗？

我在[上一篇文章](/posts/intention-group)当中提到了面向 Intention Groups 做 Review 的方法，可如今 AI 生成代码的速度越来越快，即使你确认了 AI 汇报的 Intention Groups 没有问题，乍一看代码的实现也像那么回事，但是有没有一些自己在 Review Overwhelmed 下没有留意到的问题呢？有没有可能哈基米又忽悠我了呢？

应该说，Intention Groups 的方法只缓解了 Review 本身的压力，让本已无法完成的 Review 能够以更高维度的视角勉强完成。但是即使是过往人类写作代码，人类做 Code Review 的时候，代码积累 Slop 的大方向也是一致的。

碳基小模型写的代码如果没有定期重构整理，经年累月也会风蚀坍塌，成为一坨不可名状的💩山。硅基大模型写代码的速度要快几个数量级，一旦失去自律系统，几天乃至几小时就能走完熵增后热寂的全过程。

本文分享我近几个月实践下来形成的一套应对 AI Slop 行之有效的方法，我把它叫做 Deslopify 过程。同时，它也能把之前被形式束缚住的 Plan Mode 和 Spec Driven Development 再次盘活，激活这些理论上有价值，但之前执行起来太僵化的实践。

<!-- more -->

## 为什么一句通用提示词不够用？

上一篇文章分享的 Intention Group 可以是一个在任意场景都有效的魔法词，甚至为了分享，我还顺手把它做成了[通用 Skill 的形式](https://github.com/tisonkun/skills)。因为按意图分组汇报改动这件事和具体项目无关，放到任何代码库里都能直接生效。

一开始，我让 AI 做 Deslopify 的方法也是跟魔法词一样：讲一句「你提个 PR 继续 Deslopify 代码」；稍微复杂一点的，就是发版前用一段长提示词告诉 AI 要思考终端用户使用体验，文档和接口这么发出去会不会被用户骂死，为了你自己，把 AI Slop 干掉吧。

显然，Deslopify 本身是跟 AI Slop 伴生的新词，过往语料库里并没有足够经验告诉 AI 如何在写代码时逆熵而行。于是这种提示词也就变成了某种意义上的「许愿式编程」，效果好坏全看抽卡运气。

另外一个明显的问题就是记忆，或者说上下文限制。有时候 AI Deslopify 跑出来改掉的东西，其实是有意为之；或者 AI 报告的正确性缺陷，其实应该靠跟用户约定来解决，不可能所有东西都写进代码里，那样并不是工程上最合理的实现方式。

这些东西讲一次还行，每次换个 Session 或者 Compact Context 了，就要像照顾失忆症患者一样重复一次，实在是心累。哪怕让 AI 自己去翻历史记录学习，也经常会偏离，毕竟没有明确的指导，AI 经常把 Attention 放在奇怪的地方。

于是，从八月开始，我跟 Codex 尝试各种形式的 Deslopify 过程；到十一月，Gemini 4 逐渐成为我的主力模型。这种能说人话的交互体验，激发了我想要教会哈基米掌握 Deslopify 逆熵关窍的动力。我于是让它基于过往的对话，先在 Asyncband 仓库中创建了一个仓库内的 Deslopify Skill 试水：

![https://x.com/tison1096/status/2126151971992445035](./tweet-asyncband-deslopify.png)

## Deslopify 需要特化

起初，我考虑的是先在 Asyncband 里把 Deslopify Skill 跑通，看看通用的 Deslopify 能力应该长什么样，然后再泛化成一个普适的 Deslopify Skill 应用到所有仓库上。

但是哈基米帮我起草了 Asyncband 的 Deslopify Skill 以后，我马上发现泛化的想法大抵是行不通的。

![Asyncband Deslopify Skill V1](./asyncband-deslopify-skill-v1.png)

注意到上面这个第一个版本的 Deslopify Skill 的文本，中间四个点讨论了 Asyncband 的 Waker 契约和 `unsafe` 风格等等，这些东西对于不用直接设计 Async Rust 原语的项目来说纯纯是噪声，但对于 Asyncband 来说却至关重要。

这个时候我就意识到，每个仓库如果要长期演进到需要一个 Deslopify Skill 来定期重构，那么这种 Skill 肯定要逐仓定制，而不是一个普适的方案。当然，制定 Deslopify Skill 的能力或许可以泛化，但基本上你只需要跟 AI 说：「你参考一下这几个链接，看看人家是怎么制定 Deslopify Skill 的，学一下，给我们的仓库也搞一个」。这样基本就够了。

## Plan Mode 与 Design Spec 的复兴

哈基米 one-shot 的能力确实不是盖的，这个 V1 版本的 Deslopify Skill 在我没有明确提及的情况下，实现了两个非常有用的模式。

第一个是把 Deslopify 过程分成了只读调研的第一阶段以及人工挑选项目落地的第二阶段。

这其实就是 Plan Mode 的翻版：先整体梳理一遍代码 AI Slop 的分布情况，人工复核后执行。这有效避免了 AI 吭哧吭哧地开了一堆 Deslopify PRs，结果发现方向都不对的情形。

第二个就是，只读调研的启发和报告模式给了很好的底子。

先讲报告模式，Deslopify Skill 要求 Agent 分类报告潜在的熵减机会：

1. 模块内可直接落地的简化，以及低价值测试的清理
2. 跨模块边界、状态表示或公开 API 的重构提案
3. 疑似正确性缺陷或契约违背，标明哪些已经验证、哪些只是怀疑

基本上，正确性问题需要修复，或者明确为设计决定，需要跟用户做约定；代码简化和低价值测试的清理，只需要扫一眼简单 double check 一下就能放心落地；重构提案则是激发 Deslopify 的架构杠杆的支点。

具体案例下一节再展开。这里只说 Asyncband Deslopify Skill 的两次重要迭代过程。

第一次是我发现 V1 罗列的四个点太过狭隘，以至于 AI 每次执行时都重复看以往看过的问题，丝毫没有全局视角。

于是我在 [PR-439](https://github.com/apache/asyncband/pull/439) 上让执行 Deslopify Skill 的 Agent 都要格局打开，跳出当前仓库实现的窠臼，可以考古当前实现如何演进至此的历史，把当前实现当成一个整体来审视，对着 `AGENTS.md` 和 `DESIGN.md` 的说明，找出那些只有退后一步才会觉得别扭的补丁状态和多余的中转层。

第二次就是将 Deslopify Skill 和 `DESIGN.md` 结合起来。

过去，我觉得写 `DESIGN.md` 是白写，因为 AI 总是记录一些不重要的细节，把 `DESIGN.md` 变成一个内部实现的同义复述，浪费 Agent Context 不说还极易腐败，与实际实现产生明显的偏移。

但是，这次又是 [Gemini 4 模型改变了整个软件工程的体验](/posts/agentic-software-engineering)。

我在重构 Logforth 的时候，发现写 `DESIGN.md` 真的有用，自顶向下的设计实现方法真好。

于是完成 Logforth 的重构以后，我想起来在跑 Asyncband Deslopify Skill 的时候，它总要发癫跟我讲一些明明有意设计如此，却被批评说如果某种极端情况发生就是正确性故障的事情。

其实那些都是设计有意的留白。说难听点，这是有意为之的未定义行为（UB）；说好听点，就是不重要，这些情况发生了怎么都无所谓了。

![Asyncband DESIGN.md](./asyncband-design-md.png)

Asyncband 的 `DESIGN.md` 说明了安全威胁模型的边界，这也有助于知名开源项目减少 AI Scanner 误报安全问题。同时，它还明确了项目的边界，模块化思路，Future 取消的语义和错误处理语义，内部状态机、竞态条件以及 `unsafe` 的处理等。

这些都能帮助 Agent 在执行 Deslopify Skill 时从正确的边界出发，并发现多名 contributors 共同开发的项目中出现的实现偏移。

从某种意义上说，这也是 Design Spec 的复兴。只不过可能不是在项目一无所有时就直接由 Spec 驱动开发，而是先实现项目，再补充 Spec 来约束后续迭代。

## Deslopify 驱动设计

如上所述，今天的 Deslopify Skill 依赖于仓库 `DESIGN.md` 的约束。

不过，这两者的互动远比这种简单说法要紧密得多。换句话说，工程价值的传递并非单向。Deslopify 过程常常会顺手把藏得很深的设计缺陷带出来。我们也可称之为 Deslopify 驱动设计。

以 Apache DataSketches Rust 项目为例，我在跑 `codec` 和 16 个 Sketches 实现的 Deslopify 过程的时候：

- [PR-444](https://github.com/apache/datasketches-rust/pull/444) 查出了 `CpcSketch` 和 `CpcWrapper` 反序列化头校验不一致的真实缺陷，用 `flavor: Flavor` 替换掉 `has_table` 和 `has_window` 两个并行布尔字段，把不一致的 Coupon 数量直接拦在解码入口。
- [PR-445](https://github.com/apache/datasketches-rust/pull/445) 把 Varint 解码统一到 `BytesReader` 上，净删 34 行代码的同时，在 Release A/B 基准里把 `ddsketch` 的 `u64` 反序列化耗时从 `59 ms` 压到了 `33 ms` 左右。
- 随后的 [PR-446](https://github.com/apache/datasketches-rust/pull/446) 到 [PR-449](https://github.com/apache/datasketches-rust/pull/449) 跨 28 个文件统一了 `decode_complete` 与 `read_slice` 解码调用，净删近 300 行样板代码，并清掉了测试里依赖报错子串的脆弱断言。
- 最后，Deslopify 的过程让我反思了 Sketches 反序列化的实现，并最终完成了一整套 `Deserializer` 和 `FrameDeserializer` 的实现。

更早之前，单靠把测试克制标准写进规则，我在 [PR-419](https://github.com/apache/datasketches-rust/pull/419) 里就一口气清掉了 51 个文件里冗余的白盒单测和重复覆盖，删了 2593 行、补回 635 行边界测试，净减近两千行代码。

把 Deslopify Skill 应用到 ScopeDB 数据库内核的开发中后，收益也很明显。

整理 `expr` 和 `rowset` 的代码的时候，Agent 发现早年留下的中间树 `UntypedExpr` 已经没有任何地方持久持有，顺着这条线索拆成 4 个连续 PR 把表达式绑定和类型检查合并成单遍流程，净删约 700 行代码，把装箱的列构造器换成类型化枚举，还顺带修掉了空列表 `IN ()` 漏掉左操作数类型检查的缺陷。

就在昨天晚上，整理白盒测试的过程中，我提了一句 Deslopify 要跟代码可测试性（Testable Code）结合起来考虑，Agent 马上就发现了好几个原本依赖全局注入的脆弱测试，以及其背后暴露的模块划分不清等问题。

当然，这个过程并不是 Agent 自己独自驱动的，许多具体的设计还是要我讲得非常明白，或者明确选择 Agent 调研后的方案再进行微调，才能正常落地。每次 Agent 实现的过程几乎都会引入新的瑕疵。这个时候就需要多个 Agent 来回审视，并且反思自己为什么会做出错误决策，再把能够通过约束避免的部分落实成具体的约束。

## 现在怎么用起来？

其实前面已经提到过了，直接让 Agent 参考 [asyncband](https://github.com/apache/asyncband/blob/a3c42f50/.agents/skills/deslopify/SKILL.md)、[datasketches-rust](https://github.com/apache/datasketches-rust/blob/a55aac3/.agents/skills/deslopify/SKILL.md) 或 [logforth](https://github.com/fast/logforth/blob/353ad32/.agents/skills/deslopify/SKILL.md) 的 Deslopify Skill 写法，给你想落地的仓库也搞一个。

只要是正常的 SOTA AI 操刀，基本就可以有个不错的起步。然后你可以根据项目特点，定制一下 Deslopify 的启发式起点。

至于实际使用 Deslopify Skill 的时机，我的经验是：

1. 刚做完一个大功能，欠下不少技术债。趁着脑子还记得刚才的设计权衡取舍，让 Agent 跑一轮只读调研，把脚手架清掉，欠账尽早还上。
2. 准备发新版本之前，对全仓跑一轮发版前收敛，重点看公开 API 对称性、文档契约和边界缺陷。
3. 许久没有读代码的老项目老模块，先跑一轮 Deslopify 当作代码导览，摸清真实调用方和坏味道分布，再决定拆成几个 PR 动手。

在仓库里建好 Deslopify Skill 以后，对话里的触发词非常简单，就是「跑一轮 Deslopify Skill 报告给我决策」。

最后，一个意外的惊喜就是，我发现 Deslopify Skill 和 `DESIGN.md` 是沟通同一个项目不同开发者认知的绝佳共享文档。

过去，只有核心维护者心里清楚标准，「什么叫好代码、什么叫过度抽象」。新贡献者就算有心帮忙重构，也只能瞎撞。把 Deslopify Skill 和 `DESIGN.md` 一起放进仓库以后，新贡献者往往可以先闭眼睛跑一轮调研就能拿到按风险排好序的真实改进清单，挑一条自己看得懂的跟着验证清单做完，既帮项目减少了技术债，也能顺着真实边界把代码库摸清楚。

而且，把项目风格对齐固定成 Deslopify Skill 的一部分，过往像我这种对 Code Style 有强迫症的人，就不用再对其他 contributor 妥协了。反正我要对齐，也就是跑一遍 Deslopify 过程，甚至其他人开发的时候，他的 Agent 就自动读 `DESIGN.md` 对齐好了，不用任何人操心，也就没有吵架到底谁该付出时间做事的矛盾。

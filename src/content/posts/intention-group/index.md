---
title: "面向 Intention Groups 做 Code Review"
date: 2027-01-01
description: "Agent 写代码很快，逐行看 Diff 却容易看麻。分享魔法词 Intention Group 怎么区分略读与详读，以及全局规则和公开技能的落地做法。"
category: "夜天之书"
tags:
  - "开源"
  - "软件工程"
  - "Agentic Coding"
---

AI Coding 的生产速度越来越快、质量越来越高，要想充分释放新模型的能力，Loop 上最需要提效的是人。

我曾经说过，AI Coding 的质量保证不在于 AI 生成代码能有多快，而在于人如何把大批量 AI 生成的似是而非的代码（Plausible Code）确认为（Convince）可靠的成果（Reliable Product）。

过去半年多以来，我从日常重复的 AI 对话中提炼了若干个有效的魔法词，能大幅提升理解 AI 产出的效率。

本文介绍其中我认为最有助于 Code Review 的一个，即要求 Agent 按 Intention Groups 说明自己的改动，让 Agent 产生的海量似是而非的代码能够以符合人类大脑认知的方式逐一被确认。

<!-- more -->

## Code Review 的新痛点

以前人手写一个 PR 改三五个文件、一两百行，按文件顺着往下翻还能看明白。现在 Agent 几分钟就能增删几千上万行代码，动辄修改几十上百个文件，要靠人眼挨个 Review 基本不可能。

其中一个问题是，Git Diff 默认是按文件路径字母序平铺展示的。一个具体的工程改动往往横跨模块定义、内部逻辑、配置和测试好几个目录。顺着文件列表逐行往下看，相当于把一篇文章拆成单字按拼音重排，逼着人在脑子里把碎片重新拼回原来的逻辑。

更常见的情况是，一个大 PR 里同时混着好几件互不相干的事：整理导入路径、缺陷修复、性能优化，顺手还塞了几百行白盒测试。这些改动夹在一起，看不了几分钟，人就麻了。

即使让 Agent 按「合理」的方式将一个 PR 拆分成多个 Commits 以便评审，如果没有具体的指向，Agent 的拆分方法往往也不符合人的理解习惯，结果只是把应该从最终结果倒过来自顶向下理解的变更意图拆分成互相孤立的改动，反而更看不懂为什么一个小 Commit 要改特定的几行。

很多人都发现了这个瓶颈，也有人提出了一些解决方法。比如 [pulls.review](https://pulls.review/) 就做了一个看板，能够通过内置的启发式规则将一个 PR 拆分成多个 Review Items 方便评审。

但是，启发式规则难免无法应对复杂的 PR 情形，例如简单地把改动内容拆分成文档、代码和依赖改动，其实有些代码改动需要带上文档改动才能看懂，依赖改动也分主动的核心依赖改动和被动的依赖传播修改。

## 按 Intention Group 重组阅读和交付

经过一段时间的实践，我发现要改善 Code Review 的体验，不需要一套复杂的工作流，也不需要一个新的 Review 界面工具。既然 AI 已经进化到某种程度上能「听懂人话」，那我只要按照实际 Code Review 发生的形式和我原本期望的 Review 过程，要求 AI 全程配合自己就行了。

我之前写过一篇文章，讲 Code Review 的秘密。实际上，Code Review 的过程就是：

1. 双方确认要解决的问题或者要实现的需求确实存在
2. PR Author 有一个实现思路，Reviewer 也有一个实现思路
3. 双方基于 PR Author 最终实现的 Code Diff 来对齐各自实现思路是否落地

现在，Agent 承担了 PR Author 的角色，而你是 Reviewer 要做评审。你完全可以让 Agent 用同样的方式来报告自己刚刚开出的 PR 到底做了什么：

1. 你打算解决一个什么问题？
2. 为了解决这个问题，你采用了哪种解决框架？
3. 简要说明按照框架实现过程中的要点。

然后，如果一个 PR 解决了不止一个问题，或者说解决最终的大问题要分成若干个小步骤，那么就要求 Agent 按照每个问题或每个步骤的粒度，即每一步的意图（Intention）来重复回答上面三个问题。

这种情况下，Review 的过程就变成了：

1. 如果问题不存在，即动机不成立，那也不用关心写了什么，要求 AI 回撤整个 Intention Group 的改动即可。
2. 如果问题存在，同时解决方法非常显然，那么相关的改动基本扫一眼就能放行。
3. 涉及核心契约、状态机不变量或并发边界的问题，就要仔细想想改动是否合理，带着更清楚的预期 Review 核心改动位置。

如果 AI 把复杂问题糅合成一个 Intention Group 报告，就进一步要求拆分后再报告。或者，针对不清楚的地方，要求 AI 从代码引入到后续改动的全过程历史中分析每次改动的动机。这样就能搞清楚哪些是历史遗留的债务，哪些是错误抽象，再进一步拆分改动分组，逐步合并上线已经确认可靠的改动。

### 全局 AGENTS.md

一开始，我只是把 Intention Group 当成一个魔法词来用，也就是跟 AI 对话的过程中随口说一句：「按 Intention Group 分组后告诉我这个 PR 改了什么」。

但是同样的话每次都要重复，这明显就是一个适合加入到全局 AGENTS.md 文件的规则了。我在全局 AGENTS.md 里加了下面这条规则：

> \- When reporting completed code changes (beyond trivial single-site edits), organize the walkthrough by Intention Group: for each group, state (1) the problem being solved, (2) the solution framework or design approach, and (3) a brief high-level summary of the implementation (including key touched files only as concise pointers). Keep implementation details brief by default and expand on them only when the user asks.

基本就是上面 Code Review 的经验直白的翻译。

有了这条常驻指令，只要改动超出微小的单点修改，Agent 汇报时就会自动先按 Intention Group 分组，每组依次说清三件事：要解决什么问题，采用了什么设计思路或方案框架，以及高层次的实现摘要。具体实现细节默认保持简短，只有在我继续追问时才展开，不再一上来就甩给我一长串文件清单和行级改动的流水账。

如果对直接加入全局提示词还有所顾虑，可以从复用我在 [tisonkun/skills](https://github.com/tisonkun/skills) 上开源的 `intention-group` 技能开始。它把上面这套按意图分组做评审、按组拆分提交和定向回滚的约定打包成了一份独立的 `SKILL.md` 文件，通过一行命令就能安装：

```bash
npx skills add tisonkun/skills --skill intention-group
```

### 日常会话

以下是我使用 Intention Group 魔法词的一些高频模式。

第一，Review PR 之前先要一份意图拆解。

我在开源社群当中经常要 Review 其他 Contributor 提交的代码贡献。如果打开 PR 一看不是非常 trivial 的改动，我会直接把链接丢给 Agent 说一句：

> 你看一下这个 PR 的意图是什么？有没有引入新的正确性问题，有没有可以继续改进的部分？按照 Intention Group 分组告诉我应该 Review 啥。

比如审社区提交给 Apache Asyncband 的 [PR-550](https://github.com/apache/asyncband/pull/550) 时，整个改动横跨 15 个文件、新增超过 1400 行代码，要把 `disconnected()` 异步等待补齐到 `mpmc` 和 `spmc` 四个队列后端上。

我让 Agent 按 Intention Group 拆开说明，核心并发路径立刻清晰了：四套后端共用懒分配等待集合和解锁后再唤醒的线性化约束，外加对称公开接口和测试。我沿着这三个意图组核对完并发边界，和之前 `mpsc` 方案一致，直接就点自动合并了。

碰到改动更杂的 PR 时，这种拆解更有用。审 Apache DataSketches Rust 的 [PR-421](https://github.com/apache/datasketches-rust/pull/421) 时，贡献者改了 26 个文件近一千行，把 `ArrayOfDoubles` 泛化成同时支持 `f32` 和 `f64` 的 `ArrayOfNumbers` 结构。

按意图分组后，几个问题也就浮出水面：总体的泛化方向和实现没问题，但合并 `main` 分支的过程误触了 5 个无关文件的注释折行，保留的 `ArrayOfDoubles` 类型别名和刚收敛完的 `0.8.0` 接口也不对齐，逐元素解码也没跟上仓库新的切片批量解码实现。

我不用逆向工程分析 PR 改动就能知道作者的意图。于是我直接让 Agent 回退意外改动的 style 噪声，去掉冗余类型别名，改用 `#[doc(alias = "...")]` 增强文档搜索体验，补齐切片解码和反序列化文档，按 4 个独立提交推回原分支后顺手合入。

第二，让 Agent 创建 PR 时可以要求它按 Intention Group 拆出独立提交：

> 每个独立的 Intention Group 单独做一次提交，把 Commit Message 写得简洁但意思不要缺漏，PR 描述里也按 Intention Group 写清楚，然后发出来让我 Review 就行。

以 Apache DataSketches Rust 发 `0.8.0` 前清理 Theta 家族接口的 [PR-521](https://github.com/apache/datasketches-rust/pull/521) 为例，整个改动涉及 26 个文件，组织成 3 个独立 commits 提交：第一个把 `aos` 和 `tuple` 两个 Feature 解耦，第二个收紧 `ArrayOfStringsSummary` 的公开接口，第三个把 Theta 家族的视图查询、Entry Trait、无参算子构造和 `Debug` 输出统一对齐。

![apache/datasketches-rust#521 按 Intention Group 拆分的三个独立提交](./datasketches-pr-521-commits.png)

注意看第一个提交里，`Cargo.toml` 的 Feature 依赖、Rust 代码的条件编译门控，以及对应的 Rustdoc 链接和文档测试全部放在一起。它们服务于同一个解耦意图，合在一个提交里才能独立看懂并单独验证，这比按文件类型硬切成配置、代码和文档三个提交好读得多。PR 描述里也按同样的三组编号一一展开，对照着 Commits 列表逐个点开看，几分钟就能把 26 个文件的改动全确认完。

![apache/datasketches-rust#521 与三个提交一一对应的 PR 描述](./datasketches-pr-521-summary.png)

第三，发现方向不对时按组定向回撤。

改动按意图切分清楚以后，喊停和纠偏的成本会低很多。

前两天 Twitter 上有个老哥说 AI 应该支持精准撤销，被大家群嘲成不知道有 Git 的存在。但是 Git 只管记录不同版本，实际如何把一个功能单独拆分成一个 revertable 的 commit 而不是好几个功能混在同一个 commit 里，仍然需要一定的思考。

所幸有 AI 代劳以后，拆分 commit 变得十分简单，甚至在不用拆分 commit 的前提下，只要 AI 的上下文里能知道每个 Intention Group 是怎么组织的，通常也能一句话就「精准撤销」对应的改动。

比如，有一次做前端界面调整，Agent 在新建页面里自作主张塞了一个快捷按钮。我问清楚来龙去脉，发现做交互设计的时候根本没有这个概念，于是直接让 Agent 把这个 Intention Group 整个回撤，而其余几个同一个 Commit 里的合理页面改动则毫发无伤。

这个魔法词的用途甚至不局限于代码。

前阵子在邮件列表里起草一封较长的英文回复时，我也让 Agent 按 Intention Group 做中英对照拆解分析 AI 生成的草稿，逐段核对论点并直接圈出不合理的地方要求 AI 继续调整，这比硬读完一封英文邮件草稿再逐个修订要高效得多。

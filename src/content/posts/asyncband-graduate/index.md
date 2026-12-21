---
title: "Apache Asyncband 毕业随感"
date: 2026-12-21
description: "一起来组开源乐队吧！"
category: "夜天之书"
tags:
  - "开源"
  - "Apache"
  - "Rust"
  - "Asyncband"
---

2026 年 12 月 15 日，Apache 软件基金会（ASF）董事会通过决议，一致同意 [Apache Asyncband](https://asyncband.apache.org/) 经由孵化器毕业，成为 Apache 顶级项目。

![https://incubator.apache.org/projects/asyncband.html](./incubator-graduated.png)

过去几年，我作为 Champion 和项目导师，帮助过不少国内外的开源项目跑完 ASF 孵化和毕业流程，但是 Asyncband 有点不一样。它是第一个由我从零写起，以个人名义捐赠到 ASF 孵化，一路走到顶级项目的开源软件。

整个孵化周期出乎意料地短。Asyncband 从今年 8 月 18 日进入孵化器，11 月底通过社区内部毕业投票，12 月 7 日通过孵化器毕业投票，12 月 15 日董事会决议落地，前后不到四个月。

随着毕业交接推进，[Apache Phonebook](https://people.apache.org/phonebook.html?pmc=asyncband) 已经挂出了 Asyncband 项目管理委员会（PMC）的正式名单：

![https://people.apache.org/phonebook.html?pmc=asyncband](./phonebook-pmc.png)

除了最初一起发起和带项目进孵化器的核心开发者与导师，孵化期间 Asyncband PMC 发展了三名新成员：

* [Bohao Zhang @iqwqi](https://github.com/QwQBiG)
* [Yijun Zhao @ariesdevil](https://github.com/ariesdevil)
* [Jinlin Zhu @nanami](https://github.com/nanami-0713)

他们大多在项目孵化期间承担过版本发布工作。这些 PMC 成员来自不同的公司、高校和独立身份，没有哪一家组织能左右项目方向。

目前，我暂时接下了 Asyncband 项目首任 PMC Chair 的职责，负责把项目毕业的后续整理工作，以及初期董事会报告这几件过渡期杂事处理完。

不过我很清楚，一个开源项目要想走得长远，不能一直绑在发起人身上。尤其是现在我还有不少日常工作和其他基金会事务要兼顾，精力本来就有些分散。我现在的计划是，未来一年内继续发展 PMC 新成员，在 PMC 内部找到合适的继任者，把 PMC Chair 的职责移交出去，让社群能按自己的节奏往前跑。

<!-- more -->

## Apache Asyncband 的发展沿革

去年，我曾发布过一篇博文[《Async Rust 原语实现与品鉴》](/posts/mea-async-primitives)，其中介绍了 Asyncband 前身各个原语的源码细节。本文不再复述，只简单回顾一下来时路。

2024 年 10 月，我在手写 [ScopeDB](https://www.scopedb.io/) 服务端启停逻辑时，需要几个干净的 Async Rust 并发原语。当时在 Rust 生态里翻了一圈，顺手的现成方案并不多：

`waitgroup-rs` 的语义跟我想要的不太一样；`latches` 把同步和异步杂糅到一套接口的设计哲学我不喜欢；`tokio::sync` 里的 `Semaphore` 又带着奇怪的关闭语义和 permits 上限限制；`Notified` 在停机通知场景下还容易漏唤醒。

于是，我创建了 `fast/mea` 项目，第一个版本只实现了 `WaitGroup`、`Latch` 和 `Semaphore` 三个原语。后来，随着 ScopeDB 和周边开源项目的需求越攒越多，又陆续补上 `Mutex`、`RwLock`、`Condvar`、`Barrier`、`oneshot` 和 `mpsc` 等常用组件。

以最初的优雅停机需求为例，基于 Asyncband 原语的代码写出来大概长这样：

```rust
use asyncband::shutdown;
use asyncband::shutdown::ShutdownGuard;

pub async fn supervise() {
    let (shutdown, guard) = shutdown::new();
    let worker = spawn(run_worker(guard));

    shutdown.request_shutdown();
    // Compose any runtime timeout around this wait.
    shutdown.await;
    worker.await;
}

async fn run_worker(guard: ShutdownGuard) {
    guard.shutdown_requested().await;
}
```

`shutdown` 原语不绑定任何 `tokio` 这样的具体异步运行时，也没有内置超时和任务调度策略。Asyncband 只负责把 `shutdown` 信号和 `ShutdownGuard` 的等待状态管理干净，超时和取消交给调用方自己的执行器去组合。

时光荏苒，一转眼两年过去，`mea` 已经在线上稳定运行了很久，也积累了不少用户和协作者。

今年八月，在北京举办的 Community Over Code Asia 2026 大会上，我表达了将 `mea` 捐赠给 ASF 孵化的想法。一方面，ASF 的供应商中立属性让更多参与者更有信心参与项目，不会上「诱导转向」假开源的当；另一方面，ASF 的知名度能让这样一个非常基础的软件库获得更多早期信任。

说干就干，会议一结束我就起草了孵化提案。

提案讨论期间还有个有趣的插曲：一开始，我按项目原先的名字 `mea` 起草了提案。提案发出后，有两位西语背景的朋友提醒说这个词在西班牙语里会有微妙的谐音。我们几个维护者凑在一起想了半天，最后敲定用 Asyncband 这个名字来搞「开源乐队」。

![https://asyncband.apache.org/](./asyncband-homepage.png)

（《孤独摇滚！》的观众应该能注意到官网和 Logo 配色的致敬成分）

进入孵化器之后，Asyncband 的活力更盛。仓库整理成清晰的多目录工作区，官网围绕新的四弦徽标重新做了一遍，核心能力也沿着统一的设计约束补齐到 26 个可组合公开接口，进一步覆盖了 `OnceMap`、`singleflight`、对象池 `pool` 以及一整套异步通道等新原语。

Asyncband 默认关闭所有特性，不强制引入任何第三方依赖；下游按需开启对应原语的 Cargo feature 即可将条件编译代码降到最低。

截至目前，`asyncband` 独立在 [crates.io](https://crates.io/crates/asyncband) 上已经累计超过 670 万次下载，算上改名前的 `mea` 历史记录，合计超过 1820 万次。

## Asyncband 的社群经营

孵化不到四个月，社区一共完成了 5 次符合 ASF 标准的正式发版，从 `0.7.2` 一路发到 `0.8.1` 版本，前后由 4 位不同的 Release Manager (RM) 独立完成：

| 版本    | 发布日期   | Release Manager            |
| ------- | ---------- | -------------------------- |
| `0.7.2` | 2026-09-11 | Zili Chen (`tison`)        |
| `0.7.3` | 2026-09-29 | Haixu Ouyang (`orthur`)    |
| `0.7.4` | 2026-10-25 | Bohao Zhang (`iqwqi`)      |
| `0.8.0` | 2026-11-16 | Yijun Zhao (`ariesdevil`)  |
| `0.8.1` | 2026-11-30 | Zili Chen (`tison`)        |

应该说，ASF 孵化器主要的任务，就是社群的多样化发展和实践 ASF 的开源理念。其中最主要的两个外显指标，就是不同背景的新 PMC 成员，以及多位 RM 能完成符合 ASF 政策的版本发布。

版本发布是 ASF 实践其为公众提供开源软件理念的重要环节。以往，大部分项目的版本发布流程需要靠老手口口相传。光是配 PGP 签名、打源码压缩包、核对许可证声明、上传 SVN 和发投票邮件，就够一个第一次当 RM 的开发者折腾一整个周末。

在 Asyncband 项目中，我们与 Tooling 团队合作，大幅减少了 RM 首次发版的摩擦。

项目接入了 [Apache Trusted Releases](https://releases.apache.org/tutorial) (ATR) 平台和 crates.io 的 Trusted Publishing 机制，GitHub Actions 负责把冻结后的代码打成候选包并推送暂存，ATR 接管社区投票和官方源码发布，投票通过后打上正式发布标签，自动化流水线就把对应版本的 crate 推到 crates.io 上去。

同时，我们把完整的发版操作步骤和发布前许可证审计清单直接写进了仓库的 [release skill](https://github.com/apache/asyncband/blob/v0.8.1/.agents/skills/release/SKILL.md) 文档里。有了自动化工具和可复现的清单兜底，新人担任 RM 不会再茫然无措，只要照着流程跑一遍，就能独立交付一个合规版本。结合当前常见的工作模式，一般新人 RM 是让自己的 AI Agent 阅读文档后代行，自己只做关键节点的 Double Check 就行。

至于发展新 PMC 成员，我仿照参与 Apache Curator 项目时的经验，把 PMC Member 和 Committer 维持在 1:1 的比例。也就是说，所有的 Asyncband Committer 都是 PMC 成员。

我在写[《Apache OpenDAL 毕业随感》](/posts/opendal-graduate)时，就聊过国内开源讨论里常见的「打怪升级」心态。放到 Apache Asyncband 这样一个聚焦并发原语的基础库上，不在 Committer 和 PMC Member 之间另设门槛才比较自然。

基础库没有几十个独立子系统，也没有庞大的运维发行矩阵，项目里真正需要决策的事情，无非是接口契约、发版投票、安全响应和路线图讨论。如果一个人已经持续给项目做贡献、能独立审 PR 或者带完一次发版，却还要先当一段时间 Committer 再熬资历成为 PMC 成员，除了凭空增加参与治理的心理门槛，对项目并没有什么好处。

![9 月 11 日发在 private@asyncband.apache.org 的讨论邮件](./pmc-ratio-email.png)

## Asyncband 的未来路线

前面提到，未来一年我计划将 PMC Chair 的职责交付出去，让 Asyncband 项目完全自治运转。为了实现这个目标，我想在这里分享我对 Asyncband 未来路线的看法。这最终也需要 PMC 成员达成一致，共同交付。

### 第一，推动生态采用与存量迁移

首先是要清理改名留下的存量迁移尾巴。

虽然 `apache/opendal` 和 `prek` 等主要下游已切换到 `asyncband` 新版本，但旧名 `mea` 仍有存量用户。如果你想了解 Asyncband 的用途，可以先从帮助 `mea` 的存量用户迁移到 `asyncband` 开始。

让 AI Agent 做个简单的调查，就能罗列出仍依赖 `mea` 的下游，比如 Git 大文件存储工具 [getgat-dev/gat](https://github.com/getgat-dev/gat)、LLM 推理 KV Cache 项目 [OrbitInfra/OrbitKV](https://github.com/OrbitInfra/OrbitKV) 和 [novitalabs/pegaflow](https://github.com/novitalabs/pegaflow) 等。

其次，更普遍的挑战是 Rust 异步生态里的依赖惯性。

Rust 开发者写异步代码时，很容易被现有实践影响，直接用 `tokio::sync` 凑合。而确实有运行时无关诉求的项目，依赖树里又常常零散拼着 `flume`、`async-channel`、`async-lock`、`event-listener`、`async-once-cell`、`bb8` 或 `deadpool` 等好几个小库。

比如，[apache/iggy](https://github.com/apache/iggy) 里同时混用好几套不同的通道库；[astral-sh/uv](https://github.com/astral-sh/uv) 为了做并发请求去重，甚至得在仓库里手写一套 `uv-once-map` 方案。

Asyncband 社群有足够专业的异步编程经验，又有足够专注的时间和精力，采用统一的哲学实现丰富的并发原语。这是在「Apache 顶级项目」这块招牌背后，支撑下游项目敢于迁移的底气。

比如，Asyncband 实现了健壮的 `singleflight` 原语，Apache OpenDAL 合并并发远端请求时，只需要按需开启 `singleflight` 特性：

```rust
use asyncband::singleflight::Group;

pub struct TokenClient {
    flights: Group<&'static str, String>,
}

impl TokenClient {
    pub async fn fetch_token(&self) -> String {
        // Overlapping callers share one in-flight call.
        self.flights
            .work("access-token", || async {
                issue_short_lived_token().await
            })
            .await
    }
}
```

在往生态推广的过程中，也有不少让我很受触动的真实实践。前阵子翻下游仓库时，我在基于 Wasmtime Component Model 的 WebCrypto 宿主实现 [polymorph-components/polymorph-webcrypto](https://github.com/polymorph-components/polymorph-webcrypto) 里看到一个很具体的例子。

他们用计数信号量给宿主侧的输入缓冲区做并发内存准入控制，按请求顺序公平排队，并靠带所有权的 permit 在响应流结束或任务取消时自动释放配额。作者原本试过自己手写一套等待队列，结果在几个并发边界上踩了坑，最后换回依赖 `mea` 包，还专门在 [rust/wasmtime/Cargo.toml](https://github.com/polymorph-components/polymorph-webcrypto/blob/f7999827/rust/wasmtime/Cargo.toml#L14-L18) 里留下了这段注释：

> Runtime-agnostic async primitives. Used for the input-admission semaphore: waking a parked waiter outside the lock its waker may re-enter, deciding after a release whether the front waiter fits, and unwinding a cancelled waiter are the parts a hand-written queue here got wrong.

注释里点出的三件事正好都是异步并发原语里最难测、也最容易写错的细节：在内部锁外唤醒等待者以防 `Waker` 回调重入死锁、释放配额后判断队首等待者是否满足条件，以及等待中的 Future 被取消时从队列里干净回滚。

相比口头夸奖，真实的开发者采用更能说明 Asyncband 项目的价值。

### 第二，完善 Channel 的实现

回到库本身的功能演进，目前最值得继续投入的是 Channel 的完善。

过去几个版本里，社群开发者们陆续把 `oneshot`、`mpsc`、`mpmc`、`spmc`、`broadcast` 和 `watch` 这套 Channel 家族搭了起来。然而，Asyncband 现有的 Channel 仍不够完善。

虽然我们很好地覆盖了单发送者、多发送者、单接收者、多接收者，多接收者是否广播接收，以及有界、无界队列的不同组合，但是不同的语义可以有特化的实现，边界语义条件也需要进一步验证。

目前，Asyncband 的 Channel 在各个场景下的性能，与对应生态的最佳实现仍有差距。但从功能覆盖的完整度来说，则完胜。而且性能场景互有胜负，其他生态实现也没有绝对更好的选择。

在实际的下游项目里，Channel 也是用得最多的并发原语之一。对比 Golang 生态，Channel 本身就是整个并发模型的核心。在 Async Rust 这边，如果 Asyncband 能把这套覆盖不同并发语义的 Channel 方案真正打磨扎实并推广开来，本身就会是一项非常大的成就，而且这件事值得做很久。

### 第三，Async Rust 原语的边界

Asyncband 的定位很清楚：只基于标准库的 `Future` 和 `Waker` 契约构建原语，不做 I/O Reactor 和任务调度器的实现。

除了这两件事以外，其实还有很多运行时无关的并发能力值得去探索和尝试。比如在语义层面，合作式取消和取消传播仍有很大的开发空间；`select`、`join` 等异步组合子方法同样不依赖具体执行器和 I/O 驱动，也可以纳入考虑。

此外，在 `compio` 这类基于 `io_uring` 与 thread-per-core 模型的异步运行时里，无运行时依赖的原语还能覆盖到什么程度，也值得继续摸索。

把这些边界一个个试出来、写进文档和代码，可以惠及整个 Async Rust 生态。

## 欢迎一起参与

Apache Asyncband 刚刚毕业，接下来要面向 1.0 做一轮更克制的 API 审视、通道能力补齐和下游生态接入。

如果你对 Rust 异步并发原语、无锁或低竞争通道结构，或者运行时无关的 Async Rust 设计感兴趣，欢迎直接来 [apache/asyncband](https://github.com/apache/asyncband) 的 Issue 和 PR 里参与讨论，也可以订阅 `dev@asyncband.apache.org` 邮件列表。

如果你正在维护 Rust 异步项目，发现需要趁手的原语做并发协同，欢迎使用 Asyncband 的实现。如果遇到任何问题，或者应用场景缺少对应原语实现，请直接提 Issue 反馈。

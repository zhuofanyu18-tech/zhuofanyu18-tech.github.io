---
order: 2
code: SYS-03
title: ROS 2 仓储搬运仿真（节点通信与多件调度）
enTitle: ROS 2 Warehouse Mobile Manipulation with Multi-Item Task Scheduling
role: 队长 · 省赛第一 → AIC 全国一等奖
period: 2025.07 – 2025.12
platform: Gazebo / ROS 2 / Nav2 / Foxglove
status: 省赛第一 · 国赛一等奖
summary: 我从 2025 年 3 月开始系统学习 ROS 2，暑假参加中国高校机器人大赛 ROS 2 仿真赛，随后在同一套系统上迭代参加 AIC 国赛。我主要负责设计各个节点之间的通信和逐件搬运流程，让导航、视觉对准和机械臂抓放按完成回执顺序执行。Qwen 只负责把文字指令解析成货物颜色、数量和目标库区。
result: 同一赛题连续获 2025 暑期中国高校机器人大赛 ROS 2 仿真赛江苏省第一名与 2025.12 第七届 AIC 全国总决赛一等奖（全国第六名）。
cover: /media/aic-warehouse.webp
coverAlt: Gazebo、RViz2 导航地图与 Foxglove 自然语言指令交互同屏高清运行视图
pipeline:
  - 文字指令解析为任务参数
  - ROS 2 调度节点逐件派发
  - Nav2 导航到抓取点
  - 视觉对准与机械臂抓取
  - 送往目标库区并放置
  - 回传完成状态并派发下一件
stack:
  - ROS 2
  - Nav2 (AMCL / A* / MPPI)
  - OpenCV HSV + MRAC PID
  - Gazebo & LinkAttacher
  - Foxglove
  - llama.cpp / Qwen2.5-Coder（文字指令解析）
repos: []
demoHeading: Gazebo 端到端双任务并排完整演示
demos:
  - file: /media/aic/demo-1.mp4
    poster: /media/aic/demo-1.webp
    title: 完整搬运演示 1（4 红 → C 仓，1 蓝 → B 仓）
    caption: 4:40 全流程实录：从自然语言 JSON 解析、动态避障导航、双阶段视觉对准到 5 件货物连续抓放与计数回报。
  - file: /media/aic/demo-2.mp4
    poster: /media/aic/demo-2.webp
    title: 完整搬运演示 2（不同指令组合与目的仓分配）
    caption: 4:54 独立任务测试：验证多组合自然语言指令下的跨仓位调度、Nav2 路径重规划与稳定完成闭环。
---

## 01 ROS 2 节点通信与搬运流程

作为队长，我主要负责把导航、视觉对准、机械臂抓取和库区放置接成一套能连续搬运的系统。我给各阶段定义了 ROS 2 话题和完成回执，并通过 Nav2 Action 发送导航目标、接收导航结果。调度节点把批量指令拆成单件任务，通过 `/nav_catch` 派发。货物放下后，放置节点通过 `/status` 回传 `PUBLISH_NEXT`，调度节点收到回执后更新搬运计数，再派发下一件。

AIC 版本里的 Qwen 只处理文字，把操作员的指令转成包含货物颜色、数量和目标库区的 JSON。相机图像由 OpenCV 节点处理，底盘和机械臂动作由导航、视觉控制和轨迹执行节点生成。

<figure class="arch-diagram">
  <div class="arch-diagram-stage">
    <img src="/media/aic/flow-architecture.svg" alt="整体方案多节点流程控制图" loading="lazy" data-lightbox />
  </div>
  <figcaption>
    <strong>FIG. 03-1 · 整体方案多节点流程控制图（重构自技术文档图 1 &amp; 图 3）</strong>
    <span>完整闭环覆盖 /chat → /llama_command → /nav_catch → /catchid → /grab_command → /catchgoal → /putdownid → /status（点击放大）</span>
  </figcaption>
</figure>

## 02 本人主导实现的 9 个核心 ROS 2 节点

| 节点脚本 | 核心职责 | 关键 ROS 2 话题 / 服务与技术细节 |
|---|---|---|
| `Initial_pose.py` | 机器人初始位姿自动标定 | 启动延迟 2.0s 自动发布 `/initialpose`，确保 AMCL 粒子滤波快速收敛 |
| `LLama_chat.py` | 本地轻量化大模型指令解析 | 基于 `llama.cpp` 本地部署量化 `Qwen2.5-Coder-0.5B-Instruct`（8081 端口），通过严格提示词模板将自然语言映射为单行 JSON（`color`/`num`/`to`） |
| `Command_parse.py` | 任务调度中心与队列管理 | 订阅 `/llama_command` 与 `/status`，以队列逐件派发至 `/nav_catch`；收到 `PUBLISH_NEXT` 后递增 `/catch_count_pub` 计数并同步至 Foxglove |
| `Block_navigation.py` | 方块抓取点与库区自主导航 | 封装 Nav2 Action 客户端，基于 TF 查询当前位姿并自动计算 **0.7 m 安全接近距离**，依次完成抓取点与 A/B/C 库区导航 |
| `ColorTracking.py` | 单目 HSV 视觉粗定位 | 构建红/蓝双区间 HSV 掩膜 + 形态学开闭运算去噪，筛选最大目标轮廓中心，以 **自适应 PID + MRAC 模型参考修正** 控制底盘接近 |
| `ColorTracking_plus.py` | 50Hz 双通道解耦 PID 精对准 | 维护 `waiting → arm_initializing → tracking → catching` 状态机，用独立角度 PID 与距离 PID 解耦对齐图像中心，达标后触发 `/grab_command` |
| `Link_putup.py` | 机械臂 6 关节抓取与抬起 | 经 `FollowJointTrajectory` 执行 6 阶段抓取/抬起轨迹，调用 `/ATTACHLINK` 完成仿真物体附着并发布 `/catchgoal` |
| `Link_putdown.py` | 机械臂放置与任务完成回执 | 下放至库区位姿后调用 `/DETACHLINK` 释放货物并归零，发布 `/status = PUBLISH_NEXT` 驱动下一件任务 |
| `Entity_move.py` | 仓储动态障碍物仿真 | 每 0.1s 调用 Gazebo `SetEntityState` 驱动两个圆柱体沿线性往返轨迹移动（0.1 m/s），模拟动态仓储避障挑战 |

## 03 核心算法调优：自适应 PID + MRAC 与 Nav2 导航栈

### 双阶段视觉伺服与模型参考自适应（MRAC）修正
在 `ColorTracking.py` 中，根据最近 5 次历史误差统计特征动态调整 `Kp / Ki / Kd`，并引入理想二阶系统参考模型修正量 `MRAC = 0.1 × (-2ζωₙ·u_prev - ωₙ²·error)`（大误差 `|e|>50` 取 `ωₙ=3.6, ζ=0.5` 快速收敛；小误差 `|e|<10` 取 `ωₙ=1.8, ζ=1.0` 临界阻尼防震荡），随后交由 `ColorTracking_plus.py` 的 **50Hz 角度/距离双通道解耦 PID** 完成最终对准。

<figure class="arch-diagram">
  <div class="arch-diagram-stage">
    <img src="/media/aic/flow-mrac-pid.svg" alt="视觉伺服自适应 PID 与 MRAC 模型参考控制框图" loading="lazy" data-lightbox />
  </div>
  <figcaption>
    <strong>FIG. 03-2 · 视觉伺服自适应 PID + MRAC 控制架构图（重构自技术文档图 2）</strong>
    <span>双通道 50Hz 解耦控制：角度 PID (P=0.03, I=0.001, D=0.01) + 距离 PID (P=0.002, I=0.0001, D=0.001)（点击放大）</span>
  </figcaption>
</figure>

### Nav2 导航栈与 MPPI 参数配置摘要

| 模块 / 参数 | 配置方案 | 工程优化目的 |
|---|---|---|
| **AMCL 粒子滤波** | 增大粒子数、减小 `σ_hit`、降低更新阈值 | 增强激光观测权重修正，抑制小幅移动定位漂移 |
| **全局规划 & 代价地图** | NavFn `A*` 启发式搜索；扩大局部膨胀半径与全局射线追踪距离 | 更早感知动态障碍物点云，减少未知区导致的频繁减速 |
| **MPPI 局部控制器** | `vx_max = 1.0 m/s`, `wz_max = 0.6 rad/s`, `ax_max = 1.8 m/s²`, `az_max = 1.0 rad/s²` | 联合调优 critics 代价权重，兼顾复杂通道避障平稳性与搬运效率 |

## 04 全系统运行过程实拍（Gazebo + RViz2 + Foxglove）

<div class="engineering-figures three-fig">
  <figure class="body-figure dark-plate">
    <img src="/media/aic/aic-stage-cmd.webp" alt="Foxglove 发送自然语言指令并解析出红蓝货物搬运 JSON 队列，Nav2 启动路径规划" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 03-3 · 自然语言解析与导航启动</strong><span>输入“抓取 4 个红色到 C 区，抓取 1 个蓝色到 B 区”，实时生成 JSON 队列并下发首个目标点</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/aic/aic-stage-grasp.webp" alt="视觉精准对准红色方块并完成机械臂抓取，Foxglove 同步显示抓取完成与 C 仓库状态" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 03-4 · 视觉对准与红色货物抓取</strong><span>右上相机窗口实时框选目标并完成对准抓取，状态面板同步切换为“返回仓库 → C 仓库”</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/aic/aic-stage-blue.webp" alt="完成四件红色货物后自动衔接蓝色货物抓取并送往 B 仓库，计数实时递增" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 03-5 · 跨仓连续调度（B 仓库任务）</strong><span>基于 PUBLISH_NEXT 回执无缝衔接蓝色货物抓取与 B 仓搬运，全流程无需人工干预</span></figcaption>
  </figure>
</div>

## 05 成果验证与两阶段推进轨迹

- 2025 年暑期，我用 ROS 2、Nav2 和 Gazebo 完成仓储搬运仿真原型，获**中国高校机器人大赛 ROS 2 仿真赛江苏省第一名**（仅设省赛）。随后继续完善同一赛题的逐件调度、视觉对准和动态避障，并加入文字指令入口。
- 在 AIC 版本的两组演示中，机器人按不同颜色和库区组合分别完成了 5 件货物的连续搬运。项目获**第七届全球校园人工智能算法精英大赛（大模型技术创新赛）全国总决赛一等奖（全国第六名）**（2025.12）。

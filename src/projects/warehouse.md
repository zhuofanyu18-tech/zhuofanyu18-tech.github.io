---
order: 2
code: SYS-03
title: ROS 2 仓储搬运仿真（节点通信与多件调度）
enTitle: ROS 2 Warehouse Mobile Manipulation with Multi-Item Task Scheduling
role: 队长 · 省赛第一 → AIC 全国一等奖
period: 2025.07 – 2025.12
platform: Gazebo / ROS 2 / Nav2 / Foxglove
status: 省赛第一 · 国赛一等奖
summary: AIC 版本里，队友在代码里设定了机械臂的几组固定关节位置，我编写其余项目业务代码并完成系统联调。我把本地 Qwen 的文字指令解析接入 ROS 2 任务队列，再串起 Nav2 导航、分段 PID 视觉对准和机械臂抓放。每放好一件货物，任务管理节点收到回执后再派发下一件。
result: 同一赛题连续获 2025 暑期中国高校机器人大赛 ROS 2 仿真赛江苏省第一名与 2025.12 第七届 AIC 全国总决赛一等奖（全国第六名）。
cover: /media/aic-warehouse.webp
coverAlt: Gazebo、RViz2 导航地图与 Foxglove 自然语言指令交互同屏高清运行视图
pipeline:
  - 本地 Qwen 解析文字指令
  - 任务管理节点解析 JSON、逐件派发
  - Nav2 导航到抓取点
  - 分段 PID 对准后抓取
  - 送往目标库区并放置
  - 回传完成状态并派发下一件
stack:
  - ROS 2
  - Nav2 / MPPI 参数调试
  - OpenCV HSV / 分段 PID
  - Gazebo & LinkAttacher
  - Foxglove
  - llama.cpp / Qwen2.5-Coder 0.5B
repos: []
demoHeading: Gazebo 搬运演示
demos:
  - file: /media/aic/demo-1.mp4
    poster: /media/aic/demo-1.webp
    title: 完整搬运演示 1（4 红 → C 仓，1 蓝 → B 仓）
    caption: 4:40 仿真录屏，展示指令录入、5 件货物逐件搬运和完成计数。
  - file: /media/aic/demo-2.mp4
    poster: /media/aic/demo-2.webp
    title: 完整搬运演示 2（不同指令组合与目的仓分配）
    caption: 4:54 仿真录屏，使用另一组指令，展示货物在不同库区的投放过程。
---

## 01 ROS 2 节点通信与搬运流程

我从 2025 年 3 月开始系统学习 ROS 2，暑假参加中国高校机器人大赛 ROS 2 仿真赛，随后用同一套搬运系统继续参加 AIC。队友在代码里设定了机械臂的几组固定关节位置。我把这些位置接入抓放流程，编写了指令接入、任务管理、导航、视觉对准和回执处理等项目代码，并在 Gazebo 里把各节点联调起来。

**指令节点 `LLama_chat.py`** 订阅 `/chat`，把操作员输入的文字发送给用 `llama.cpp` 本地部署的 `Qwen2.5-Coder-0.5B-Instruct`。我们在提示词里写清 JSON 格式并给出示例，让模型返回货物颜色 `color`、数量 `num` 和目标库区 `to`。节点整理回复后发布到 `/llama_command`。这一环节只处理文字，视觉对准、导航和抓放都由各自的 ROS 2 节点执行。

**任务管理节点 `Command_parse.py`** 订阅 `/llama_command`，解析 JSON、检查必需字段，按数量把每条指令拆成单件任务，再通过 `/nav_catch` 派发。放置节点通过 `/status` 送回 `PUBLISH_NEXT` 后，任务管理节点更新已完成件数，再派发下一件。

收到单件任务后，导航节点调用 Nav2 到达抓取点，视觉节点用分段 PID 让小车对准货物。机械臂抓起后通知导航节点去目标库区，到达后由放置节点控制机械臂放下货物并发送完成回执。

<figure class="arch-diagram">
  <div class="arch-diagram-stage">
    <img src="/media/aic/flow-architecture.svg" alt="整体方案多节点流程控制图" loading="lazy" data-lightbox />
  </div>
  <figcaption>
    <strong>FIG. 03-1 · ROS 2 节点与搬运流程</strong>
    <span>从文字指令到逐件搬运。放置完成后，任务管理节点收到回执并派发下一件。</span>
  </figcaption>
</figure>

## 02 搬运各阶段的节点分工

| 节点脚本 | 核心职责 | 关键 ROS 2 话题 / 服务与技术细节 |
|---|---|---|
| `Block_navigation.py` | 导航至抓取点和目标库区 | 用 Nav2 的 `NavigateToPose` Action 发送目标点。到达抓取点后发布 `/catchid`，到达库区后发布 `/putdownid`。 |
| `ColorTracking.py` | 粗对准 | 用 OpenCV 的 HSV 阈值找出红色或蓝色目标，根据目标在图像中的偏差用分段 PID 控制底盘接近。 |
| `ColorTracking_plus.py` | 近距离对准 | 分开计算转向和前后移动的 PID 输出，目标进入设定区域后发布 `/grab_command`。 |
| `Link_putup.py` | 抓取并抬起 | 发送机械臂关节轨迹，用 Gazebo 的 `LinkAttacher` 挂接货物，再发布 `/catchgoal` 触发库区导航。 |
| `Link_putdown.py` | 放置并回传状态 | 机械臂到放置位后在 Gazebo 中释放货物，归位后通过 `/status` 回传 `PUBLISH_NEXT`。 |

## 03 视觉对准与 Nav2 调参

### 分段 PID 视觉对准

用 HSV 阈值找到目标轮廓后，我们用目标中心和图像中心的像素偏差控制小车。粗对准时，根据近期误差的大小和波动分段调整 PID 参数，根据当前误差大小对输出做经验修正，再限制线速度和角速度。目标进入粗对准区域后，切到近距离对准节点，用两组固定参数的 PID 分别修正左右偏差和前后位置。对准以后再触发机械臂抓取。

### 开源 Nav2 配置与调参

我沿用 Nav2 的 AMCL 定位、NavFn 全局规划和 MPPI 局部控制。在 Gazebo 里，初期小车转向比较急，有些膨胀范围和路径跟随权重的组合会让小车经过窄通道时反复左右修正。我在同一张仓储地图上反复跑搬运路线，对照代价地图、规划路径和小车的转向表现调整参数。

对照原始配置 `originbot_nav2.yaml`，仿真启动默认加载的 `my_bot_test.yaml` 把 MPPI 的前进速度上限由 0.6 调到 1.0 m/s，把转向角速度上限由 1.5 调到 0.6 rad/s，并同步调整速度平滑器。全局代价地图的膨胀半径从 0.6 调到 0.7 m，局部代价地图使用 0.5 m，同时把 MPPI 的路径对齐权重从 14 调到 8。我用这些设置兼顾直道上的搬运速度和转弯时的平顺性。

## 04 仿真运行截图（Gazebo、RViz2、Foxglove）

<div class="engineering-figures three-fig">
  <figure class="body-figure dark-plate">
    <img src="/media/aic/aic-stage-cmd.webp" alt="Foxglove 发送自然语言指令并解析出红蓝货物搬运 JSON 队列，Nav2 启动路径规划" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 03-2 · 指令输入与导航启动</strong><span>输入“抓取 4 个红色到 C 区，抓取 1 个蓝色到 B 区”，任务管理节点解析模型的 JSON 回复并下发第一件任务。</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/aic/aic-stage-grasp.webp" alt="仿真画面展示红色方块抓取，Foxglove 显示返回 C 仓库" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 03-3 · 红色货物对准与抓取</strong><span>右上角相机窗口显示目标检测框，状态面板显示小车接下来将前往 C 仓库。</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/aic/aic-stage-blue.webp" alt="完成四件红色货物后自动衔接蓝色货物抓取并送往 B 仓库，计数实时递增" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 03-4 · 切换到 B 仓库任务</strong><span>红色货物搬完后，任务管理节点派发蓝色货物的抓取与搬运任务。</span></figcaption>
  </figure>
</div>

## 05 成果验证与两阶段推进轨迹

- 2025 年暑期，我用 ROS 2、Nav2 和 Gazebo 完成仓储搬运仿真原型，获**中国高校机器人大赛 ROS 2 仿真赛江苏省第一名**（仅设省赛）。随后继续完善同一赛题的逐件调度、视觉对准和动态避障，并加入文字指令入口。
- 在 AIC 版本的两组演示中，机器人按不同颜色和库区组合分别完成了 5 件货物的连续搬运。项目获**第七届全球校园人工智能算法精英大赛（大模型技术创新赛）全国总决赛一等奖（全国第六名）**（2025.12）。

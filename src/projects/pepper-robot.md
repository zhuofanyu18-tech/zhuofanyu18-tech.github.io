---
order: 1
code: SYS-02
title: 多传感器融合与视觉引导的辣椒采摘机器人
enTitle: Multi-Sensor Fusion & Vision-Guided Pepper Harvesting Robot
role: 国家级大创负责人
period: 2025.10 – 2026.07
platform: 真机软硬件系统 · Linux / ROS 2 Humble + ESP32-S3
status: 国家级大创 · 真机联调
summary: 作为国家级大创项目负责人，我设计了 ESP32-S3 底盘控制板和四轮 PID 调速固件。固件用 FreeRTOS 分开运行电机控制和通信任务，通过串口 micro-ROS 接收上位机速度指令，回传轮式里程计和 IMU 数据。我还负责果体与果柄的 RGB-D 定位、MoveIt 2 抓取和建图导航联调，并开展了户外 ACT 抓取实验。
result: 获过程装备全国一等奖、中国机器人及人工智能大赛全国三等奖及第七届“村田杯”创新大赛新锐启航奖。
cover: /media/pepper-project.webp
coverAlt: 辣椒采摘机械臂末端靠近温室辣椒植株进行定位与抓取
cadImage: /media/pepper-cad.webp
fieldImage: /media/pepper-hero.webp
pipeline:
  - 自建数据集 + YOLO 识别
  - RGB-D 深度反投影三维坐标
  - MoveIt 2 / ros2_control 抓取
  - EKF + RTAB-Map 建图与导航
  - 遥操作采集 + ACT 户外采摘
stack:
  - 国家级大创
  - ESP32-S3 PCB
  - FreeRTOS & micro-ROS
  - ROS 2 / MoveIt 2
  - YOLO + RGB-D 3D
  - EKF & RTAB-Map
  - 遥操作 & ACT
repos:
  - label: ESP32 底盘固件
    url: https://github.com/zhuofanyu18-tech/starbot_esp32_motion
  - label: MoveIt 2 感知与抓取
    url: https://github.com/zhuofanyu18-tech/StarArm_MoveIt2
  - label: EKF 与 RTAB-Map 建图
    url: https://github.com/zhuofanyu18-tech/RTAB-MAP_Car
demoHeading: 真机全链路演示剧场（控制 · 导航 · 模仿学习）
demoGroups:
  - kicker: MODULE A // 机械臂底层控制与手眼三维抓取
    description: 验证自研 ros2_control 串口舵机硬件接口、MoveIt 2 轨迹规划以及从视觉三维坐标反投影到实体抓取的完整闭环。
    items:
      - file: /media/pepper/moveit2-control.mp4
        poster: /media/pepper/moveit2-control.webp
        title: MoveIt 2 运动规划与底层控制展示
        badge: MOVEIT 2
        caption: RViz 规划姿态与实体机械臂实时联动，验证 ros2_control 串口舵机驱动与底层关节跟随控制。
      - file: /media/pepper-grasp.mp4
        poster: /media/pepper-grasp.webp
        title: 真机手眼定位抓取演示（三视图同步）
        badge: HAND-EYE 3D
        caption: 实体机械臂、腕部相机与 RViz 同步记录，完成目标识别、TF2 坐标变换、接近夹取与转移放置。
  - kicker: MODULE B // 多传感器融合 SLAM 建图与自主导航
    description: 融合轮式里程计、IMU、二维激光雷达与 RGB-D 深度相机，分别展示室内三维建图与建图导航联动过程。
    items:
      - file: /media/pepper-map.mp4
        poster: /media/pepper-map.webp
        title: EKF + RTAB-Map 室内实时建图展示
        badge: SLAM MAP
        caption: 移动底盘在室内走廊移动，实时观察点云地图、栅格地图与多传感器融合里程计更新。
      - file: /media/pepper/slam-nav.mp4
        poster: /media/pepper/slam-nav.webp
        title: 多传感器建图与自主导航演示
        badge: SLAM + NAV
        caption: 展示移动采摘底盘在建图环境中的目标点自主路径规划与平稳导航执行。
  - kicker: MODULE C // 遥操作数据采集与 ACT 户外模仿学习采摘
    description: 在规则手眼抓取之外，探索主从遥操作示范轨迹采集，并验证基于 ACT 的户外自然光照辣椒采摘策略。
    items:
      - file: /media/pepper/teleop-collect.mp4
        poster: /media/pepper/teleop-collect.webp
        title: 遥操作示范轨迹数据采集
        badge: TELEOP DATA
        caption: 操作员通过主从引导装置操控实体机械臂采集采摘示范轨迹，用于模仿学习策略训练。
      - file: /media/pepper/act-outdoor-grasp.mp4
        poster: /media/pepper/act-outdoor-grasp.webp
        title: ACT 模仿学习户外自主抓取演示
        badge: OUTDOOR ACT
        caption: 室外真实场景下机械臂自主靠近辣椒植株、精准夹取目标辣椒并移向采摘筐张爪放置。
---

## 01 国家级大创定位与工程挑战

本项目为**国家级大学生创新创业训练计划**项目，面向温室与农田采摘场景，需要在有限算力与成本下完成**底层电控、多传感器建图导航、果体/果柄三维定位、机械臂控制与模仿学习抓取**的集成联调。团队中机械结构由队友负责，本人作为**项目负责人**，承担除机械结构外的主要硬件电路、嵌入式固件与上位机 ROS 2 软件开发。

## 02 自建辣椒标注数据集与 RGB-D 三维坐标定位

为解决自然环境下辣椒果体遮挡及采摘剪切点定位难题，自建并标注了区分**果体（`rou`）**与**果柄（`bing`）**的双类别检测数据集，涵盖单果、密集重叠、复杂实验室与自然绿叶背景；部署 YOLO 推理节点并结合 RealSense RGB-D 对齐深度图与相机内参，实时反投影解算目标在相机坐标系下的三维坐标 `cam=(x, y, z)m`，经 TF2 转换至机械臂基坐标系供 MoveIt 2 规划抓取。

<div class="engineering-figures">
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/dataset-1.webp" alt="自建辣椒果体与果柄双类别目标检测标注数据集样图一" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-1 · 自建标注数据集（单果与姿态变化）</strong><span>精准区分辣椒果体（红框）与果柄（紫框），支持后续剪切/夹持点空间估计</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/dataset-2.webp" alt="自建辣椒数据集样图二，涵盖多果密集遮挡与自然植株场景" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-2 · 自建标注数据集（多果遮挡与自然植株）</strong><span>覆盖密集堆叠、复杂背景与户外真实绿叶植株，提升复杂场景泛化能力</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/detect-3d-single.webp" alt="YOLO 果体检测与相机坐标系三维坐标实时输出 cam=(0.017, -0.035, 0.223)m" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-3 · 单果三维定位实测输出</strong><span>实时检测果体中心点并反投影输出相机系三维坐标 cam=(0.017, -0.035, 0.223) m</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/detect-3d-multi.webp" alt="pepper_detector_gpu 多目标果体与果柄同时检测及三维坐标计算界面" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-4 · 多目标果体/果柄联合三维定位</strong><span>pepper_detector_gpu 节点同步识别多颗果体与果柄并实时输出对应三维空间坐标</span></figcaption>
  </figure>
</div>

## 03 底层电控硬件、整机方案与户外实拍

- **底盘 PCB 与固件（`starbot_esp32_motion`）**。我设计了 ESP32-S3 底盘控制板的原理图和 PCB，并编写了四轮调速固件。FreeRTOS 控制任务读取四路霍尔编码器，用实测轮速做 PID 调速，同时计算轮式里程计。通信在独立任务中运行，通过串口 micro-ROS 接入上位机的 ROS 2，订阅 `/cmd_vel` 接收底盘速度指令，发布 `/wheel_odom` 和 `/imu` 供上位机做定位与导航。
- **机械臂规划与底层驱动（`StarArm_MoveIt2`）**：编写基于 1 Mbaud 串口总线舵机的 `ros2_control` 硬件接口（`StarArmHardwareInterface`），接入 MoveIt 2 完成从三维目标坐标到碰撞避让轨迹规划与执行的全流程控制。
- **多传感器融合与建图导航（`RTAB-MAP_Car`）**：以 EKF 融合轮式里程计与 IMU 偏航角，结合二维激光雷达与 RGB-D 接入 RTAB-Map 完成室内建图与自主导航验证。

<div class="engineering-figures three-fig">
  <figure class="body-figure dark-plate">
    <img src="/media/pepper-pcb.webp" alt="ESP32-S3 底盘控制板 PCB 三维渲染图" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-5 · 自研 ESP32-S3 底盘 PCB</strong><span>本人设计四轮底盘控制板，集成电机驱动、编码器接口、IMU 与步进总线</span></figcaption>
  </figure>
  <figure class="body-figure">
    <img src="/media/pepper-cad.webp" alt="辣椒采摘机器人整机 CAD 渲染，展示底盘与双侧机械臂" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-6 · 团队整机 CAD 方案</strong><span>整机双臂移动平台装配方案（机械结构由队友负责，电控软件由本人主导）</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/outdoor-arm.webp" alt="辣椒采摘机械臂在户外自然环境下夹持植株辣椒近景实拍" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-7 · 户外机械臂实景采摘</strong><span>室外真实自然光照条件下实体机械臂靠近并夹持植株辣椒目标</span></figcaption>
  </figure>
</div>

## 04 获奖成果与验证边界

- **主要奖项支撑**：依托本国家级大创原型系统与软硬件联调成果，带队获 **2026 中国大学生机械工程创新创意大赛（过程装备实践与创新赛）全国总决赛一等奖**、**第二十八届中国机器人及人工智能大赛（机器人创新赛）全国总决赛三等奖**，以及企业专项赛 **第七届“村田杯”创新大赛新锐启航奖**。
- **工程边界说明**：手眼定位抓取、MoveIt 2 底层控制、RTAB-Map 建图导航以及户外遥操作/ACT 采摘均已保留实机录屏；2026 年 10 月迭代的新版 ESP32-S3 底盘板及配套固件已完成源码实现，完整装车长时运行测试持续推进中。

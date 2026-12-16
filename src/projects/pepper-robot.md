---
order: 1
code: SYS-02
title: 辣椒采摘机器人（底盘控制与视觉抓取）
enTitle: Pepper Harvesting Robot with Chassis Control and Vision-Guided Grasping
role: 国家级大创负责人
period: 2025.10 – 2026.07
platform: 真机软硬件系统 · Linux / ROS 2 Humble + ESP32-S3
status: 国家级大创 · 真机联调
summary: 我设计了 ESP32-S3 底盘 PCB，用 FreeRTOS 分开运行四轮 PID 调速和串口 micro-ROS 通信。底盘接收上位机速度指令，回传轮式里程计和 IMU 数据。上位机用 YOLO 和 RealSense 深度图定位辣椒，抓取节点读取果体坐标，再用 MoveIt 2 规划机械臂动作，并通过我写的 ros2_control 接口驱动串口舵机。
result: 获过程装备全国一等奖、中国机器人及人工智能大赛全国三等奖及第七届“村田杯”创新大赛新锐启航奖。
cover: /media/pepper-project.webp
coverAlt: 辣椒采摘机械臂末端靠近温室辣椒植株进行定位与抓取
cadImage: /media/pepper-cad.webp
fieldImage: /media/pepper-hero.webp
pipeline:
  - YOLO 检测果体与果柄
  - RealSense 深度反投影
  - TF2 将果体坐标转到机械臂基座
  - MoveIt 2 规划抓放
  - ros2_control 驱动串口舵机
stack:
  - ESP32-S3 PCB
  - 底盘轮速 PID
  - FreeRTOS & micro-ROS
  - MoveIt 2 / ros2_control
  - YOLO / RealSense RGB-D
  - RTAB-Map / Nav2
repos:
  - label: ESP32 底盘固件
    url: https://github.com/zhuofanyu18-tech/starbot_esp32_motion
  - label: MoveIt 2 感知与抓取
    url: https://github.com/zhuofanyu18-tech/StarArm_MoveIt2
  - label: EKF 与 RTAB-Map 建图
    url: https://github.com/zhuofanyu18-tech/RTAB-MAP_Car
demoHeading: 真机演示与抓取实验
demoGroups:
  - kicker: 机械臂控制与视觉抓取
    description: 演示 MoveIt 2 规划如何驱动实体机械臂，以及如何用相机定位结果做抓取测试。
    items:
      - file: /media/pepper/moveit2-control.mp4
        poster: /media/pepper/moveit2-control.webp
        title: MoveIt 2 运动规划与底层控制展示
        badge: MOVEIT 2
        caption: 在 RViz 中规划动作，通过 ros2_control 串口硬件接口让实体机械臂执行。
      - file: /media/pepper-grasp.mp4
        poster: /media/pepper-grasp.webp
        title: 真机手眼定位抓取演示（三视图同步）
        badge: HAND-EYE 3D
        caption: 实体机械臂、腕部相机与 RViz 同步记录，完成目标识别、TF2 坐标变换、接近夹取与转移放置。
  - kicker: 室内建图与导航
    description: 展示接入轮式里程计、IMU、二维激光雷达和 RGB-D 相机后的室内建图与导航测试。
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
        caption: 在已建地图上设置目标点，演示底盘按 Nav2 规划路径移动。
  - kicker: 遥操作和户外 ACT 抓取尝试
    description: 通过遥操作采集示范轨迹，并尝试让 ACT 策略在自然光照下执行抓取。
    items:
      - file: /media/pepper/teleop-collect.mp4
        poster: /media/pepper/teleop-collect.webp
        title: 遥操作示范轨迹数据采集
        badge: TELEOP DATA
        caption: 操作员通过主从引导装置操控实体机械臂采集采摘示范轨迹，用于模仿学习策略训练。
      - file: /media/pepper/act-outdoor-grasp.mp4
        poster: /media/pepper/act-outdoor-grasp.webp
        title: ACT 策略户外抓取片段
        badge: OUTDOOR ACT
        caption: 记录一次室外抓取过程，机械臂接近辣椒、闭合夹爪，再移动到筐边放置。
---

## 01 项目分工

这是一个面向温室采摘的国家级大创项目。机械结构由队友负责。我主要做底盘电控和固件、上位机的辣椒定位与机械臂抓取，也参与室内建图和导航联调。

## 02 自建辣椒标注数据集与 RGB-D 三维坐标定位

我采集并标注了辣椒果体（`rou`）和果柄（`bing`）两类图像。感知节点运行 YOLO，在 RealSense 对齐深度图上取深度，结合相机内参把检测点换算成三维坐标，并分别发布 `/pepper/rou_pose` 和 `/pepper/bing_pose`。抓取节点默认用果体坐标，通过 TF2 转到机械臂基座坐标系，再调用 MoveIt 2 规划接近、夹取和转移放置的动作。

<div class="engineering-figures">
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/dataset-1.webp" alt="自建辣椒果体与果柄双类别目标检测标注数据集样图一" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-1 · 标注样例</strong><span>红框标注辣椒果体，紫框标注果柄。</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/dataset-2.webp" alt="自建辣椒数据集样图二，涵盖多果密集遮挡与自然植株场景" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-2 · 遮挡与自然背景样例</strong><span>数据包含果体相互遮挡和自然绿叶背景。</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/detect-3d-single.webp" alt="YOLO 果体检测与相机坐标系三维坐标实时输出 cam=(0.017, -0.035, 0.223)m" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-3 · 单果三维定位实测输出</strong><span>实时检测果体中心点并反投影输出相机系三维坐标 cam=(0.017, -0.035, 0.223) m</span></figcaption>
  </figure>
  <figure class="body-figure dark-plate">
    <img src="/media/pepper/detect-3d-multi.webp" alt="pepper_detector_gpu 多目标果体与果柄同时检测及三维坐标计算界面" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-4 · 果体与果柄三维定位</strong><span>感知节点显示检测结果和具有有效深度的三维点。</span></figcaption>
  </figure>
</div>

## 03 底盘固件、机械臂接口和室内导航

- **底盘 PCB 与固件（`starbot_esp32_motion`）**。我设计了 ESP32-S3 底盘控制板的原理图和 PCB。固件用 FreeRTOS 将编码器测速、四轮 PID 调速和里程计计算放在控制任务里，串口通信在独立任务中运行。通过 micro-ROS 订阅 `/cmd_vel` 接收上位机速度指令，并发布 `/wheel_odom` 和 `/imu`。
- **机械臂串口接口（`StarArm_MoveIt2`）**。我编写了 `ros2_control` 的 `StarArmHardwareInterface`，把上位机给出的关节目标转换成串口总线舵机指令，并读取舵机位置供控制器使用。
- **室内建图和导航（`RTAB-MAP_Car`）**。用 EKF 融合轮式里程计和 IMU 偏航角，将融合里程计、激光雷达和 RGB-D 图像接入 RTAB-Map。用 Nav2 在已建地图上做目标点导航测试。

<div class="engineering-figures three-fig">
  <figure class="body-figure dark-plate">
    <img src="/media/pepper-pcb.webp" alt="ESP32-S3 底盘控制板 PCB 三维渲染图" loading="lazy" data-lightbox />
    <figcaption><strong>FIG. 02-5 · ESP32-S3 底盘 PCB</strong><span>底盘控制板的 PCB 渲染图，包含电机驱动、编码器和外设接口。</span></figcaption>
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

## 04 原型演示与新版底盘板进度

页面录像记录了原型的机械臂抓取、室内建图导航、遥操作和户外 ACT 抓取尝试。2026 年 10 月迭代的新版 ESP32-S3 底盘固件已通过编译，仍待上板验证和装车调试。

项目获 **2026 中国大学生机械工程创新创意大赛（过程装备实践与创新赛）全国总决赛一等奖**、**第二十八届中国机器人及人工智能大赛（机器人创新赛）全国总决赛三等奖**及**第七届“村田杯”创新大赛新锐启航奖**。

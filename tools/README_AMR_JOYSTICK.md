# Twin USB Joystick (0x20BC:0x5500) AMR Teleop Driver & Virtual Simulator

零外部依赖的 **Twin USB Joystick (`VID 0x20BC / PID 0x5500`)** 跨平台驱动与 AMR 遥控验证方案，覆盖 **macOS 原生开发联调**、**Web 虚拟 AMR 运动仿真看板** 及 **RK3588 (Linux 5.10 aarch64) 控制器 `hidraw` 实车部署**。

## 文件说明
- `tools/twin_usb_joystick_driver.py`：macOS 原生驱动（基于 `ctypes` 直调 `IOKit.framework` `IOHIDManager`，读取 9 字节 Input Report 并支持 4 字节 Output Report）。
- `tools/rk3588_joystick_driver.py`：RK3588 Linux `hidraw` 非阻塞热插拔驱动 + 工业级 AMR 安全状态机 `SafetyTeleopMapper`。
- `tools/joystick_web_monitor.py`：实时按键解析网页 + 60fps 2D 虚拟差速 AMR 运动仿真场（HTTP + SSE，默认端口 `8788`）。

## 已标定的 AMR 按键映射
| 实体键 | HID 编号 | 功能 | 安全逻辑 |
| --- | --- | --- | --- |
| `LB` | `BTN 7` | Deadman 使能键 | 必须长按才允许运动；松开平滑刹停；带防带速误启动检查 |
| `Y` | `BTN 5` | 加速 / 升档 | 点按升档（1 → 4 档） |
| `A` | `BTN 1` | 减速 / 降档 | 点按降档（4 → 1 档，默认 2 档） |
| `B` | `BTN 2` | 急停 E-Stop | 随时一键触发 `ESTOP_LATCHED` 自锁，速度归零 |
| `X` | `BTN 4` | 急停复位 | 摇杆回中 + 持续长按 `1.5s` 解锁，档位重置为 2 档 |
| `START` | `BTN 12` | 模式切换 | 停车状态长按 `1.0s` 切换 `MANUAL / AUTO` |
| 左摇杆 `LY` | Byte 4 | 前进 / 后退 | 非线性曲线映射 + 加减速斜坡限幅 |
| 右摇杆 `RX` | Byte 5 | 左转 / 右转 | 与前进解耦 |
| 十字键 `HAT` | Byte 2 | 低速寸动微调 | 固定 `0.10 m/s`、`0.15 rad/s`（适合对接充电桩/窄通道） |

### 4 档速度梯度
| 档位 | 最大线速度 `max_vx` | 最大角速度 `max_wz` |
| --- | --- | --- |
| 1 档（微调对接） | `0.20 m/s` | `0.30 rad/s` |
| 2 档（默认安全） | `0.50 m/s` | `0.60 rad/s` |
| 3 档（常规巡航） | `0.80 m/s` | `0.90 rad/s` |
| 4 档（高速转场） | `1.20 m/s` | `1.20 rad/s` |

## 快速启动

### 1. macOS 实时按键解析 + 虚拟 AMR 仿真看板
```bash
python3 tools/joystick_web_monitor.py --port 8788
# 浏览器打开 http://127.0.0.1:8788
```

### 2. RK3588 (Linux) 部署与测试
```bash
# 离线自测（验证 9 字节协议与安全状态机）
python3 tools/rk3588_joystick_driver.py --self-test

# 实机监听并输出安全滤波后的速度指令
python3 tools/rk3588_joystick_driver.py --raw --twist
```

推荐在 RK3588 上配置 `/etc/udev/rules.d/99-amr-joystick.rules` 固定节点并过滤多媒体接口：
```udev
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="20bc", ATTRS{idProduct}=="5500", ATTRS{bInterfaceNumber}=="00", MODE="0666", SYMLINK+="amr_joystick_0"
KERNEL=="hidraw*", SUBSYSTEM=="hidraw", ATTRS{idVendor}=="20bc", ATTRS{idProduct}=="5500", ATTRS{bInterfaceNumber}=="01", MODE="0666", SYMLINK+="amr_joystick_1"
```

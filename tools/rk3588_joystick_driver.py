#!/usr/bin/env python3
"""
RK3588 (Linux 5.10 aarch64) Native USB HIDRAW Driver & AMR Teleop Controller
for Twin USB Joystick (VID 0x20BC, PID 0x5500).

Zero external dependencies — runs directly on RK3588's built-in Python 3.10+.

Calibrated AMR Button Mapping (verified on hardware):
  - LB    = BTN 7  : Deadman 使能键 (长按解锁运动，松开即停)
  - Y     = BTN 5  : 加速 / 升档 (1 -> 4 档)
  - A     = BTN 1  : 减速 / 降档 (4 -> 1 档)
  - B     = BTN 2  : 急停 E-Stop (随时一键触发并自锁)
  - X     = BTN 4  : 急停复位 Reset (摇杆回中 + 长按 1.5s 解锁)
  - START = BTN 12 : 手/自动模式切换 (停车长按 1.0s 切换)
  - LS Y  = Byte 4 : 前进 / 后退 (linear_x)
  - RS X  = Byte 5 : 左转 / 右转 (angular_z)
  - HAT   = Byte 2 : 低速寸动微调 (Jog: 0.10 m/s, 0.15 rad/s)

Usage on RK3588:
  python3 rk3588_joystick_driver.py --self-test          # Offline unit test (no hardware needed)
  python3 rk3588_joystick_driver.py --list               # Auto-discover matching /dev/hidraw*
  python3 rk3588_joystick_driver.py --raw --twist        # Live monitor + AMR velocity output
  python3 rk3588_joystick_driver.py --device /dev/amr_joystick_0 --twist
"""

from __future__ import annotations

import argparse
import errno
import glob
import os
import select
import sys
import time
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

VENDOR_ID = 0x20BC   # ShenZhen ShanWan Technology
PRODUCT_ID = 0x5500  # Twin USB Joystick
INPUT_REPORT_SIZE = 9
OUTPUT_REPORT_SIZE = 4

HAT_DIRECTIONS = {
    0: ("N", (0, 1)),
    1: ("NE", (1, 1)),
    2: ("E", (1, 0)),
    3: ("SE", (1, -1)),
    4: ("S", (0, -1)),
    5: ("SW", (-1, -1)),
    6: ("W", (-1, 0)),
    7: ("NW", (-1, 1)),
}


@dataclass(frozen=True)
class AMRButtonMap:
    """Calibrated physical button mapping for Twin USB Joystick."""

    deadman: int = 7       # LB: 长按使能
    speed_up: int = 5      # Y: 点按升档
    speed_down: int = 1    # A: 点按降档
    estop: int = 2         # B: 一键急停自锁
    estop_reset: int = 4   # X: 摇杆回中 + 长按 1.5s 解除急停
    mode_toggle: int = 12  # START: 停车长按 1.0s 切换手/自动

    def labels(self) -> Dict[int, str]:
        return {
            self.speed_down: "A · 减速",
            self.estop: "B · 急停",
            self.estop_reset: "X · 复位",
            self.speed_up: "Y · 加速",
            self.deadman: "LB · 使能",
            self.mode_toggle: "START · 模式",
        }


@dataclass(frozen=True)
class GearSpec:
    level: int
    name: str
    max_vx: float
    max_wz: float


AMR_GEARS: Tuple[GearSpec, ...] = (
    GearSpec(1, "1档 · 微调对接", 0.20, 0.30),
    GearSpec(2, "2档 · 默认安全", 0.50, 0.60),
    GearSpec(3, "3档 · 常规巡航", 0.80, 0.90),
    GearSpec(4, "4档 · 高速转场", 1.20, 1.20),
)


@dataclass(frozen=True)
class GamepadState:
    """Parsed 9-byte HID Input Report (identical protocol to macOS driver)."""

    timestamp: float
    raw: bytes
    buttons_mask: int
    buttons: Tuple[int, ...]
    hat_raw: int
    hat_name: str
    hat_xy: Tuple[int, int]
    lx_raw: int
    ly_raw: int
    rx_raw: int
    ry_raw: int
    lt_raw: int
    rt_raw: int
    lx: float
    ly: float
    rx: float
    ry: float
    lt: float
    rt: float

    def format_line(self, show_raw: bool = False) -> str:
        btns = ",".join(str(b) for b in self.buttons) if self.buttons else "-"
        line = (
            f"LS=({self.lx:+.2f}, {self.ly:+.2f}) "
            f"RS=({self.rx:+.2f}, {self.ry:+.2f}) "
            f"LT={self.lt:.2f} RT={self.rt:.2f} "
            f"HAT={self.hat_name:<6} "
            f"BTN=[{btns}]"
        )
        if show_raw:
            line += f"  RAW={self.raw.hex(' ').upper()}"
        return line


@dataclass(frozen=True)
class TwistCommand:
    """Safe AMR velocity & state output from SafetyTeleopMapper."""

    linear_x: float
    angular_z: float
    active: bool
    fsm_state: str
    reason: str
    gear: int
    gear_name: str
    gear_max_vx: float
    gear_max_wz: float
    estop_latched: bool
    deadman_held: bool
    reset_progress: float
    control_mode: str
    event_notice: Optional[str] = None


@dataclass(frozen=True)
class HidrawDeviceInfo:
    dev_path: str
    hid_id: str
    hid_name: str
    interface_num: str


def _normalize_axis(raw: int, deadzone: float = 0.06, invert: bool = False) -> float:
    val = (raw - 127.5) / 127.5
    if invert:
        val = -val
    if abs(val) < deadzone:
        return 0.0
    sign = 1.0 if val > 0 else -1.0
    scaled = (abs(val) - deadzone) / (1.0 - deadzone)
    return max(-1.0, min(1.0, sign * scaled))


def parse_input_report(
    report: bytes,
    deadzone: float = 0.06,
    invert_y: bool = True,
    timestamp: Optional[float] = None,
) -> GamepadState:
    """Decode a 9-byte Twin USB Joystick HID report (100% shared with macOS driver)."""
    if len(report) < INPUT_REPORT_SIZE:
        raise ValueError(f"Expected >= {INPUT_REPORT_SIZE} bytes, got {len(report)}")

    b0, b1, b2, lx_raw, ly_raw, rx_raw, ry_raw, lt_raw, rt_raw = report[:9]
    buttons_mask = b0 | ((b1 & 0x7F) << 8)
    buttons = tuple(i + 1 for i in range(15) if (buttons_mask & (1 << i)))
    hat_raw = b2 & 0x0F
    hat_name, hat_xy = HAT_DIRECTIONS.get(hat_raw, ("CENTER", (0, 0)))

    return GamepadState(
        timestamp=time.monotonic() if timestamp is None else timestamp,
        raw=bytes(report[:9]),
        buttons_mask=buttons_mask,
        buttons=buttons,
        hat_raw=hat_raw,
        hat_name=hat_name,
        hat_xy=hat_xy,
        lx_raw=lx_raw,
        ly_raw=ly_raw,
        rx_raw=rx_raw,
        ry_raw=ry_raw,
        lt_raw=lt_raw,
        rt_raw=rt_raw,
        lx=_normalize_axis(lx_raw, deadzone=deadzone, invert=False),
        ly=_normalize_axis(ly_raw, deadzone=deadzone, invert=invert_y),
        rx=_normalize_axis(rx_raw, deadzone=deadzone, invert=False),
        ry=_normalize_axis(ry_raw, deadzone=deadzone, invert=invert_y),
        lt=round(lt_raw / 255.0, 4),
        rt=round(rt_raw / 255.0, 4),
    )


def discover_hidraw_devices(
    vendor_id: int = VENDOR_ID,
    product_id: int = PRODUCT_ID,
    gamepad_interfaces_only: bool = True,
) -> List[HidrawDeviceInfo]:
    """
    Scan /sys/class/hidraw/hidraw* on Linux to locate Twin USB Joystick interfaces.
    Filters out Interface 02 (Consumer Control multimedia keys) by default.
    """
    vid_hex = f"{vendor_id:08X}"
    pid_hex = f"{product_id:08X}"
    results: List[HidrawDeviceInfo] = []

    for sys_dir in sorted(glob.glob("/sys/class/hidraw/hidraw*")):
        uevent_path = os.path.join(sys_dir, "device", "uevent")
        if not os.path.isfile(uevent_path):
            continue
        props = {}
        try:
            with open(uevent_path, "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    if "=" in line:
                        k, v = line.strip().split("=", 1)
                        props[k] = v
        except OSError:
            continue

        hid_id = props.get("HID_ID", "").upper()  # Format: 0003:000020BC:00005500
        if f":{vid_hex}:{pid_hex}" not in hid_id:
            continue

        iface_num = ""
        iface_file = os.path.realpath(os.path.join(sys_dir, "device", "..", "bInterfaceNumber"))
        if os.path.isfile(iface_file):
            try:
                with open(iface_file, "r", encoding="utf-8") as f:
                    iface_num = f.read().strip()
            except OSError:
                pass

        if gamepad_interfaces_only and iface_num == "02":
            continue

        dev_name = os.path.basename(sys_dir)
        results.append(
            HidrawDeviceInfo(
                dev_path=f"/dev/{dev_name}",
                hid_id=hid_id,
                hid_name=props.get("HID_NAME", "Twin USB Joystick"),
                interface_num=iface_num or "unknown",
            )
        )

    results.sort(key=lambda d: (d.interface_num, d.dev_path))
    return results


class SafetyTeleopMapper:
    """
    Industrial AMR Teleop Controller & Safety State Machine:
      - 4-gear speed selector (Y=BTN5 up, A=BTN1 down, default Gear 2)
      - Latching E-Stop (B=BTN2 triggers immediately; hold X=BTN4 for 1.5s with sticks centered to reset)
      - Deadman switch (hold LB=BTN7 to enable motion; anti-jump protection requires sticks centered on engage)
      - D-Pad (HAT) fixed low-speed jog mode (0.10 m/s, 0.15 rad/s)
      - Mode toggle (hold START=BTN12 for 1.0s while stopped to toggle MANUAL / AUTO)
      - Watchdog timeout (300ms without packet -> force zero)
      - Non-linear stick curve + accel/decel ramp limiter
    """

    def __init__(
        self,
        button_map: AMRButtonMap = AMRButtonMap(),
        gears: Tuple[GearSpec, ...] = AMR_GEARS,
        default_gear: int = 2,
        jog_vx: float = 0.10,
        jog_wz: float = 0.15,
        accel_vx: float = 0.8,
        decel_vx: float = 1.5,
        accel_wz: float = 1.2,
        decel_wz: float = 2.0,
        watchdog_s: float = 0.30,
        reset_hold_s: float = 1.5,
        mode_hold_s: float = 1.0,
    ) -> None:
        self.button_map = button_map
        self.gears = gears
        self.default_gear_idx = max(0, min(len(gears) - 1, default_gear - 1))
        self.jog_vx = jog_vx
        self.jog_wz = jog_wz
        self.accel_vx = accel_vx
        self.decel_vx = decel_vx
        self.accel_wz = accel_wz
        self.decel_wz = decel_wz
        self.watchdog_s = watchdog_s
        self.reset_hold_s = reset_hold_s
        self.mode_hold_s = mode_hold_s

        self._gear_idx = self.default_gear_idx
        self._estop_latched = False
        self._control_mode = "MANUAL"
        self._cur_vx = 0.0
        self._cur_wz = 0.0
        self._last_update: Optional[float] = None

        # Edge & hold trackers
        self._prev_speed_up = False
        self._prev_speed_down = False
        self._prev_deadman = False
        self._require_center_before_move = False
        self._reset_hold_start: Optional[float] = None
        self._mode_hold_start: Optional[float] = None
        self._mode_toggled_during_hold = False

    @property
    def current_gear(self) -> GearSpec:
        return self.gears[self._gear_idx]

    @staticmethod
    def _shape_curve(x: float) -> float:
        sign = 1.0 if x >= 0 else -1.0
        mag = abs(x)
        return sign * (0.3 * mag + 0.7 * mag * mag)

    @staticmethod
    def _ramp(current: float, target: float, accel: float, decel: float, dt: float) -> float:
        # Use decel when moving toward zero or reversing; accel when speeding up
        moving_away_from_zero = abs(target) > abs(current) and (target * current >= 0)
        rate = accel if moving_away_from_zero else decel
        max_delta = rate * dt
        if target > current + max_delta:
            return current + max_delta
        if target < current - max_delta:
            return current - max_delta
        return target

    @staticmethod
    def _sticks_centered(state: GamepadState) -> bool:
        return (
            state.ly == 0.0
            and state.rx == 0.0
            and state.hat_name == "CENTER"
        )

    def _make_cmd(
        self,
        *,
        active: bool,
        fsm_state: str,
        reason: str,
        deadman_held: bool,
        reset_progress: float = 0.0,
        event_notice: Optional[str] = None,
    ) -> TwistCommand:
        g = self.current_gear
        return TwistCommand(
            linear_x=round(self._cur_vx, 4),
            angular_z=round(self._cur_wz, 4),
            active=active,
            fsm_state=fsm_state,
            reason=reason,
            gear=g.level,
            gear_name=g.name,
            gear_max_vx=g.max_vx,
            gear_max_wz=g.max_wz,
            estop_latched=self._estop_latched,
            deadman_held=deadman_held,
            reset_progress=round(max(0.0, min(1.0, reset_progress)), 3),
            control_mode=self._control_mode,
            event_notice=event_notice,
        )

    def compute(
        self, state: Optional[GamepadState], now: Optional[float] = None
    ) -> TwistCommand:
        now = time.monotonic() if now is None else now
        if self._last_update is None:
            dt = 0.02
        else:
            dt = max(0.001, min(0.2, now - self._last_update))
        self._last_update = now

        # 1. Disconnected / Watchdog timeout
        if state is None:
            self._cur_vx = 0.0
            self._cur_wz = 0.0
            self._gear_idx = self.default_gear_idx
            self._reset_hold_start = None
            self._prev_deadman = False
            return self._make_cmd(
                active=False,
                fsm_state="DISCONNECTED",
                reason="手柄未连接",
                deadman_held=False,
            )

        if (now - state.timestamp) > self.watchdog_s:
            self._cur_vx = 0.0
            self._cur_wz = 0.0
            self._gear_idx = self.default_gear_idx
            self._reset_hold_start = None
            self._prev_deadman = False
            return self._make_cmd(
                active=False,
                fsm_state="WATCHDOG_TIMEOUT",
                reason=f"通信超时 (>{int(self.watchdog_s * 1000)}ms)",
                deadman_held=False,
            )

        bm = self.button_map
        btns = set(state.buttons)
        deadman_held = bm.deadman in btns
        estop_pressed = bm.estop in btns
        reset_pressed = bm.estop_reset in btns
        speed_up_pressed = bm.speed_up in btns
        speed_down_pressed = bm.speed_down in btns
        mode_pressed = bm.mode_toggle in btns
        notice: Optional[str] = None

        # 2. Highest priority: Latching E-Stop (B = BTN 2)
        if estop_pressed:
            if not self._estop_latched:
                notice = f"触发急停自锁 (B / BTN {bm.estop})"
            self._estop_latched = True
            self._cur_vx = 0.0
            self._cur_wz = 0.0
            self._reset_hold_start = None

        if self._estop_latched:
            self._cur_vx = 0.0
            self._cur_wz = 0.0
            self._prev_deadman = deadman_held
            self._prev_speed_up = speed_up_pressed
            self._prev_speed_down = speed_down_pressed

            reset_progress = 0.0
            if not estop_pressed and reset_pressed and self._sticks_centered(state):
                if self._reset_hold_start is None:
                    self._reset_hold_start = now
                elapsed = now - self._reset_hold_start
                reset_progress = min(1.0, elapsed / self.reset_hold_s)
                if elapsed >= self.reset_hold_s:
                    self._estop_latched = False
                    self._gear_idx = self.default_gear_idx
                    self._reset_hold_start = None
                    notice = f"急停已解除，档位重置为 {self.current_gear.level} 档"
                    return self._make_cmd(
                        active=False,
                        fsm_state="IDLE",
                        reason="急停已复位，待命",
                        deadman_held=deadman_held,
                        reset_progress=1.0,
                        event_notice=notice,
                    )
            else:
                self._reset_hold_start = None

            reason = (
                f"长按 X(BTN {bm.estop_reset}) 解除急停 ({int(reset_progress * 100)}%)"
                if reset_progress > 0
                else f"急停自锁中 · 摇杆回中并长按 X(BTN {bm.estop_reset}) 1.5s 复位"
            )
            return self._make_cmd(
                active=False,
                fsm_state="ESTOP_LATCHED",
                reason=reason,
                deadman_held=deadman_held,
                reset_progress=reset_progress,
                event_notice=notice,
            )

        # 3. Gear shifting (rising-edge on Y=BTN 5 and A=BTN 1)
        if speed_up_pressed and not self._prev_speed_up:
            if self._gear_idx < len(self.gears) - 1:
                self._gear_idx += 1
                notice = f"升档 -> {self.current_gear.name} ({self.current_gear.max_vx:.2f} m/s)"
            else:
                notice = f"已是最高档 ({self.current_gear.level} 档)"
        elif speed_down_pressed and not self._prev_speed_down:
            if self._gear_idx > 0:
                self._gear_idx -= 1
                notice = f"降档 -> {self.current_gear.name} ({self.current_gear.max_vx:.2f} m/s)"
            else:
                notice = f"已是最低档 ({self.current_gear.level} 档)"
        self._prev_speed_up = speed_up_pressed
        self._prev_speed_down = speed_down_pressed

        # 4. Mode toggle (START = BTN 12 held 1.0s while stopped)
        if mode_pressed and not deadman_held and self._cur_vx == 0.0 and self._cur_wz == 0.0:
            if self._mode_hold_start is None:
                self._mode_hold_start = now
                self._mode_toggled_during_hold = False
            elif not self._mode_toggled_during_hold and (now - self._mode_hold_start) >= self.mode_hold_s:
                self._control_mode = "AUTO" if self._control_mode == "MANUAL" else "MANUAL"
                self._mode_toggled_during_hold = True
                notice = f"模式切换 -> {self._control_mode}"
        else:
            self._mode_hold_start = None
            self._mode_toggled_during_hold = False

        # 5. Deadman switch (LB = BTN 7) & Anti-jump check
        if deadman_held and not self._prev_deadman:
            # Engaged deadman: require sticks to be centered first if pushed early
            self._require_center_before_move = not self._sticks_centered(state)
        self._prev_deadman = deadman_held

        if not deadman_held:
            self._require_center_before_move = False
            # Smooth fast stop on deadman release
            self._cur_vx = self._ramp(self._cur_vx, 0.0, self.accel_vx, self.decel_vx, dt)
            self._cur_wz = self._ramp(self._cur_wz, 0.0, self.accel_wz, self.decel_wz, dt)
            if abs(self._cur_vx) < 1e-3:
                self._cur_vx = 0.0
            if abs(self._cur_wz) < 1e-3:
                self._cur_wz = 0.0
            return self._make_cmd(
                active=False,
                fsm_state="IDLE",
                reason=f"待命 · 按住 LB(BTN {bm.deadman}) 解锁运动",
                deadman_held=False,
                event_notice=notice,
            )

        if self._require_center_before_move:
            if self._sticks_centered(state):
                self._require_center_before_move = False
            else:
                self._cur_vx = 0.0
                self._cur_wz = 0.0
                return self._make_cmd(
                    active=False,
                    fsm_state="WAIT_CENTER",
                    reason="防误启动 · 请先将摇杆/十字键回中",
                    deadman_held=True,
                    event_notice=notice,
                )

        # 6. Active Motion: D-Pad Jog OR Split-Stick (LY forward/back, RX left/right)
        g = self.current_gear
        if state.hat_name != "CENTER":
            hx, hy = state.hat_xy
            target_vx = hy * self.jog_vx
            target_wz = -hx * self.jog_wz
            fsm_state = "JOG_ACTIVE"
            reason = f"十字键寸动 ({state.hat_name})"
        else:
            target_vx = self._shape_curve(state.ly) * g.max_vx
            target_wz = -self._shape_curve(state.rx) * g.max_wz
            fsm_state = "MANUAL_ACTIVE"
            reason = f"遥控运行中 · {g.name}"

        self._cur_vx = self._ramp(self._cur_vx, target_vx, self.accel_vx, self.decel_vx, dt)
        self._cur_wz = self._ramp(self._cur_wz, target_wz, self.accel_wz, self.decel_wz, dt)

        return self._make_cmd(
            active=True,
            fsm_state=fsm_state,
            reason=reason,
            deadman_held=True,
            event_notice=notice,
        )


class LinuxHidrawJoystickDriver:
    """Non-blocking Linux /dev/hidraw* driver with automatic hot-plug reconnection."""

    def __init__(
        self,
        device_path: Optional[str] = None,
        deadzone: float = 0.06,
        invert_y: bool = True,
    ) -> None:
        self.device_path = device_path
        self.deadzone = deadzone
        self.invert_y = invert_y

        self._fd: Optional[int] = None
        self._active_path: Optional[str] = None
        self._latest_state: Optional[GamepadState] = None
        self._packet_count = 0

    @property
    def is_connected(self) -> bool:
        return self._fd is not None

    @property
    def active_path(self) -> Optional[str]:
        return self._active_path

    @property
    def latest_state(self) -> Optional[GamepadState]:
        return self._latest_state

    def try_open(self) -> bool:
        if self._fd is not None:
            return True

        target = self.device_path
        if not target:
            found = discover_hidraw_devices()
            if not found:
                return False
            target = found[0].dev_path

        if not os.path.exists(target):
            return False

        try:
            try:
                fd = os.open(target, os.O_RDWR | os.O_NONBLOCK)
            except PermissionError:
                fd = os.open(target, os.O_RDONLY | os.O_NONBLOCK)
            self._fd = fd
            self._active_path = target
            return True
        except OSError:
            return False

    def close(self) -> None:
        if self._fd is not None:
            try:
                os.close(self._fd)
            except OSError:
                pass
            self._fd = None
            self._active_path = None
            self._latest_state = None

    def poll_once(self, timeout_ms: int = 50) -> Optional[GamepadState]:
        if self._fd is None:
            return None

        poller = select.poll()
        poller.register(self._fd, select.POLLIN | select.POLLERR | select.POLLHUP)
        events = poller.poll(timeout_ms)
        if not events:
            return None

        _, flag = events[0]
        if flag & (select.POLLERR | select.POLLHUP | select.POLLNVAL):
            self.close()
            return None

        try:
            last_data: Optional[bytes] = None
            while True:
                try:
                    chunk = os.read(self._fd, 64)
                    if not chunk:
                        break
                    if len(chunk) >= INPUT_REPORT_SIZE:
                        last_data = chunk[:INPUT_REPORT_SIZE]
                except BlockingIOError:
                    break
                except OSError as exc:
                    if exc.errno in (errno.EAGAIN, errno.EWOULDBLOCK):
                        break
                    self.close()
                    return None

            if last_data is None:
                return None

            self._packet_count += 1
            self._latest_state = parse_input_report(
                last_data, deadzone=self.deadzone, invert_y=self.invert_y
            )
            return self._latest_state
        except OSError:
            self.close()
            return None

    def send_output_report(self, payload: bytes) -> None:
        if self._fd is None:
            raise RuntimeError("Device not connected")
        if len(payload) != OUTPUT_REPORT_SIZE:
            raise ValueError(f"Output report must be {OUTPUT_REPORT_SIZE} bytes")
        os.write(self._fd, b"\x00" + payload)


def _make_raw_packet(
    buttons: Tuple[int, ...] = (),
    hat: int = 0x0F,
    lx: int = 0x80,
    ly: int = 0x80,
    rx: int = 0x80,
    ry: int = 0x80,
    lt: int = 0x00,
    rt: int = 0x00,
) -> bytes:
    mask = 0
    for b in buttons:
        mask |= 1 << (b - 1)
    return bytes([mask & 0xFF, (mask >> 8) & 0x7F, hat & 0x0F, lx, ly, rx, ry, lt, rt])


def run_self_test() -> int:
    """Offline verification of 9-byte protocol + calibrated AMR button map & safety FSM."""
    safety = SafetyTeleopMapper()  # Uses calibrated LB=7, Y=5, A=1, B=2, X=4, START=12

    # 1. Idle without deadman -> IDLE, Gear 2
    idle = parse_input_report(_make_raw_packet(), timestamp=10.0)
    cmd = safety.compute(idle, now=10.02)
    assert cmd.fsm_state == "IDLE" and cmd.gear == 2 and cmd.linear_x == 0.0

    # 2. Press Y (BTN 5) -> Gear 3; press A (BTN 1) -> back to Gear 2
    y_pkt = parse_input_report(_make_raw_packet(buttons=(5,)), timestamp=10.10)
    cmd = safety.compute(y_pkt, now=10.12)
    assert cmd.gear == 3 and "升档" in (cmd.event_notice or "")
    a_pkt = parse_input_report(_make_raw_packet(buttons=(1,)), timestamp=10.20)
    cmd = safety.compute(a_pkt, now=10.22)
    assert cmd.gear == 2 and "降档" in (cmd.event_notice or "")

    # 3. Engage LB (BTN 7) centered, then push LS forward + RS right -> MANUAL_ACTIVE
    lb_idle = parse_input_report(_make_raw_packet(buttons=(7,)), timestamp=10.30)
    safety.compute(lb_idle, now=10.32)
    lb_move = parse_input_report(_make_raw_packet(buttons=(7,), ly=0x00, rx=0xFF), timestamp=10.40)
    cmd = safety.compute(lb_move, now=10.42)
    assert cmd.active and cmd.fsm_state == "MANUAL_ACTIVE" and cmd.linear_x > 0 and cmd.angular_z < 0

    # 4. D-Pad Jog (LB + HAT N)
    lb_jog = parse_input_report(_make_raw_packet(buttons=(7,), hat=0), timestamp=10.50)
    cmd = safety.compute(lb_jog, now=10.52)
    assert cmd.active and cmd.fsm_state == "JOG_ACTIVE"

    # 5. E-Stop (B = BTN 2) -> ESTOP_LATCHED even after releasing B
    b_pkt = parse_input_report(_make_raw_packet(buttons=(2, 7), ly=0x00), timestamp=10.60)
    cmd = safety.compute(b_pkt, now=10.62)
    assert cmd.fsm_state == "ESTOP_LATCHED" and cmd.estop_latched and cmd.linear_x == 0.0
    after_b = parse_input_report(_make_raw_packet(buttons=(7,), ly=0x00), timestamp=10.70)
    cmd = safety.compute(after_b, now=10.72)
    assert cmd.fsm_state == "ESTOP_LATCHED" and cmd.linear_x == 0.0

    # 6. Hold X (BTN 4) for 1.5s with sticks centered -> unlocks back to IDLE
    x_start = parse_input_report(_make_raw_packet(buttons=(4,)), timestamp=11.00)
    cmd = safety.compute(x_start, now=11.00)
    assert cmd.estop_latched
    x_mid = parse_input_report(_make_raw_packet(buttons=(4,)), timestamp=11.80)
    cmd = safety.compute(x_mid, now=11.80)
    assert cmd.estop_latched and 0.4 < cmd.reset_progress < 0.7
    x_done = parse_input_report(_make_raw_packet(buttons=(4,)), timestamp=12.60)
    cmd = safety.compute(x_done, now=12.60)
    assert not cmd.estop_latched and cmd.fsm_state == "IDLE" and cmd.gear == 2

    # 7. Watchdog timeout (> 0.3s)
    cmd_wd = safety.compute(x_done, now=13.50)
    assert cmd_wd.fsm_state == "WATCHDOG_TIMEOUT" and cmd_wd.linear_x == 0.0

    print("[SELF-TEST PASS] Calibrated AMR Teleop (LB=7, Y=5, A=1, B=2, X=4, START=12) verified.")
    return 0


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="RK3588 Linux HIDRAW Twin USB Joystick AMR Driver")
    parser.add_argument("--self-test", action="store_true", help="Run offline protocol & safety self-test")
    parser.add_argument("--list", action="store_true", help="List detected /dev/hidraw* interfaces")
    parser.add_argument("--device", default=None, help="Explicit hidraw path (e.g. /dev/amr_joystick_0)")
    parser.add_argument("--deadzone", type=float, default=0.06, help="Stick deadzone (default: 0.06)")
    parser.add_argument("--raw", action="store_true", help="Show raw 9-byte hex report")
    parser.add_argument("--twist", action="store_true", help="Show safe AMR (linear_x, angular_z) output")
    args = parser.parse_args(argv)

    if args.self_test:
        return run_self_test()

    if args.list:
        devs = discover_hidraw_devices()
        if not devs:
            print("未检测到 Twin USB Joystick (20bc:5500) 对应的 /dev/hidraw* 设备。")
            return 1
        for d in devs:
            print(f"{d.dev_path}  iface={d.interface_num}  id={d.hid_id}  name={d.hid_name}")
        return 0

    drv = LinuxHidrawJoystickDriver(device_path=args.device, deadzone=args.deadzone)
    safety = SafetyTeleopMapper()
    last_summary: Optional[Tuple] = None

    print("RK3588 AMR 手柄驱动已启动 (LB=7使能, Y=5加速, A=1减速, B=2急停, X=4复位, START=12模式)...", flush=True)
    try:
        while True:
            if not drv.is_connected:
                if drv.try_open():
                    print(f"[CONNECTED] 已打开 {drv.active_path}", flush=True)
                else:
                    time.sleep(0.5)
                    continue

            state = drv.poll_once(timeout_ms=50)
            cmd = safety.compute(drv.latest_state)
            summary = (state.raw if state else None, cmd.fsm_state, cmd.gear, cmd.linear_x, cmd.angular_z)
            if state is not None and summary != last_summary:
                last_summary = summary
                line = state.format_line(show_raw=args.raw)
                if args.twist:
                    line += (
                        f"  AMR=[{cmd.fsm_state} G{cmd.gear} {cmd.control_mode} "
                        f"vx={cmd.linear_x:+.2f} wz={cmd.angular_z:+.2f}]"
                    )
                    if cmd.event_notice:
                        line += f"  << {cmd.event_notice}"
                print(line, flush=True)
    except KeyboardInterrupt:
        pass
    finally:
        drv.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

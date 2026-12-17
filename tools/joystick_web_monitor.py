#!/usr/bin/env python3
"""
Real-time Web Monitor & AMR Teleop HUD for Twin USB Joystick (0x20BC:0x5500) on macOS.

Zero external dependencies:
- Uses tools/twin_usb_joystick_driver.py (macOS IOKit IOHIDManager)
- Uses tools/rk3588_joystick_driver.py (SafetyTeleopMapper with calibrated AMR button map)
- Serves a single-page interactive HTML dashboard over HTTP + Server-Sent Events (SSE)

Calibrated AMR Button Map:
  LB = BTN 7 (Deadman), Y = BTN 5 (Speed Up), A = BTN 1 (Speed Down),
  B = BTN 2 (E-Stop Latch), X = BTN 4 (E-Stop Reset 1.5s), START = BTN 12 (Mode Toggle)

Usage:
    python3 tools/joystick_web_monitor.py --port 8788
"""

from __future__ import annotations

import argparse
import json
import os
import queue
import sys
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Dict, List

_THIS_DIR = os.path.dirname(os.path.abspath(__file__))
if _THIS_DIR not in sys.path:
    sys.path.insert(0, _THIS_DIR)

from rk3588_joystick_driver import (  # noqa: E402
    AMR_GEARS,
    AMRButtonMap,
    GamepadState as RKGamepadState,
    SafetyTeleopMapper,
    TwistCommand,
)
from twin_usb_joystick_driver import GamepadState, TwinUSBJoystickDriver  # noqa: E402


HTML_PAGE = r"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AMR 遥控器实时解析器 · Twin USB Joystick</title>
  <style>
    :root {
      --bg: #0b0f17;
      --panel: #131a26;
      --panel-2: #192233;
      --border: #263248;
      --text: #e6edf7;
      --muted: #8b9bb4;
      --accent: #38bdf8;
      --accent-glow: rgba(56, 189, 248, 0.35);
      --green: #22c55e;
      --amber: #f59e0b;
      --rose: #f43f5e;
      --purple: #a855f7;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Segoe UI", sans-serif;
      background: radial-gradient(circle at top right, #162238 0%, var(--bg) 55%);
      color: var(--text);
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      max-width: 1260px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px 20px;
    }
    .title-group h1 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: 0.2px;
    }
    .title-group .sub {
      margin-top: 4px;
      font-size: 12px;
      color: var(--muted);
      font-family: var(--mono);
    }
    .status-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      font-size: 12px;
      font-family: var(--mono);
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--rose);
      box-shadow: 0 0 8px var(--rose);
    }
    .dot.ok {
      background: var(--green);
      box-shadow: 0 0 8px var(--green);
    }
    .pad-tabs {
      display: inline-flex;
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 3px;
      gap: 4px;
    }
    .pad-tab {
      border: none;
      background: transparent;
      color: var(--muted);
      padding: 6px 12px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .pad-tab.active {
      background: var(--accent);
      color: #06131f;
    }

    /* AMR Safety Teleop HUD */
    .amr-hud {
      background: linear-gradient(135deg, rgba(19, 26, 38, 0.98), rgba(25, 34, 51, 0.95));
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px 20px;
      display: grid;
      grid-template-columns: 1.4fr 1.1fr 1fr;
      gap: 16px;
      align-items: center;
      transition: border-color 0.15s, box-shadow 0.15s;
    }
    .amr-hud.estop {
      border-color: var(--rose);
      background: linear-gradient(135deg, rgba(244, 63, 94, 0.18), rgba(19, 26, 38, 0.96));
      box-shadow: 0 0 24px rgba(244, 63, 94, 0.25);
    }
    .amr-hud.active {
      border-color: var(--green);
      box-shadow: 0 0 20px rgba(34, 197, 94, 0.18);
    }
    @media (max-width: 960px) {
      .amr-hud { grid-template-columns: 1fr; }
    }
    .fsm-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 10px;
      font-family: var(--mono);
      font-size: 15px;
      font-weight: 800;
      background: var(--panel-2);
      border: 1px solid var(--border);
    }
    .fsm-badge.IDLE { color: var(--accent); border-color: rgba(56, 189, 248, 0.45); }
    .fsm-badge.MANUAL_ACTIVE, .fsm-badge.JOG_ACTIVE {
      background: rgba(34, 197, 94, 0.2);
      color: #4ade80;
      border-color: var(--green);
    }
    .fsm-badge.WAIT_CENTER {
      background: rgba(245, 158, 11, 0.2);
      color: #fbbf24;
      border-color: var(--amber);
    }
    .fsm-badge.ESTOP_LATCHED, .fsm-badge.WATCHDOG_TIMEOUT, .fsm-badge.DISCONNECTED {
      background: rgba(244, 63, 94, 0.22);
      color: #fb7185;
      border-color: var(--rose);
    }
    .fsm-reason {
      margin-top: 8px;
      font-size: 13px;
      color: var(--text);
    }
    .reset-bar-wrap {
      margin-top: 8px;
      display: none;
    }
    .reset-bar-wrap.show { display: block; }
    .reset-bar-bg {
      height: 8px;
      border-radius: 999px;
      background: #0b0f17;
      border: 1px solid var(--border);
      overflow: hidden;
    }
    .reset-bar-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--amber), var(--green));
      transition: width 0.05s linear;
    }

    .gear-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-top: 6px;
    }
    .gear-cell {
      background: #0d131f;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 6px;
      text-align: center;
      font-family: var(--mono);
    }
    .gear-cell .gl { font-size: 13px; font-weight: 800; color: var(--muted); }
    .gear-cell .gv { font-size: 10px; color: var(--muted); margin-top: 2px; }
    .gear-cell.active {
      background: rgba(56, 189, 248, 0.18);
      border-color: var(--accent);
      box-shadow: 0 0 12px var(--accent-glow);
    }
    .gear-cell.active .gl { color: #fff; }
    .gear-cell.active .gv { color: var(--accent); }

    .vel-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .metric-box {
      background: rgba(11, 15, 23, 0.72);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      font-family: var(--mono);
    }
    .metric-box .k { color: var(--muted); font-size: 11px; }
    .metric-box .v { font-size: 20px; font-weight: 800; margin-top: 3px; color: var(--accent); }
    .metric-box .u { font-size: 11px; color: var(--muted); font-weight: 400; }

    /* Virtual AMR Arena */
    .sim-card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sim-canvas-wrap {
      position: relative;
      width: 100%;
      height: 310px;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid var(--border);
      background: #070b12;
    }
    #amr-canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
    .sim-hud-overlay {
      position: absolute;
      left: 12px;
      bottom: 10px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      pointer-events: none;
      font-family: var(--mono);
      font-size: 11px;
    }
    .sim-chip {
      background: rgba(11, 15, 23, 0.82);
      border: 1px solid rgba(38, 50, 72, 0.9);
      padding: 4px 9px;
      border-radius: 7px;
      color: var(--text);
    }
    .sim-chip span { color: var(--accent); font-weight: 700; }

    /* Highlight Banner */
    .hero-banner {
      background: rgba(19, 26, 38, 0.85);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px 18px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .hero-active {
      font-family: var(--mono);
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      min-height: 30px;
    }
    .active-tag {
      background: var(--accent);
      color: #06131f;
      padding: 4px 11px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 800;
      box-shadow: 0 0 14px var(--accent-glow);
    }
    .active-tag.estop-tag { background: var(--rose); color: #fff; box-shadow: 0 0 14px rgba(244, 63, 94, 0.45); }
    .active-tag.hat { background: var(--amber); color: #1f1302; }
    .active-tag.idle {
      background: var(--panel-2);
      color: var(--muted);
      font-size: 13px;
      font-weight: 500;
      box-shadow: none;
      border: 1px dashed var(--border);
    }

    /* Main Grid */
    .grid {
      display: grid;
      grid-template-columns: 1.15fr 1fr;
      gap: 14px;
    }
    @media (max-width: 960px) {
      .grid { grid-template-columns: 1fr; }
    }
    .card {
      background: var(--panel);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 700;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }

    /* Buttons Grid */
    .btn-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 9px;
    }
    .joy-btn {
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 6px;
      text-align: center;
      transition: transform 0.06s, background 0.06s, box-shadow 0.06s;
      user-select: none;
    }
    .joy-btn.mapped { border-color: rgba(56, 189, 248, 0.45); }
    .joy-btn.mapped-estop { border-color: rgba(244, 63, 94, 0.55); }
    .joy-btn .num { font-family: var(--mono); font-size: 14px; font-weight: 800; }
    .joy-btn .role { font-size: 11px; color: var(--accent); font-weight: 600; margin-top: 2px; min-height: 15px; }
    .joy-btn.mapped-estop .role { color: #fb7185; }
    .joy-btn .bit { font-family: var(--mono); font-size: 9px; color: var(--muted); margin-top: 2px; }
    .joy-btn.pressed {
      background: var(--accent);
      color: #06131f;
      border-color: #7dd3fc;
      transform: scale(0.95);
      box-shadow: 0 0 18px var(--accent-glow);
    }
    .joy-btn.pressed.mapped-estop {
      background: var(--rose);
      color: #fff;
      border-color: #fda4af;
      box-shadow: 0 0 18px rgba(244, 63, 94, 0.55);
    }
    .joy-btn.pressed .role, .joy-btn.pressed .bit { color: inherit; opacity: 0.9; }

    /* Sticks & Hat */
    .axes-row {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 12px;
      align-items: center;
    }
    @media (max-width: 640px) {
      .axes-row { grid-template-columns: 1fr; }
    }
    .stick-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 12px;
    }
    .stick-title { font-size: 12px; font-weight: 600; color: var(--muted); }
    .radar {
      position: relative;
      width: 124px;
      height: 124px;
      border-radius: 50%;
      background: radial-gradient(circle, #0e1624 0%, #090d14 100%);
      border: 1px solid #2e3d59;
    }
    .radar::before, .radar::after { content: ""; position: absolute; background: rgba(139, 155, 180, 0.18); }
    .radar::before { left: 50%; top: 0; width: 1px; height: 100%; }
    .radar::after { top: 50%; left: 0; height: 1px; width: 100%; }
    .radar-dot {
      position: absolute;
      width: 15px;
      height: 15px;
      border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 0 12px var(--accent);
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      transition: left 0.03s linear, top 0.03s linear;
    }
    .stick-readout { font-family: var(--mono); font-size: 11px; color: var(--text); text-align: center; line-height: 1.45; }

    .hat-grid {
      display: grid;
      grid-template-columns: repeat(3, 36px);
      grid-template-rows: repeat(3, 36px);
      gap: 5px;
    }
    .hat-cell {
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      background: #0d131f;
      border: 1px solid var(--border);
      font-family: var(--mono);
      font-size: 11px;
      color: var(--muted);
      font-weight: 700;
    }
    .hat-cell.active {
      background: var(--amber);
      color: #1f1302;
      border-color: #fcd34d;
      box-shadow: 0 0 12px rgba(245, 158, 11, 0.45);
    }

    /* Raw Bytes */
    .raw-bytes { display: grid; grid-template-columns: repeat(9, 1fr); gap: 6px; }
    .byte-cell {
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 4px;
      text-align: center;
      font-family: var(--mono);
    }
    .byte-cell.changed { border-color: var(--accent); background: rgba(56, 189, 248, 0.16); }
    .byte-cell .idx { font-size: 10px; color: var(--muted); }
    .byte-cell .hex { font-size: 14px; font-weight: 800; margin: 2px 0; }
    .byte-cell .desc { font-size: 9px; color: var(--muted); }

    /* Event Log */
    .log-controls { display: flex; gap: 8px; }
    .small-btn {
      background: var(--panel-2);
      border: 1px solid var(--border);
      color: var(--text);
      border-radius: 8px;
      padding: 4px 10px;
      font-size: 12px;
      cursor: pointer;
    }
    .small-btn:hover { border-color: var(--accent); }
    .log-list {
      background: #090d14;
      border: 1px solid var(--border);
      border-radius: 10px;
      height: 360px;
      overflow-y: auto;
      padding: 10px;
      font-family: var(--mono);
      font-size: 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .log-item {
      display: grid;
      grid-template-columns: 74px 50px 1fr auto;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 6px;
      background: rgba(25, 34, 51, 0.55);
      border-left: 3px solid var(--accent);
      align-items: center;
    }
    .log-item.release { border-left-color: #475569; opacity: 0.78; }
    .log-item.hat { border-left-color: var(--amber); }
    .log-item.axis { border-left-color: var(--green); }
    .log-item.notice { border-left-color: var(--rose); background: rgba(244, 63, 94, 0.14); }
    .log-time { color: var(--muted); }
    .log-pad { color: var(--accent); font-weight: 700; }
    .log-msg { color: var(--text); }
    .log-raw { color: var(--muted); font-size: 11px; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="title-group">
        <h1>AMR 遥控器实时解析器 · Twin USB Joystick</h1>
        <div class="sub" id="device-meta">VID 0x20BC · PID 0x5500 · LB=BTN7 · Y=BTN5 · A=BTN1 · B=BTN2 · X=BTN4 · START=BTN12</div>
      </div>
      <div class="status-bar">
        <div class="pad-tabs" id="pad-tabs">
          <button class="pad-tab active" data-pad="0">Pad 0</button>
          <button class="pad-tab" data-pad="1">Pad 1</button>
        </div>
        <div class="pill">模式: <strong id="mode-val" style="color:var(--accent);">MANUAL</strong></div>
        <div class="pill"><span class="dot" id="conn-dot"></span><span id="conn-text">连接中...</span></div>
        <div class="pill">报文: <span id="pkt-count">0</span></div>
      </div>
    </header>

    <!-- AMR Teleop Safety HUD -->
    <section class="amr-hud" id="amr-hud">
      <div>
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <span class="fsm-badge IDLE" id="fsm-badge">IDLE</span>
          <span class="pill" id="deadman-pill">LB 使能: 未按下</span>
        </div>
        <div class="fsm-reason" id="fsm-reason">待命 · 按住 LB(BTN 7) 解锁运动，按 B(BTN 2) 急停</div>
        <div class="reset-bar-wrap" id="reset-bar-wrap">
          <div style="font-size:11px; color:var(--amber); margin-bottom:4px;">长按 X(BTN 4) 复位急停进度</div>
          <div class="reset-bar-bg"><div class="reset-bar-fill" id="reset-bar-fill"></div></div>
        </div>
      </div>

      <div>
        <div style="font-size:11px; color:var(--muted); font-family:var(--mono);">速度档位 · Y(BTN 5) 加速 / A(BTN 1) 减速</div>
        <div class="gear-strip" id="gear-strip">
          <div class="gear-cell" data-gear="1"><div class="gl">1 档</div><div class="gv">0.20 m/s</div></div>
          <div class="gear-cell active" data-gear="2"><div class="gl">2 档</div><div class="gv">0.50 m/s</div></div>
          <div class="gear-cell" data-gear="3"><div class="gl">3 档</div><div class="gv">0.80 m/s</div></div>
          <div class="gear-cell" data-gear="4"><div class="gl">4 档</div><div class="gv">1.20 m/s</div></div>
        </div>
      </div>

      <div class="vel-grid">
        <div class="metric-box">
          <div class="k">安全线速度 linear_x</div>
          <div class="v"><span id="twist-vx">+0.00</span> <span class="u">m/s</span></div>
        </div>
        <div class="metric-box">
          <div class="k">安全角速度 angular_z</div>
          <div class="v"><span id="twist-wz">+0.00</span> <span class="u">rad/s</span></div>
        </div>
      </div>
    </section>

    <!-- Virtual AMR Simulator Arena -->
    <section class="sim-card">
      <div class="card-header">
        <span>虚拟 AMR 运动仿真场 (10m × 6m · 差速底盘实时联动)</span>
        <div class="log-controls">
          <button class="small-btn" id="btn-sim-trail">清除轨迹</button>
          <button class="small-btn" id="btn-sim-reset">重置位置</button>
        </div>
      </div>
      <div class="sim-canvas-wrap">
        <canvas id="amr-canvas"></canvas>
        <div class="sim-hud-overlay">
          <div class="sim-chip">X: <span id="sim-x">+0.00</span> m</div>
          <div class="sim-chip">Y: <span id="sim-y">+0.00</span> m</div>
          <div class="sim-chip">航向 θ: <span id="sim-th">+0.0</span>°</div>
          <div class="sim-chip">里程: <span id="sim-odom">0.00</span> m</div>
        </div>
      </div>
    </section>

    <section class="hero-banner">
      <div class="hero-active" id="hero-active">
        <span class="active-tag idle">等待按键或摇杆输入...</span>
      </div>
      <div style="font-family:var(--mono); font-size:12px; color:var(--muted);">
        LS上下=前进/后退 · RS左右=左转/右转 · HAT=低速寸动
      </div>
    </section>

    <div class="grid">
      <div style="display:flex; flex-direction:column; gap:14px;">
        <section class="card">
          <div class="card-header">
            <span>数字按键 (已标定 AMR 语义)</span>
            <span id="btn-mask" style="font-family:var(--mono);">MASK: 0x0000</span>
          </div>
          <div class="btn-grid" id="btn-grid"></div>
        </section>

        <section class="card">
          <div class="card-header">
            <span>双摇杆 & 十字方向键 (Hat Switch)</span>
            <span style="font-family:var(--mono); font-size:11px;">Deadzone 6%</span>
          </div>
          <div class="axes-row">
            <div class="stick-box">
              <div class="stick-title">左摇杆 LS (前进/后退)</div>
              <div class="radar"><div class="radar-dot" id="ls-dot"></div></div>
              <div class="stick-readout" id="ls-text">X:+0.00 Y:+0.00<br/>RAW: 128, 128</div>
            </div>
            <div class="stick-box">
              <div class="stick-title">十字键 HAT (寸动微调)</div>
              <div class="hat-grid" id="hat-grid">
                <div class="hat-cell" data-hat="NW">NW</div>
                <div class="hat-cell" data-hat="N">N</div>
                <div class="hat-cell" data-hat="NE">NE</div>
                <div class="hat-cell" data-hat="W">W</div>
                <div class="hat-cell active" data-hat="CENTER">●</div>
                <div class="hat-cell" data-hat="E">E</div>
                <div class="hat-cell" data-hat="SW">SW</div>
                <div class="hat-cell" data-hat="S">S</div>
                <div class="hat-cell" data-hat="SE">SE</div>
              </div>
              <div class="stick-readout" id="hat-text">CENTER (0x0F)</div>
            </div>
            <div class="stick-box">
              <div class="stick-title">右摇杆 RS (左转/右转)</div>
              <div class="radar"><div class="radar-dot" id="rs-dot"></div></div>
              <div class="stick-readout" id="rs-text">X:+0.00 Y:+0.00<br/>RAW: 128, 128</div>
            </div>
          </div>
        </section>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <section class="card">
          <div class="card-header">
            <span>原始 9 字节 HID 报文解析</span>
            <span style="font-family:var(--mono); font-size:11px;">ReportID=0</span>
          </div>
          <div class="raw-bytes" id="raw-bytes"></div>
        </section>

        <section class="card" style="flex:1;">
          <div class="card-header">
            <span>实时按键 / AMR 状态事件流</span>
            <div class="log-controls">
              <button class="small-btn" id="btn-pause">暂停</button>
              <button class="small-btn" id="btn-clear">清空</button>
            </div>
          </div>
          <div class="log-list" id="log-list">
            <div style="color:var(--muted); padding:10px;">按住 LB(BTN 7) 推摇杆测试速度，按 Y/A 切换档位，按 B 触发急停自锁，长按 X 1.5s 复位...</div>
          </div>
        </section>
      </div>
    </div>
  </div>

  <script>
    const BYTE_DESCS = ["BTN 1-8", "BTN 9-15", "HAT", "LX", "LY", "RX", "RY", "LT", "RT"];
    const BUTTON_ROLES = {
      1: "A · 减速",
      2: "B · 急停",
      4: "X · 复位",
      5: "Y · 加速",
      7: "LB · 使能",
      12: "START · 模式"
    };

    let selectedPad = 0;
    let paused = false;
    let padStates = {};
    let totalPackets = 0;
    let firstLog = true;

    const btnGrid = document.getElementById("btn-grid");
    for (let i = 1; i <= 15; i++) {
      const byteIdx = i <= 8 ? 0 : 1;
      const bitIdx = i <= 8 ? i - 1 : i - 9;
      const role = BUTTON_ROLES[i] || "";
      const el = document.createElement("div");
      el.className = "joy-btn" + (i === 2 ? " mapped-estop" : (role ? " mapped" : ""));
      el.id = `joy-btn-${i}`;
      el.innerHTML = `<div class="num">BTN ${i}</div><div class="role">${role || "—"}</div><div class="bit">B${byteIdx}.bit${bitIdx}</div>`;
      btnGrid.appendChild(el);
    }

    const rawBytesEl = document.getElementById("raw-bytes");
    for (let i = 0; i < 9; i++) {
      const el = document.createElement("div");
      el.className = "byte-cell";
      el.id = `byte-cell-${i}`;
      el.innerHTML = `<div class="idx">B${i}</div><div class="hex" id="byte-hex-${i}">--</div><div class="desc">${BYTE_DESCS[i]}</div>`;
      rawBytesEl.appendChild(el);
    }

    document.querySelectorAll(".pad-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedPad = Number(btn.dataset.pad);
        document.querySelectorAll(".pad-tab").forEach(b => b.classList.toggle("active", b === btn));
        if (padStates[selectedPad]) renderState(padStates[selectedPad], null);
      });
    });

    document.getElementById("btn-clear").addEventListener("click", () => {
      document.getElementById("log-list").innerHTML = "";
      firstLog = false;
    });
    document.getElementById("btn-pause").addEventListener("click", (e) => {
      paused = !paused;
      e.target.textContent = paused ? "继续" : "暂停";
    });

    function fmtSign(n) { return (n >= 0 ? "+" : "") + n.toFixed(2); }
    function fmtTime(ts) {
      const d = new Date(ts * 1000);
      return d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0");
    }

    function appendLog(padIdx, type, message, rawHex, ts) {
      if (paused) return;
      const list = document.getElementById("log-list");
      if (firstLog) { list.innerHTML = ""; firstLog = false; }
      const row = document.createElement("div");
      row.className = `log-item ${type}`;
      row.innerHTML = `
        <span class="log-time">${fmtTime(ts)}</span>
        <span class="log-pad">Pad ${padIdx}</span>
        <span class="log-msg">${message}</span>
        <span class="log-raw">${rawHex}</span>
      `;
      list.prepend(row);
      while (list.children.length > 120) list.removeChild(list.lastChild);
    }

    function renderState(s, prev) {
      // AMR HUD
      const hud = document.getElementById("amr-hud");
      const badge = document.getElementById("fsm-badge");
      hud.classList.toggle("estop", Boolean(s.estop_latched));
      hud.classList.toggle("active", Boolean(s.amr_active));
      badge.className = `fsm-badge ${s.fsm_state}`;
      badge.textContent = s.fsm_state;
      document.getElementById("fsm-reason").textContent = s.fsm_reason;
      document.getElementById("mode-val").textContent = s.control_mode;

      const deadmanPill = document.getElementById("deadman-pill");
      deadmanPill.textContent = s.deadman_held ? "LB 使能: 已按住" : "LB 使能: 未按下";
      deadmanPill.style.color = s.deadman_held ? "#4ade80" : "var(--muted)";
      deadmanPill.style.borderColor = s.deadman_held ? "var(--green)" : "var(--border)";

      const resetWrap = document.getElementById("reset-bar-wrap");
      resetWrap.classList.toggle("show", Boolean(s.estop_latched && s.reset_progress > 0));
      document.getElementById("reset-bar-fill").style.width = `${(s.reset_progress * 100).toFixed(0)}%`;

      document.querySelectorAll(".gear-cell").forEach(c => {
        c.classList.toggle("active", Number(c.dataset.gear) === s.gear);
      });

      document.getElementById("twist-vx").textContent = fmtSign(s.twist_vx);
      document.getElementById("twist-wz").textContent = fmtSign(s.twist_wz);

      // Hero active tags
      const hero = document.getElementById("hero-active");
      const tags = [];
      for (const b of s.buttons) {
        const role = BUTTON_ROLES[b] ? ` (${BUTTON_ROLES[b]})` : "";
        const cls = b === 2 ? "active-tag estop-tag" : "active-tag";
        tags.push(`<span class="${cls}">BTN ${b}${role}</span>`);
      }
      if (s.hat_name !== "CENTER") tags.push(`<span class="active-tag hat">HAT ${s.hat_name}</span>`);
      if (Math.abs(s.ly) > 0) tags.push(`<span class="active-tag" style="background:#22c55e;">前进/后退 LY=${fmtSign(s.ly)}</span>`);
      if (Math.abs(s.rx) > 0) tags.push(`<span class="active-tag" style="background:#22c55e;">左转/右转 RX=${fmtSign(s.rx)}</span>`);
      hero.innerHTML = tags.length ? tags.join("") : `<span class="active-tag idle">空闲中（按住 LB=BTN7 推摇杆控制 AMR）</span>`;

      // Buttons
      document.getElementById("btn-mask").textContent = `MASK: 0x${s.buttons_mask.toString(16).toUpperCase().padStart(4, "0")}`;
      const pressedSet = new Set(s.buttons);
      for (let i = 1; i <= 15; i++) {
        document.getElementById(`joy-btn-${i}`).classList.toggle("pressed", pressedSet.has(i));
      }

      // Sticks
      document.getElementById("ls-dot").style.left = `${50 + s.lx * 38}%`;
      document.getElementById("ls-dot").style.top = `${50 - s.ly * 38}%`;
      document.getElementById("ls-text").innerHTML = `X:${fmtSign(s.lx)} Y:${fmtSign(s.ly)}<br/>RAW: ${s.lx_raw}, ${s.ly_raw}`;

      document.getElementById("rs-dot").style.left = `${50 + s.rx * 38}%`;
      document.getElementById("rs-dot").style.top = `${50 - s.ry * 38}%`;
      document.getElementById("rs-text").innerHTML = `X:${fmtSign(s.rx)} Y:${fmtSign(s.ry)}<br/>RAW: ${s.rx_raw}, ${s.ry_raw}`;

      // Hat
      document.querySelectorAll(".hat-cell").forEach(c => c.classList.toggle("active", c.dataset.hat === s.hat_name));
      document.getElementById("hat-text").textContent = `${s.hat_name} (0x${s.hat_raw.toString(16).toUpperCase().padStart(2, "0")})`;

      // Raw bytes
      const prevBytes = prev ? prev.raw_bytes : null;
      for (let i = 0; i < 9; i++) {
        const val = s.raw_bytes[i];
        document.getElementById(`byte-hex-${i}`).textContent = val.toString(16).toUpperCase().padStart(2, "0");
        const changed = prevBytes && prevBytes[i] !== val;
        document.getElementById(`byte-cell-${i}`).classList.toggle("changed", Boolean(changed));
      }
    }

    function handleStateEvent(s) {
      totalPackets = s.total_packets || (totalPackets + 1);
      document.getElementById("pkt-count").textContent = totalPackets;

      const prev = padStates[s.pad_index];
      padStates[s.pad_index] = s;

      if (s.event_notice) {
        appendLog(s.pad_index, "notice", `[AMR] ${s.event_notice}`, s.raw_hex, s.timestamp);
      }

      if (prev && prev.raw_hex !== s.raw_hex) {
        const prevBtns = new Set(prev.buttons);
        const curBtns = new Set(s.buttons);
        for (const b of curBtns) {
          if (!prevBtns.has(b)) {
            const role = BUTTON_ROLES[b] ? ` (${BUTTON_ROLES[b]})` : "";
            appendLog(s.pad_index, "press", `按下 BTN ${b}${role}`, s.raw_hex, s.timestamp);
          }
        }
        for (const b of prevBtns) {
          if (!curBtns.has(b)) {
            const role = BUTTON_ROLES[b] ? ` (${BUTTON_ROLES[b]})` : "";
            appendLog(s.pad_index, "release", `释放 BTN ${b}${role}`, s.raw_hex, s.timestamp);
          }
        }
        if (prev.hat_name !== s.hat_name) {
          appendLog(s.pad_index, "hat", `十字键 -> ${s.hat_name}`, s.raw_hex, s.timestamp);
        }
        if (s.pad_index !== selectedPad && (s.buttons.length > 0 || s.hat_name !== "CENTER")) {
          selectedPad = s.pad_index;
          document.querySelectorAll(".pad-tab").forEach(b => b.classList.toggle("active", Number(b.dataset.pad) === selectedPad));
        }
      }

      if (s.pad_index === selectedPad) renderState(s, prev);
    }

    function connectSSE() {
      const dot = document.getElementById("conn-dot");
      const text = document.getElementById("conn-text");
      const es = new EventSource("/events");
      es.onopen = () => { dot.classList.add("ok"); text.textContent = "已连接 (实时监听中)"; };
      es.addEventListener("info", (ev) => {
        const info = JSON.parse(ev.data);
        const count = info.devices.length;
        if (count > 0) {
          document.getElementById("device-meta").textContent =
            `${info.devices[0].product} · VID 0x${info.devices[0].vendor_id.toString(16).toUpperCase().padStart(4,"0")} · PID 0x${info.devices[0].product_id.toString(16).toUpperCase().padStart(4,"0")} · LB=7 Y=5 A=1 B=2 X=4 START=12`;
        }
        if (info.latest) {
          for (const st of Object.values(info.latest)) handleStateEvent(st);
        }
      });
      es.addEventListener("state", (ev) => handleStateEvent(JSON.parse(ev.data)));
      es.onerror = () => { dot.classList.remove("ok"); text.textContent = "连接断开，重连中..."; };
    }

    // --- 60fps Virtual AMR 2D Kinematic Simulator ---
    const amrCanvas = document.getElementById("amr-canvas");
    const amrCtx = amrCanvas.getContext("2d");
    const ARENA_W = 10.0; // meters (-5..+5)
    const ARENA_H = 6.0;  // meters (-3..+3)

    const sim = {
      x: 0.0,
      y: 0.0,
      theta: 0.0, // rad, 0 = facing right (+X)
      odom: 0.0,
      trail: [{ x: 0.0, y: 0.0 }],
      lidarAngle: 0.0,
      lastTs: performance.now(),
    };

    document.getElementById("btn-sim-reset").addEventListener("click", () => {
      sim.x = 0.0;
      sim.y = 0.0;
      sim.theta = 0.0;
      sim.odom = 0.0;
      sim.trail = [{ x: 0.0, y: 0.0 }];
    });
    document.getElementById("btn-sim-trail").addEventListener("click", () => {
      sim.trail = [{ x: sim.x, y: sim.y }];
    });

    function resizeSimCanvas() {
      const rect = amrCanvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      amrCanvas.width = Math.max(300, Math.floor(rect.width * dpr));
      amrCanvas.height = Math.max(200, Math.floor(rect.height * dpr));
      amrCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener("resize", resizeSimCanvas);
    resizeSimCanvas();

    function stepAndDrawAMR(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - sim.lastTs) / 1000));
      sim.lastTs = now;

      const cur = padStates[selectedPad];
      const vx = cur ? cur.twist_vx : 0.0;
      const wz = cur ? cur.twist_wz : 0.0;
      const fsm = cur ? cur.fsm_state : "IDLE";
      const estop = cur ? Boolean(cur.estop_latched) : false;

      // Integrate differential-drive kinematics
      if (!estop && (Math.abs(vx) > 1e-4 || Math.abs(wz) > 1e-4)) {
        const dx = vx * Math.cos(sim.theta) * dt;
        const dy = vx * Math.sin(sim.theta) * dt;
        sim.x = Math.max(-ARENA_W / 2 + 0.45, Math.min(ARENA_W / 2 - 0.45, sim.x + dx));
        sim.y = Math.max(-ARENA_H / 2 + 0.45, Math.min(ARENA_H / 2 - 0.45, sim.y + dy));
        sim.theta = ((sim.theta + wz * dt + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        sim.odom += Math.hypot(dx, dy);

        const last = sim.trail[sim.trail.length - 1];
        if (!last || Math.hypot(sim.x - last.x, sim.y - last.y) > 0.04) {
          sim.trail.push({ x: sim.x, y: sim.y });
          if (sim.trail.length > 350) sim.trail.shift();
        }
      }
      sim.lidarAngle = (sim.lidarAngle + dt * 3.5) % (Math.PI * 2);

      // Update pose HUD
      document.getElementById("sim-x").textContent = fmtSign(sim.x);
      document.getElementById("sim-y").textContent = fmtSign(sim.y);
      const deg = (sim.theta * 180) / Math.PI;
      document.getElementById("sim-th").textContent = (deg >= 0 ? "+" : "") + deg.toFixed(1);
      document.getElementById("sim-odom").textContent = sim.odom.toFixed(2);

      // Draw scene
      const w = amrCanvas.clientWidth;
      const h = amrCanvas.clientHeight;
      const scale = Math.min((w - 24) / ARENA_W, (h - 24) / ARENA_H);
      const cx = w / 2;
      const cy = h / 2;
      const toPx = (mx, my) => [cx + mx * scale, cy - my * scale];

      amrCtx.clearRect(0, 0, w, h);

      // Arena floor background
      const [x0, y0] = toPx(-ARENA_W / 2, ARENA_H / 2);
      const arenaPxW = ARENA_W * scale;
      const arenaPxH = ARENA_H * scale;
      amrCtx.fillStyle = "#0a101b";
      amrCtx.fillRect(x0, y0, arenaPxW, arenaPxH);

      // 1-meter grid
      amrCtx.strokeStyle = "rgba(56, 189, 248, 0.09)";
      amrCtx.lineWidth = 1;
      for (let gx = -5; gx <= 5; gx++) {
        const [px] = toPx(gx, 0);
        amrCtx.beginPath();
        amrCtx.moveTo(px, y0);
        amrCtx.lineTo(px, y0 + arenaPxH);
        amrCtx.stroke();
      }
      for (let gy = -3; gy <= 3; gy++) {
        const [, py] = toPx(0, gy);
        amrCtx.beginPath();
        amrCtx.moveTo(x0, py);
        amrCtx.lineTo(x0 + arenaPxW, py);
        amrCtx.stroke();
      }

      // Origin crosshair
      amrCtx.strokeStyle = "rgba(139, 155, 180, 0.28)";
      amrCtx.setLineDash([4, 4]);
      amrCtx.beginPath();
      amrCtx.moveTo(cx, y0); amrCtx.lineTo(cx, y0 + arenaPxH);
      amrCtx.moveTo(x0, cy); amrCtx.lineTo(x0 + arenaPxW, cy);
      amrCtx.stroke();
      amrCtx.setLineDash([]);

      // Virtual charging dock & target bay markers
      const [dockX, dockY] = toPx(-4.4, 2.2);
      amrCtx.strokeStyle = "rgba(34, 197, 94, 0.45)";
      amrCtx.lineWidth = 1.5;
      amrCtx.strokeRect(dockX - 20, dockY - 14, 40, 28);
      amrCtx.fillStyle = "rgba(34, 197, 94, 0.7)";
      amrCtx.font = "10px monospace";
      amrCtx.fillText("DOCK", dockX - 14, dockY + 3);

      const [bayX, bayY] = toPx(4.2, -2.0);
      amrCtx.strokeStyle = "rgba(245, 158, 11, 0.45)";
      amrCtx.strokeRect(bayX - 24, bayY - 16, 48, 32);
      amrCtx.fillStyle = "rgba(245, 158, 11, 0.75)";
      amrCtx.fillText("BAY-A", bayX - 16, bayY + 3);

      // Arena border
      amrCtx.strokeStyle = estop ? "rgba(244, 63, 94, 0.75)" : "rgba(56, 189, 248, 0.35)";
      amrCtx.lineWidth = 2;
      amrCtx.strokeRect(x0, y0, arenaPxW, arenaPxH);

      // Trajectory trail
      if (sim.trail.length > 1) {
        amrCtx.lineWidth = 2.5;
        for (let i = 1; i < sim.trail.length; i++) {
          const alpha = (i / sim.trail.length) * 0.75;
          const [p1x, p1y] = toPx(sim.trail[i - 1].x, sim.trail[i - 1].y);
          const [p2x, p2y] = toPx(sim.trail[i].x, sim.trail[i].y);
          amrCtx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          amrCtx.beginPath();
          amrCtx.moveTo(p1x, p1y);
          amrCtx.lineTo(p2x, p2y);
          amrCtx.stroke();
        }
      }

      // Draw AMR robot body (0.72m long x 0.54m wide)
      const [rx, ry] = toPx(sim.x, sim.y);
      const len = 0.72 * scale;
      const wid = 0.54 * scale;

      let stripColor = "#38bdf8"; // IDLE cyan
      if (estop) {
        stripColor = Math.floor(now / 220) % 2 === 0 ? "#f43f5e" : "#7f1d1d";
      } else if (fsm === "MANUAL_ACTIVE" || fsm === "JOG_ACTIVE") {
        stripColor = "#22c55e";
      } else if (fsm === "WAIT_CENTER") {
        stripColor = "#f59e0b";
      }

      amrCtx.save();
      amrCtx.translate(rx, ry);
      amrCtx.rotate(-sim.theta); // canvas Y is down, so negate theta

      // Subtle front LiDAR scan cone
      amrCtx.fillStyle = estop ? "rgba(244, 63, 94, 0.08)" : "rgba(56, 189, 248, 0.08)";
      amrCtx.beginPath();
      amrCtx.moveTo(len * 0.25, 0);
      amrCtx.arc(len * 0.25, 0, 1.35 * scale, -0.75, 0.75);
      amrCtx.closePath();
      amrCtx.fill();

      // Left & Right drive wheels
      amrCtx.fillStyle = "#0f172a";
      amrCtx.strokeStyle = "#475569";
      amrCtx.lineWidth = 1.5;
      amrCtx.fillRect(-len * 0.16, -wid * 0.56, len * 0.32, wid * 0.14);
      amrCtx.strokeRect(-len * 0.16, -wid * 0.56, len * 0.32, wid * 0.14);
      amrCtx.fillRect(-len * 0.16, wid * 0.42, len * 0.32, wid * 0.14);
      amrCtx.strokeRect(-len * 0.16, wid * 0.42, len * 0.32, wid * 0.14);

      // Main AMR chassis
      amrCtx.fillStyle = "#1e293b";
      amrCtx.strokeStyle = stripColor;
      amrCtx.lineWidth = 2.5;
      amrCtx.beginPath();
      amrCtx.roundRect(-len / 2, -wid / 2, len, wid, 8);
      amrCtx.fill();
      amrCtx.stroke();

      // Front directional chevron
      amrCtx.fillStyle = stripColor;
      amrCtx.beginPath();
      amrCtx.moveTo(len * 0.36, 0);
      amrCtx.lineTo(len * 0.14, -wid * 0.22);
      amrCtx.lineTo(len * 0.14, wid * 0.22);
      amrCtx.closePath();
      amrCtx.fill();

      // Top LiDAR dome + rotating laser line
      amrCtx.fillStyle = "#0f172a";
      amrCtx.strokeStyle = "#64748b";
      amrCtx.lineWidth = 1.5;
      amrCtx.beginPath();
      amrCtx.arc(-len * 0.05, 0, wid * 0.18, 0, Math.PI * 2);
      amrCtx.fill();
      amrCtx.stroke();
      amrCtx.strokeStyle = stripColor;
      amrCtx.beginPath();
      amrCtx.moveTo(-len * 0.05, 0);
      amrCtx.lineTo(
        -len * 0.05 + Math.cos(sim.lidarAngle) * wid * 0.17,
        Math.sin(sim.lidarAngle) * wid * 0.17
      );
      amrCtx.stroke();

      // Velocity vector arrow when moving
      if (Math.abs(vx) > 0.01) {
        const vLen = vx * 0.9 * scale;
        amrCtx.strokeStyle = "#4ade80";
        amrCtx.lineWidth = 2.5;
        amrCtx.beginPath();
        amrCtx.moveTo(vx > 0 ? len / 2 : -len / 2, 0);
        amrCtx.lineTo((vx > 0 ? len / 2 : -len / 2) + vLen, 0);
        amrCtx.stroke();
      }
      if (Math.abs(wz) > 0.02) {
        amrCtx.strokeStyle = "#f59e0b";
        amrCtx.lineWidth = 2;
        amrCtx.beginPath();
        const r = wid * 0.72;
        if (wz > 0) amrCtx.arc(0, 0, r, -0.5, -0.5 - Math.min(1.5, wz), true);
        else amrCtx.arc(0, 0, r, 0.5, 0.5 + Math.min(1.5, -wz), false);
        amrCtx.stroke();
      }

      amrCtx.restore();

      // Floating E-STOP tag above robot if latched
      if (estop) {
        amrCtx.fillStyle = "rgba(244, 63, 94, 0.92)";
        amrCtx.fillRect(rx - 30, ry - wid * 0.8 - 18, 60, 17);
        amrCtx.fillStyle = "#fff";
        amrCtx.font = "bold 10px monospace";
        amrCtx.fillText("E-STOP", rx - 19, ry - wid * 0.8 - 6);
      }

      requestAnimationFrame(stepAndDrawAMR);
    }

    connectSSE();
    requestAnimationFrame(stepAndDrawAMR);
  </script>
</body>
</html>
"""


def _to_rk_state(state: GamepadState, mono_ts: float) -> RKGamepadState:
    return RKGamepadState(
        timestamp=mono_ts,
        raw=state.raw,
        buttons_mask=state.buttons_mask,
        buttons=state.buttons,
        hat_raw=state.hat_raw,
        hat_name=state.hat_name,
        hat_xy=state.hat_xy,
        lx_raw=state.lx_raw,
        ly_raw=state.ly_raw,
        rx_raw=state.rx_raw,
        ry_raw=state.ry_raw,
        lt_raw=state.lt_raw,
        rt_raw=state.rt_raw,
        lx=state.lx,
        ly=state.ly,
        rx=state.rx,
        ry=state.ry,
        lt=state.lt,
        rt=state.rt,
    )


def serialize_state(
    state: GamepadState, cmd: TwistCommand, total_packets: int
) -> Dict[str, Any]:
    return {
        "pad_index": state.pad_index,
        "timestamp": state.timestamp,
        "raw_hex": state.raw.hex(" ").upper(),
        "raw_bytes": list(state.raw),
        "buttons_mask": state.buttons_mask,
        "buttons": list(state.buttons),
        "hat_raw": state.hat_raw,
        "hat_name": state.hat_name,
        "hat_xy": list(state.hat_xy),
        "lx_raw": state.lx_raw,
        "ly_raw": state.ly_raw,
        "rx_raw": state.rx_raw,
        "ry_raw": state.ry_raw,
        "lt_raw": state.lt_raw,
        "rt_raw": state.rt_raw,
        "lx": round(state.lx, 3),
        "ly": round(state.ly, 3),
        "rx": round(state.rx, 3),
        "ry": round(state.ry, 3),
        "lt": round(state.lt, 3),
        "rt": round(state.rt, 3),
        "twist_vx": cmd.linear_x,
        "twist_wz": cmd.angular_z,
        "amr_active": cmd.active,
        "fsm_state": cmd.fsm_state,
        "fsm_reason": cmd.reason,
        "gear": cmd.gear,
        "gear_name": cmd.gear_name,
        "estop_latched": cmd.estop_latched,
        "deadman_held": cmd.deadman_held,
        "reset_progress": cmd.reset_progress,
        "control_mode": cmd.control_mode,
        "event_notice": cmd.event_notice,
        "total_packets": total_packets,
    }


class JoystickHub:
    """Runs TwinUSBJoystickDriver + SafetyTeleopMapper in a dedicated thread and broadcasts SSE."""

    def __init__(self, deadzone: float = 0.06) -> None:
        self.deadzone = deadzone
        self._clients_lock = threading.Lock()
        self._clients: List[queue.Queue[str]] = []
        self._latest: Dict[int, Dict[str, Any]] = {}
        self._last_sig: Dict[int, Any] = {}
        self._mappers: Dict[int, SafetyTeleopMapper] = {}
        self._devices_info: List[Dict[str, Any]] = []
        self._total_packets = 0
        self._stop_event = threading.Event()
        self._ready_event = threading.Event()
        self._thread = threading.Thread(target=self._run_driver, daemon=True)

    def start(self) -> None:
        self._thread.start()
        self._ready_event.wait(timeout=3.0)

    def stop(self) -> None:
        self._stop_event.set()
        self._thread.join(timeout=2.0)

    def snapshot_info(self) -> Dict[str, Any]:
        with self._clients_lock:
            return {
                "devices": list(self._devices_info),
                "latest": dict(self._latest),
                "total_packets": self._total_packets,
                "button_labels": AMRButtonMap().labels(),
                "gears": [
                    {"level": g.level, "name": g.name, "max_vx": g.max_vx, "max_wz": g.max_wz}
                    for g in AMR_GEARS
                ],
            }

    def subscribe(self) -> queue.Queue[str]:
        q: queue.Queue[str] = queue.Queue(maxsize=128)
        with self._clients_lock:
            self._clients.append(q)
        return q

    def unsubscribe(self, q: queue.Queue[str]) -> None:
        with self._clients_lock:
            if q in self._clients:
                self._clients.remove(q)

    def _broadcast(self, event_name: str, payload: Dict[str, Any]) -> None:
        msg = f"event: {event_name}\ndata: {json.dumps(payload, separators=(',', ':'))}\n\n"
        with self._clients_lock:
            dead: List[queue.Queue[str]] = []
            for q in self._clients:
                try:
                    q.put_nowait(msg)
                except queue.Full:
                    try:
                        q.get_nowait()
                        q.put_nowait(msg)
                    except queue.Empty:
                        dead.append(q)
            for q in dead:
                self._clients.remove(q)

    def _run_driver(self) -> None:
        with TwinUSBJoystickDriver(deadzone=self.deadzone) as drv:
            with self._clients_lock:
                self._devices_info = [
                    {
                        "pad_index": d.pad_index,
                        "product": d.product,
                        "vendor_id": d.vendor_id,
                        "product_id": d.product_id,
                        "location_id": d.location_id,
                        "max_input_report_size": d.max_input_report_size,
                        "max_output_report_size": d.max_output_report_size,
                    }
                    for d in drv.devices
                ]
            self._ready_event.set()

            def on_state(state: GamepadState) -> None:
                self._total_packets += 1
                mapper = self._mappers.setdefault(state.pad_index, SafetyTeleopMapper())
                mono_now = time.monotonic()
                cmd = mapper.compute(_to_rk_state(state, mono_now), now=mono_now)

                sig = (
                    state.raw,
                    cmd.fsm_state,
                    cmd.gear,
                    cmd.linear_x,
                    cmd.angular_z,
                    round(cmd.reset_progress, 2),
                    cmd.control_mode,
                    cmd.event_notice,
                )
                changed = self._last_sig.get(state.pad_index) != sig
                self._last_sig[state.pad_index] = sig

                serialized = serialize_state(state, cmd, self._total_packets)
                with self._clients_lock:
                    self._latest[state.pad_index] = serialized

                if changed or (self._total_packets % 20 == 0):
                    self._broadcast("state", serialized)

            drv.register_callback(on_state)
            while not self._stop_event.is_set():
                drv.poll(timeout=0.02)


def make_handler(hub: JoystickHub):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt: str, *args: Any) -> None:
            return

        def do_GET(self) -> None:
            if self.path in ("/", "/index.html"):
                body = HTML_PAGE.encode("utf-8")
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            if self.path == "/api/state":
                body = json.dumps(hub.snapshot_info(), ensure_ascii=False).encode("utf-8")
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            if self.path == "/events":
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/event-stream; charset=utf-8")
                self.send_header("Cache-Control", "no-cache")
                self.send_header("Connection", "keep-alive")
                self.end_headers()

                q = hub.subscribe()
                try:
                    info_payload = json.dumps(hub.snapshot_info(), separators=(",", ":"))
                    self.wfile.write(f"event: info\ndata: {info_payload}\n\n".encode("utf-8"))
                    self.wfile.flush()
                    while True:
                        try:
                            msg = q.get(timeout=5.0)
                            self.wfile.write(msg.encode("utf-8"))
                            self.wfile.flush()
                        except queue.Empty:
                            self.wfile.write(b": keepalive\n\n")
                            self.wfile.flush()
                except (BrokenPipeError, ConnectionResetError, OSError):
                    pass
                finally:
                    hub.unsubscribe(q)
                return

            self.send_error(HTTPStatus.NOT_FOUND)

    return Handler


def main() -> int:
    parser = argparse.ArgumentParser(description="AMR Twin USB Joystick Real-time Web Monitor")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8788, help="Bind port (default: 8788)")
    parser.add_argument("--deadzone", type=float, default=0.06, help="Stick deadzone (default: 0.06)")
    args = parser.parse_args()

    hub = JoystickHub(deadzone=args.deadzone)
    hub.start()
    info = hub.snapshot_info()
    print(f"已绑定 {len(info['devices'])} 个 GamePad HID 接口", flush=True)

    server = ThreadingHTTPServer((args.host, args.port), make_handler(hub))
    url = f"http://{args.host}:{args.port}"
    print(f"AMR 遥控器实时解析网页已启动: {url}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        hub.stop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

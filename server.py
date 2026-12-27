#!/usr/bin/env python3
"""
Kitchen OS 本地常驻中枢（独立端口 8300，绝不占用 8765 quant_lab / 8100 Knowledge / 5100 Mitwerdung）
- 持久化本机冰箱/调料/存放位置/厨房设备/今日菜单到 kitchen_state.json
- 预置 Timemore Basic 3 (0xFFF0 / 0xFFF1 / 0xFFF2, A55A 帧 + CRC-16/IBM) 蓝牙桥接器（若本机安装 bleak 自动启用无感重连）
- 同时静态托管前端页面，支持本机和局域网 iPad 原生 Safari 直连
"""
import argparse
import json
import os
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATE_PATH = os.path.join(BASE_DIR, "kitchen_state.json")
DEFAULT_PORT = 8300

DEFAULT_STATE = {
    "version": 1,
    "tasteProfile": {
        "defaultMode": "light",
        "notes": "口味清淡、少油少盐、按最小起做量算、所有称量一步收柜"
    },
    "inventory": [
        {"id": "inv-beef", "name": "冷冻牛肉", "zone": "冷冻室", "location": "冷冻第二层", "qty": 400, "unit": "g", "minQty": 200, "needThawHours": 18, "note": "提前12-24h移冷藏，或冷水浴60-90m"},
        {"id": "inv-raspberry", "name": "冷冻树莓", "zone": "冷冻室", "location": "冷冻第一层", "qty": 300, "unit": "g", "minQty": 200, "note": "熬树莓果酱主料"},
        {"id": "inv-peas", "name": "青豆", "zone": "冷冻室", "location": "冷冻第一层", "qty": 200, "unit": "g", "minQty": 100, "note": "煮饭时顺手焯1.5分钟"},
        {"id": "inv-lapcheong", "name": "广式腊肠", "zone": "冷藏室", "location": "冷藏中层", "qty": 200, "unit": "g", "minQty": 100, "note": "约4根"},
        {"id": "inv-mushroom", "name": "鲜香菇", "zone": "冷藏室", "location": "冷藏蔬果抽屉", "qty": 150, "unit": "g", "minQty": 80, "note": "易熟切片即可"},
        {"id": "inv-carrot", "name": "胡萝卜", "zone": "冷藏室", "location": "冷藏蔬果抽屉", "qty": 200, "unit": "g", "minQty": 100, "note": "切小丁与青豆同焯"},
        {"id": "inv-yogurt", "name": "无糖酸奶", "zone": "冷藏室", "location": "冷藏上层", "qty": 500, "unit": "g", "minQty": 200, "note": "自制酸奶"},
        {"id": "inv-milk", "name": "全脂牛奶", "zone": "冷藏室", "location": "冷藏门架", "qty": 800, "unit": "ml", "minQty": 300, "note": "做酸奶/松饼白脱奶"},
        {"id": "inv-egg", "name": "鸡蛋", "zone": "冷藏室", "location": "冷藏蛋架", "qty": 8, "unit": "个", "minQty": 4, "note": "松饼不可拆分项"},
        {"id": "inv-butter", "name": "无盐黄油", "zone": "冷藏室", "location": "冷藏上层", "qty": 150, "unit": "g", "minQty": 50, "note": "松饼用"},
        {"id": "inv-jam", "name": "自制树莓百香果酱", "zone": "冷藏室", "location": "冷藏上层", "qty": 180, "unit": "g", "minQty": 50, "note": "冷藏7-10天内吃完"},
        {"id": "inv-passionfruit", "name": "百香果", "zone": "冷藏室", "location": "冷藏蔬果抽屉", "qty": 4, "unit": "个", "minQty": 2, "note": "配酸奶/果酱增酸果胶"},
        {"id": "inv-blueberry", "name": "新鲜蓝莓", "zone": "冷藏室", "location": "冷藏蔬果抽屉", "qty": 125, "unit": "g", "minQty": 60, "note": "配酸奶碗或果酱整粒"},
        {"id": "inv-japonica", "name": "粳米", "zone": "常温干货", "location": "米桶", "qty": 1500, "unit": "g", "minQty": 500, "note": "煲仔饭配白藜麦控水防粘"},
        {"id": "inv-quinoa", "name": "纯白藜麦", "zone": "常温干货", "location": "干货柜中层", "qty": 300, "unit": "g", "minQty": 100, "note": "12分钟快熟，配粳米破黏"},
        {"id": "inv-flour", "name": "低筋面粉", "zone": "常温干货", "location": "干货柜上层", "qty": 500, "unit": "g", "minQty": 200, "note": "美式松饼主料"},
        {"id": "inv-nuts", "name": "核桃仁 + 碧根果", "zone": "常温干货", "location": "零食密封罐", "qty": 250, "unit": "g", "minQty": 80, "note": "配酸奶碗健康坚果"},
        {"id": "inv-simiao", "name": "增城丝苗米", "zone": "常温干货", "location": "米桶旁", "qty": 0, "unit": "g", "minQty": 500, "note": "待补货：煲仔饭最稳籼米"},
        {"id": "inv-chia", "name": "白奇亚籽", "zone": "常温干货", "location": "干货柜中层", "qty": 0, "unit": "g", "minQty": 100, "note": "待补货：低低糖5%果酱用"},
        {"id": "inv-acv", "name": "苹果醋", "zone": "调料架", "location": "灶台左侧调料架", "qty": 350, "unit": "ml", "minQty": 100, "note": "已开封，松饼/油醋汁/腌菜/气泡水消耗"},
        {"id": "inv-soy", "name": "日式酱油 / 生抽", "zone": "调料架", "location": "灶台左侧调料架", "qty": 400, "unit": "ml", "minQty": 100, "note": "日常主力酱油"},
        {"id": "inv-darksoy", "name": "老抽", "zone": "调料架", "location": "灶台左侧调料架", "qty": 200, "unit": "ml", "minQty": 50, "note": "少量上色"},
        {"id": "inv-oyster", "name": "蚝油", "zone": "冷藏室", "location": "冷藏门架", "qty": 250, "unit": "g", "minQty": 80, "note": "开封冷藏防霉"},
        {"id": "inv-oil", "name": "山茶油", "zone": "调料架", "location": "灶台右侧油壶", "qty": 600, "unit": "ml", "minQty": 200, "note": "日常主力食用油"},
        {"id": "inv-sugar", "name": "白糖 / 冰糖", "zone": "调料架", "location": "调料罐", "qty": 300, "unit": "g", "minQty": 100, "note": "少量提鲜"},
        {"id": "inv-salt", "name": "海盐", "zone": "调料架", "location": "调料罐", "qty": 200, "unit": "g", "minQty": 50, "note": "少盐提味"},
        {"id": "inv-baking", "name": "泡打粉 + 小苏打", "zone": "调料架", "location": "烘焙小盒", "qty": 80, "unit": "g", "minQty": 20, "note": "松饼膨松剂"}
    ],
    "appliances": [
        {"id": "app-scale", "name": "泰摩黑镜 Basic 3 蓝牙秤", "kind": "sensor", "slots": 1, "status": "待到货/可蓝牙直连", "location": "备餐台", "protocol": "timemore-ble-fff0"},
        {"id": "app-claypot", "name": "2L 带盖砂锅", "kind": "cookware", "slots": 1, "status": "可用", "location": "橱柜下层", "note": "煲仔饭最小100g生米起"},
        {"id": "app-pan", "name": "不粘平底锅", "kind": "cookware", "slots": 1, "status": "可用", "location": "灶台挂架", "note": "煎松饼/外煎牛肉"},
        {"id": "app-pot", "name": "小奶锅", "kind": "cookware", "slots": 1, "status": "可用", "location": "灶台", "note": "并行焯水复用"},
        {"id": "app-micro", "name": "微波炉", "kind": "appliance", "slots": 1, "status": "可用", "location": "台面", "note": "化糖/热牛奶/复热冻饭"},
        {"id": "app-oven", "name": "烤箱", "kind": "appliance", "slots": 1, "status": "可用", "location": "厨具区"},
        {"id": "app-steamer", "name": "蒸箱", "kind": "appliance", "slots": 1, "status": "可用", "location": "厨具区"},
        {"id": "app-airfryer", "name": "空气炸锅", "kind": "appliance", "slots": 1, "status": "可用", "location": "厨具区"}
    ],
    "mealPlan": {
        "targetTime": "18:30",
        "items": []
    }
}

state_lock = threading.Lock()
ble_status = {
    "driver": "timemore-basic3",
    "bleakInstalled": False,
    "connected": False,
    "deviceName": "",
    "weight": 0.0,
    "flowRate": 0.0,
    "timer": 0,
    "lastUpdateMs": 0,
    "message": "未连接（安装 bleak 后可自动无感重连泰摩 Basic 3，或用浏览器 Web Bluetooth 直连）"
}


def load_state():
    if os.path.exists(STATE_PATH):
        try:
            with open(STATE_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    save_state(DEFAULT_STATE)
    return json.loads(json.dumps(DEFAULT_STATE))


def save_state(st):
    tmp = STATE_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=2)
        f.write("\n")
    os.replace(tmp, STATE_PATH)


def crc16_ibm(data: bytes) -> int:
    crc = 0xFFFF
    for b in data:
        crc ^= b
        for _ in range(8):
            if crc & 1:
                crc = (crc >> 1) ^ 0xA001
            else:
                crc >>= 1
    return crc & 0xFFFF


def parse_timemore_frame(raw: bytes):
    """Parse Timemore open-scale-protocol (Basic 3 / Dot) 0xA55A notify frame."""
    if len(raw) < 10 or raw[0] != 0xA5 or raw[1] != 0x5A:
        return None
    opcode, cmd = raw[2], raw[3]
    length = (raw[4] << 8) | raw[5]
    if opcode == 0x01 and cmd == 0x01 and length >= 9 and len(raw) >= 6 + length:
        payload = raw[6:6 + length]
        w_raw = int.from_bytes(payload[0:4], "big", signed=True)
        flow_raw = int.from_bytes(payload[4:6], "big", signed=True)
        timer_s = int.from_bytes(payload[6:8], "big", signed=False)
        return {
            "weight": round(w_raw / 10.0, 1),
            "flowRate": round(flow_raw / 10.0, 1),
            "timer": timer_s
        }
    return None


def start_optional_ble_bridge():
    """If bleak is installed, run an auto-reconnecting background bridge for Timemore Basic 3."""
    try:
        import asyncio
        from bleak import BleakClient, BleakScanner
        ble_status["bleakInstalled"] = True
        ble_status["message"] = "正在后台等待泰摩 Basic 3 蓝牙开机广播…"
    except ImportError:
        return

    CHAR_NOTIFY = "0000fff1-0000-1000-8000-00805f9b34fb"
    CHAR_WRITE = "0000fff2-0000-1000-8000-00805f9b34fb"
    ble_cmd_queue = []

    def handle_notify(_sender, data: bytearray):
        parsed = parse_timemore_frame(bytes(data))
        if parsed:
            ble_status["weight"] = parsed["weight"]
            ble_status["flowRate"] = parsed["flowRate"]
            ble_status["timer"] = parsed["timer"]
            ble_status["lastUpdateMs"] = int(time.time() * 1000)

    async def loop_ble():
        while True:
            try:
                dev = await BleakScanner.find_device_by_filter(
                    lambda d, ad: d.name and ("TIMEMORE" in d.name.upper() or "BLACK MIRROR" in d.name.upper() or "TES01" in d.name.upper()),
                    timeout=5.0
                )
                if not dev:
                    ble_status["connected"] = False
                    ble_status["message"] = "等待泰摩 Basic 3 开机唤醒（1分钟自动休眠后轻触开机即秒连）"
                    await asyncio.sleep(2.0)
                    continue
                ble_status["deviceName"] = dev.name or "TIMEMORE"
                ble_status["message"] = f"正在连接 {ble_status['deviceName']}…"
                async with BleakClient(dev.address) as client:
                    ble_status["connected"] = True
                    ble_status["message"] = f"已连接 {ble_status['deviceName']}（Mac 蓝牙无感桥接）"
                    await client.start_notify(CHAR_NOTIFY, handle_notify)
                    while client.is_connected:
                        if ble_cmd_queue:
                            cmd = ble_cmd_queue.pop(0)
                            if cmd == "tare":
                                body = bytes([0xA5, 0x5A, 0x03, 0x0D, 0x00, 0x00])
                                crc = crc16_ibm(body)
                                pkt = body + bytes([(crc >> 8) & 0xFF, crc & 0xFF])
                                await client.write_gatt_char(CHAR_WRITE, pkt, response=False)
                        await asyncio.sleep(0.15)
            except Exception as e:
                ble_status["connected"] = False
                ble_status["message"] = f"蓝牙等待重连（{type(e).__name__}）"
                await asyncio.sleep(2.5)

    def runner():
        asyncio.run(loop_ble())

    ble_status["_queue"] = ble_cmd_queue
    t = threading.Thread(target=runner, daemon=True)
    t.start()


class KitchenHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, fmt, *args):
        pass

    def _send_json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/state":
            with state_lock:
                st = load_state()
            self._send_json(st)
            return
        if parsed.path == "/api/scale":
            safe = {k: v for k, v in ble_status.items() if not k.startswith("_")}
            self._send_json(safe)
            return
        if parsed.path == "/w":
            self._send_json({"w": ble_status["weight"], "connected": ble_status["connected"]})
            return
        if parsed.path == "/tare":
            q = ble_status.get("_queue")
            if isinstance(q, list):
                q.append("tare")
            self._send_json({"ok": True})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json({"error": "invalid json"}, 400)
            return

        if parsed.path == "/api/state":
            with state_lock:
                save_state(payload)
            self._send_json({"ok": True})
            return

        if parsed.path == "/api/scale/tare":
            q = ble_status.get("_queue")
            if isinstance(q, list):
                q.append("tare")
            self._send_json({"ok": True})
            return

        self._send_json({"error": "not found"}, 404)


def main():
    ap = argparse.ArgumentParser(description="Kitchen OS Local Hub")
    ap.add_argument("--port", type=int, default=DEFAULT_PORT)
    ap.add_argument("--host", default="0.0.0.0")
    args = ap.parse_args()

    load_state()
    start_optional_ble_bridge()
    srv = ThreadingHTTPServer((args.host, args.port), KitchenHandler)
    print(f"Kitchen OS running on http://127.0.0.1:{args.port}/ (LAN: http://{args.host}:{args.port}/)", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()

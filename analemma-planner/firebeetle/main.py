# FireBeetle ESP32 Analemma display: shows the analemma on a Waveshare 7.5 inch e-paper (800 x 480),
# moves the sun's dot to today's date once a day, and sleeps deeply the rest of the time so it can
# run from a battery for a long while.
#
# Copy these three files to the FireBeetle (Thonny works well). No epd.py is needed: the panel's
# driver is in this file.
#   main.py           this file
#   analemma.bin      the picture, from the planner web page
#   analemma_data.py  the day-by-day points, from the planner web page
#
# The wiring and loading steps are in README.md beside this file.
#
# Once a day, a little after midnight, the board wakes for about 20 seconds: it asks the internet for
# the time, draws the picture, and goes back to sleep. While it sleeps Thonny cannot reach it. To get
# back in, press the RST button on the board and then Stop in Thonny within a minute.

VERSION = "FB 0.4"

import gc
gc.collect()
PICTURE = bytearray(800 * 480 // 8)  # the picture's memory, claimed first while there is plenty free

import time
import machine
import framebuf
import analemma_data as A

WIFI_NAME = ""      # your Wi-Fi name (2.4 GHz)
WIFI_PASSWORD = ""

# Which FireBeetle pin each wire from the e-paper driver board goes to. These are for the FireBeetle
# ESP32 V4.0 (DFR0478); go by the IO numbers printed on the board.
PIN_CLK = 18    # CLK  -> SCK / IO18
PIN_DIN = 23    # DIN  -> MOSI / IO23
PIN_CS = 27     # CS   -> IO27 / D4
PIN_DC = 25     # DC   -> IO25 / D2
PIN_RST = 26    # RST  -> IO26 / D3
PIN_BUSY = 13   # BUSY -> IO13 / D7
PIN_PWR = 4     # PWR  -> IO4. Switches the panel's power off while the board sleeps, to save the battery.
                # Use None if PWR is wired straight to 3V3, or the driver board has no PWR pin.

# The small status line along the bottom of the picture: battery left and the last Wi-Fi address.
STATUS_LINE = True
STATUS_SIZE = 1          # 1 is small (letters about 1.6 mm tall); 2 is twice that
PIN_BATTERY = 36         # A0 / IO36 reads the battery on the FireBeetle ESP32 (see README); None for no battery reading
BATTERY_DIVIDER = 2.0    # the board halves the battery voltage before the pin

FLIP_BLACK_WHITE = False   # change to True if the picture comes out as a negative
STAY_AWAKE_AT_START = 60   # seconds awake after power-up or RST, so Thonny can get in
WAKE_MINUTES_AFTER_MIDNIGHT = 10

W, H = 800, 480
BLACK = 1 if A.ONE_IS_BLACK else 0
INK = BLACK if getattr(A, "DARK_ON_LIGHT", True) else 1 - BLACK  # colour of the dot and the text
PAPER = 1 - INK

last_ip = ""  # the address the Wi-Fi router gave the board this time
clock_is_utc = False  # True when the internet set the clock (Thonny sets it to local time instead)


def set_clock_from_internet():
    # returns True if the internet set the clock
    global last_ip
    if not WIFI_NAME:
        return False
    ok = False
    try:
        import network
        import ntptime
        w = network.WLAN(network.STA_IF)
        w.active(True)
        w.connect(WIFI_NAME, WIFI_PASSWORD)
        for _ in range(40):
            if w.isconnected():
                break
            time.sleep(0.5)
        if w.isconnected():
            try:
                last_ip = w.ifconfig()[0]
            except Exception:
                pass
            for _ in range(3):
                try:
                    ntptime.settime()  # sets the clock to UTC
                    ok = True
                    break
                except Exception:
                    time.sleep(2)
        else:
            print("Could not join the Wi-Fi", WIFI_NAME)
        try:
            w.disconnect()
        except Exception:
            pass
        w.active(False)
    except Exception as e:
        print("No internet time:", e)
    return ok


def clock_is_set():
    return time.localtime()[0] >= 2025  # a board that has just been powered thinks it is 2000


def local_now():
    # only shift to local time if the clock came from the internet; if Thonny set it, it is already local
    return time.localtime(time.time() + int(A.UTC_OFFSET * 3600 if clock_is_utc else 0))


def day_of_year(t):
    return t[7]


def battery():
    # returns (volts, percent left) for a lithium battery, or None if it can't be read
    if PIN_BATTERY is None:
        return None
    try:
        adc = machine.ADC(machine.Pin(PIN_BATTERY))
        adc.atten(machine.ADC.ATTN_11DB)
        n = 16
        if hasattr(adc, "read_uv"):
            v = sum(adc.read_uv() for _ in range(n)) / n / 1000000
        else:
            v = sum(adc.read() for _ in range(n)) / n / 4095 * 3.6
        v *= BATTERY_DIVIDER
    except Exception:
        return None
    if v < 2.5 or v > 5:  # not a battery: the pin isn't connected to one
        return None
    table = ((4.15, 100), (4.0, 85), (3.9, 70), (3.8, 50), (3.7, 30), (3.6, 15), (3.5, 7), (3.3, 0))
    if v >= table[0][0]:
        return v, 100
    for (v1, p1), (v0, p0) in zip(table, table[1:]):
        if v >= v0:
            return v, int(p0 + (p1 - p0) * (v - v0) / (v1 - v0) + 0.5)
    return v, 0


def status_text():
    parts = []
    if PIN_BATTERY is not None:
        b = battery()
        parts.append("Batt %d%% %.2fV" % (b[1], b[0]) if b else "Batt ?")
    if last_ip:
        parts.append("IP " + last_ip)
    return "  ".join(parts)


# ---- the e-paper panel (Waveshare 7.5 inch V2, 800 x 480, black and white) ----
class Panel:
    def __init__(self):
        Pin = machine.Pin
        self.cs = Pin(PIN_CS, Pin.OUT, value=1)
        self.dc = Pin(PIN_DC, Pin.OUT, value=0)
        try:
            self.rst = Pin(PIN_RST, Pin.OUT, value=1, hold=False)  # let go of the hold kept through sleep
        except Exception:
            self.rst = Pin(PIN_RST, Pin.OUT, value=1)
        self.busy = Pin(PIN_BUSY, Pin.IN)
        if PIN_PWR is not None:  # switch the panel's power on
            try:
                self.pwr = Pin(PIN_PWR, Pin.OUT, value=1, hold=False)
            except Exception:
                self.pwr = Pin(PIN_PWR, Pin.OUT, value=1)
            time.sleep_ms(50)
        try:
            self.spi = machine.SPI(2, baudrate=4000000, polarity=0, phase=0, sck=Pin(PIN_CLK), mosi=Pin(PIN_DIN))
        except Exception:
            self.spi = machine.SPI(1, baudrate=4000000, polarity=0, phase=0, sck=Pin(PIN_CLK), mosi=Pin(PIN_DIN))

    def cmd(self, c, data=None):
        self.dc.value(0)
        self.cs.value(0)
        self.spi.write(bytes([c]))
        self.cs.value(1)
        if data is not None:
            self.dc.value(1)
            self.cs.value(0)
            self.spi.write(data)
            self.cs.value(1)

    def wait(self, limit=60):
        # the panel holds BUSY low while it works; returns how many seconds it took
        t0 = time.ticks_ms()
        while self.busy.value() == 0:
            self.cmd(0x71)
            time.sleep_ms(20)
            if time.ticks_diff(time.ticks_ms(), t0) > limit * 1000:
                raise OSError("the panel stayed busy: check the BUSY and RST wires and the ribbon cable")
        return time.ticks_diff(time.ticks_ms(), t0) / 1000

    def init(self):
        self.rst.value(1)
        time.sleep_ms(50)
        self.rst.value(0)
        time.sleep_ms(4)
        self.rst.value(1)
        time.sleep_ms(50)
        self.cmd(0x01, b"\x07\x07\x3f\x3f")  # power setting
        self.cmd(0x04)                       # power on
        time.sleep_ms(100)
        self.wait()
        self.cmd(0x00, b"\x1f")              # panel setting: black and white
        self.cmd(0x61, b"\x03\x20\x01\xe0")  # 800 x 480
        self.cmd(0x15, b"\x00")
        self.cmd(0x50, b"\x10\x07")
        self.cmd(0x60, b"\x22")

    def show(self, buf, one_is_black):
        # the panel wants two copies: one where 1 means white (0x10) and one where 1 means black (0x13)
        if FLIP_BLACK_WHITE:
            one_is_black = not one_is_black
        if one_is_black:
            flip(buf)
        self.cmd(0x10, buf)
        flip(buf)
        self.cmd(0x13, buf)
        if not one_is_black:
            flip(buf)
        self.cmd(0x12)                       # redraw
        time.sleep_ms(100)
        took = self.wait()
        if took < 1:  # a real redraw takes several seconds: BUSY may not be connected, so just wait
            time.sleep(8)
        return took

    def sleep(self):
        self.cmd(0x02)                       # power off
        time.sleep_ms(100)
        self.wait()
        self.cmd(0x07, b"\xa5")              # deep sleep; the picture stays with the power off
        Pin = machine.Pin
        if PIN_PWR is None:
            try:
                Pin(PIN_RST, Pin.OUT, value=1, hold=True)  # keep RST steady while the board sleeps
            except Exception:
                pass
            return
        # Power the panel right off: every wire low first, so nothing feeds it through the signal wires
        time.sleep_ms(100)
        self.cs.value(0)
        self.dc.value(0)
        for n in (PIN_CLK, PIN_DIN):
            Pin(n, Pin.OUT, value=0)
        for n in (PIN_RST, PIN_PWR):
            try:
                Pin(n, Pin.OUT, value=0, hold=True)  # stays low through the board's sleep
            except Exception:
                Pin(n, Pin.OUT, value=0)


def flip(buf):
    # swaps black and white in the picture's memory
    for i in range(len(buf)):
        buf[i] ^= 0xFF


# ---- the sun, same formulas as the web page ----
def sun_numbers(doy, year):
    from math import sin, cos, tan, asin, radians, degrees
    jd = _jd(year) + doy - 1 + 0.5 - A.UTC_OFFSET / 24
    T = (jd - 2451545) / 36525
    L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360
    M = 357.52911 + T * (35999.05029 - 0.0001537 * T)
    e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T)
    C = (sin(radians(M)) * (1.914602 - T * (0.004817 + 0.000014 * T))
         + sin(radians(2 * M)) * (0.019993 - 0.000101 * T) + sin(radians(3 * M)) * 0.000289)
    om = 125.04 - 1934.136 * T
    lam = L0 + C - 0.00569 - 0.00478 * sin(radians(om))
    eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * cos(radians(om))
    decl = degrees(asin(sin(radians(eps)) * sin(radians(lam))))
    y = tan(radians(eps / 2)) ** 2
    eot = 4 * degrees(y * sin(radians(2 * L0)) - 2 * e * sin(radians(M))
                      + 4 * e * y * sin(radians(M)) * cos(radians(2 * L0))
                      - 0.5 * y * y * sin(radians(4 * L0)) - 1.25 * e * e * sin(radians(2 * M)))
    return decl, eot


def _jd(year):
    # Julian date at 0h UTC on January 1 of the year
    y = year - 1
    return 1721425.5 + 365 * y + y // 4 - y // 100 + y // 400


MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")


# ---- drawing ----
def disc(fb, x, y, r, c):
    for dy in range(-r, r + 1):
        dx = int((r * r - dy * dy) ** 0.5)
        fb.hline(x - dx, y + dy, 2 * dx + 1, c)


def big_text(fb, s, x, y, scale, turn):
    # draws text at x, y (top-left of the text as it will be read), made bigger and turned to match the panel
    tw = 8 * len(s)
    tmp = bytearray(tw)  # 8 rows high, 1 byte per row-column in MONO_VLSB
    t = framebuf.FrameBuffer(tmp, tw, 8, framebuf.MONO_VLSB)
    t.fill(0)
    t.text(s, 0, 0, 1)
    for ty in range(8):
        for tx in range(tw):
            if t.pixel(tx, ty):
                u, v = tx * scale, ty * scale
                if turn == 90:
                    px, py = x - v - scale + 1, y + u
                elif turn == 270:
                    px, py = x + v, y - u - scale + 1
                else:
                    px, py = x + u, y + v
                fb.fill_rect(px, py, scale, scale, INK)
    return tw * scale


# The picture as you look at it (tall pictures are turned on the panel).
TURN = getattr(A, "TEXT_TURN", 0)
PIC_W, PIC_H = (W, H) if TURN == 0 else (H, W)


def to_panel(x, y):
    if TURN == 90:
        return W - 1 - y, x
    if TURN == 270:
        return y, H - 1 - x
    return x, y


def from_panel(x, y):
    if TURN == 90:
        return y, W - 1 - x
    if TURN == 270:
        return H - 1 - y, x
    return x, y


def date_label(fb, p, s, scale=2):
    # write the date beside today's dot, on the side toward the middle of the figure (like the web page)
    pts = [q for q in A.POINTS if q]
    cx = sum(from_panel(*q)[0] for q in pts) / len(pts)
    x, y = from_panel(*p)
    tw, th = 8 * scale * len(s), 8 * scale
    left = x - 14 - tw if x >= cx else x + 14
    left = max(2, min(PIC_W - tw - 2, left))
    top = max(2, min(PIC_H - th - 2, y - th // 2))
    a, b = to_panel(left - 3, top - 3)
    c, d = to_panel(left + tw + 2, top + th + 2)
    fb.fill_rect(min(a, c), min(b, d), abs(c - a) + 1, abs(d - b) + 1, PAPER)
    big_text(fb, s, *to_panel(left, top), scale, TURN)


def draw_today(fb, now):
    doy = day_of_year(now)
    pts = A.POINTS
    p = pts[min(doy, len(pts)) - 1]
    if p:
        x, y = p
        disc(fb, x, y, A.DOT_R + 3, PAPER)
        disc(fb, x, y, A.DOT_R, INK)
        date_label(fb, p, "%s %d" % (MONTHS[now[1] - 1], now[2]))
    if A.TODAY_BOX:
        bx, by, bw, bh = A.TODAY_BOX
        decl, eot = sun_numbers(doy, now[0])
        m = round(abs(eot))
        if m == 0:
            dial = ["Sundial", "on time"]
        else:
            dial = ["Sundial", "%d min" % m, "fast" if eot > 0 else "slow"]
        lines = [("%s %d" % (MONTHS[now[1] - 1], now[2]), 4)] + [(t, 3) for t in dial] + \
                [("Sun %.1f" % abs(decl), 3), ("deg %s" % ("N" if decl >= 0 else "S"), 3)]
        across, down = (bw, bh) if TURN == 0 else (bh, bw)
        gap = 8
        # shrink any line that would run past the box, and stop before running off the bottom
        for shrink in (0, 1, 2):  # make everything a size smaller if it won't all fit
            fitted, used = [], 0
            for t, sc in lines:
                sc = max(1, min(sc - shrink, (across - 8) // (8 * len(t))))
                if used + 8 * sc > down - 4:
                    break
                fitted.append((t, sc))
                used += 8 * sc + gap
            if len(fitted) == len(lines):
                break
        if TURN == 0:
            ty = by + 4
            for t, sc in fitted:
                big_text(fb, t, bx + 4, ty, sc, 0)
                ty += 8 * sc + gap
        elif TURN == 90:   # reading top-to-bottom is right-to-left on the panel
            tx = bx + bw - 4
            for t, sc in fitted:
                big_text(fb, t, tx, by + 4, sc, 90)
                tx -= 8 * sc + gap
        else:
            tx = bx + 4
            for t, sc in fitted:
                big_text(fb, t, tx, by + bh - 4, sc, 270)
                tx += 8 * sc + gap


def refresh(now):
    buf = PICTURE
    with open("analemma.bin", "rb") as f:
        f.readinto(buf)
    fb = framebuf.FrameBuffer(buf, W, H, framebuf.MONO_HLSB)
    draw_today(fb, now)
    if STATUS_LINE:
        draw_status(fb, status_text())
    gc.collect()
    panel = Panel()
    panel.init()
    took = panel.show(buf, A.ONE_IS_BLACK)
    panel.sleep()
    return took


def draw_status(fb, s):
    # one small line along the bottom of the picture as you look at it, on a strip of blank paper
    if not s:
        return
    scale = max(1, min(STATUS_SIZE, (PIC_W - 8) // (8 * len(s))))
    tw, th = 8 * scale * len(s), 8 * scale
    left, top = 4, PIC_H - th - 2
    a, b = to_panel(0, top - 2)
    c, d = to_panel(PIC_W - 1, PIC_H - 1)
    fb.fill_rect(min(a, c), min(b, d), abs(c - a) + 1, abs(d - b) + 1, PAPER)
    big_text(fb, s, *to_panel(left, top), scale, TURN)


def note(msg):
    # keeps a short diary on the board (analemma_log.txt) so a problem overnight can be read later in Thonny
    print(msg)
    try:
        t = local_now()
        line = "%04d-%02d-%02d %02d:%02d v%s %s\n" % (t[0], t[1], t[2], t[3], t[4], VERSION, msg)
        try:
            with open("analemma_log.txt") as f:
                old = f.readlines()[-40:]
        except OSError:
            old = []
        with open("analemma_log.txt", "w") as f:
            for x in old:
                f.write(x)
            f.write(line)
    except Exception:
        pass


# ---- what the board remembers through its sleep (lost when the power is cut) ----
def load_state():
    st = {"utc": False, "year": 0, "yday": 0, "fails": 0}
    try:
        parts = bytes(machine.RTC().memory()).decode().split("|")
        if parts[0] == "APL1" and len(parts) == 5:
            st = {"utc": parts[1] == "1", "year": int(parts[2]), "yday": int(parts[3]), "fails": int(parts[4])}
    except Exception:
        pass
    return st


def save_state(st):
    try:
        machine.RTC().memory(("APL1|%d|%d|%d|%d" % (1 if st["utc"] else 0, st["year"], st["yday"], st["fails"])).encode())
    except Exception:
        pass


def deep_sleep(seconds, cold):
    if cold:
        print("Staying awake for %d seconds so Thonny can get in (press Stop now to keep it awake)." % STAY_AWAKE_AT_START)
        time.sleep(STAY_AWAKE_AT_START)
        seconds -= STAY_AWAKE_AT_START
    seconds = max(60, int(seconds))
    print("Sleeping for %d hours %d minutes." % (seconds // 3600, seconds % 3600 // 60))
    time.sleep_ms(200)
    machine.deepsleep(seconds * 1000)


def main():
    global clock_is_utc
    cold = machine.reset_cause() != machine.DEEPSLEEP_RESET  # power-up, RST button or Thonny, not a timed wake
    print("FireBeetle analemma main.py version", VERSION)
    st = load_state()
    if cold:
        st["utc"] = False  # after a restart the clock is either unset or was set by Thonny (local time)
    if set_clock_from_internet():
        st["utc"] = True
    clock_is_utc = st["utc"]

    if not clock_is_set():
        st["fails"] += 1
        save_state(st)
        if not WIFI_NAME:
            print("The clock is not set. Put your Wi-Fi name and password at the top of main.py.")
        wait = min(15 * 60 * 2 ** min(st["fails"] - 1, 5), 6 * 3600)  # 15 minutes, then longer each time
        note("No time from the internet (try %d), so the picture is left as it is" % st["fails"])
        deep_sleep(wait, cold)
        return
    st["fails"] = 0

    now = local_now()
    retry = None
    if cold or (now[0], now[7]) != (st["year"], st["yday"]):
        try:
            took = refresh(now)
            st["year"], st["yday"] = now[0], now[7]
            note("Showed %s %d (the panel took %.1f s)" % (MONTHS[now[1] - 1], now[2], took))
        except Exception as e:
            note("Could not draw %s %d: %r" % (MONTHS[now[1] - 1], now[2], e))
            if cold:
                save_state(st)
                raise  # show the error in Thonny
            retry = 3600  # try again in an hour
    save_state(st)

    now = local_now()
    until_midnight = 86400 - (now[3] * 3600 + now[4] * 60 + now[5])
    deep_sleep(retry or until_midnight + WAKE_MINUTES_AFTER_MIDNIGHT * 60, cold)


main()

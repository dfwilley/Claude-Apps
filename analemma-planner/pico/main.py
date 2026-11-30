# Pico Analemma Planner: shows the analemma on a Waveshare 7.5 inch e-paper (800 x 480) and moves
# the sun's dot to today's date once a day.
#
# Copy these to the Pico (Thonny works well):
#   main.py           this file
#   analemma.bin      the picture, from the web page
#   analemma_data.py  the day-by-day points, from the web page
#   epd.py            Waveshare's MicroPython driver for the 7.5 inch panel, renamed to epd.py
#                     (from github.com/waveshareteam/Pico_ePaper_Code, folder "python")
#
# The Pico has no clock battery, so after a power cut its clock starts again at January 1. On a Pico W,
# fill in your Wi-Fi below and it sets the date from the internet each time it starts. (Thonny also sets
# the clock when the Pico is plugged into the PC, which is why it can look right there and wrong alone.)
# Until the clock is set, the picture already on the panel is left alone and the Pico keeps trying.

VERSION = "1.9"  # matches the version shown at the bottom of the planner page

import gc
import time
import framebuf
import analemma_data as A

WIFI_NAME = ""      # your Wi-Fi name, Pico W only (leave blank to skip)
WIFI_PASSWORD = ""

# Saving power, for running from a battery. Between updates the Pico goes into its low-power sleep
# (a few mA, against about 25 mA awake). While it sleeps, Thonny cannot reach it: to get back in,
# unplug the Pico, plug it into the PC, and press Stop in Thonny during the first two minutes.
SAVE_POWER = True         # False keeps the Pico awake all the time
STAY_AWAKE_AT_START = 120  # seconds awake after power-up, so Thonny can get in

W, H = 800, 480
BLACK = 1 if A.ONE_IS_BLACK else 0
INK = BLACK if getattr(A, "DARK_ON_LIGHT", True) else 1 - BLACK  # colour of the dot and the text
PAPER = 1 - INK


lost = 0  # seconds the clock missed while asleep (only on Picos whose clock stops in low-power sleep)
clock_is_utc = False  # True once the internet has set the clock (Thonny sets it to local time instead)


def set_clock_from_internet():
    # returns True if the internet set the clock
    global clock_is_utc, lost
    if not WIFI_NAME:
        return False
    ok = False
    try:
        import network
        import ntptime
        w = network.WLAN(network.STA_IF)
        w.active(True)
        w.connect(WIFI_NAME, WIFI_PASSWORD)
        for _ in range(30):
            if w.isconnected():
                break
            time.sleep(1)
        if w.isconnected():
            for _ in range(3):
                try:
                    ntptime.settime()  # sets the clock to UTC
                    clock_is_utc = True
                    lost = 0
                    ok = True
                    break
                except Exception:
                    time.sleep(2)
        else:
            print("Could not join the Wi-Fi", WIFI_NAME)
        w.active(False)
        off = getattr(w, "deinit", None)  # newer Picos: switch the Wi-Fi chip right off to save power
        if off and SAVE_POWER:
            off()
    except Exception as e:
        print("No internet time:", e)
    return ok


def clock_is_set():
    return time.localtime()[0] >= 2025  # a Pico that has just started thinks it is 2021


def local_now():
    # only shift to local time if the clock came from the internet; if Thonny set it, it is already local
    return time.localtime(time.time() + lost + int(A.UTC_OFFSET * 3600 if clock_is_utc else 0))


low_power = SAVE_POWER   # switched off by nap() if this Pico's sleep can't be trusted
clock_stops = False      # True if this Pico's clock stands still while it sleeps


def nap(seconds):
    # Waits, in the low-power sleep when that works. Afterwards it checks the clock really moved on:
    # some Pico software wakes at once, or stops the clock while asleep, and either would spoil the date.
    global low_power, clock_stops, lost
    if not low_power:
        time.sleep(seconds)
        return
    was_utc = clock_is_utc
    before = time.time() + lost
    try:
        import machine
        time.sleep(0.2)  # let anything being printed finish
        machine.lightsleep(seconds * 1000)
    except Exception as e:
        low_power = False
        note("Low-power sleep isn't available (%r), so staying awake instead" % e)
        time.sleep(seconds)
        return
    passed = time.time() + lost - before
    if passed >= seconds * 0.8:
        if clock_stops:
            set_clock_from_internet()
        return
    # The clock says much less time went by. Ask the internet which it was.
    if was_utc and set_clock_from_internet():
        real = time.time() - before
        if real >= seconds * 0.8:
            if not clock_stops:
                note("The clock stops while asleep, so the time is checked after every sleep")
            clock_stops = True
            return
        low_power = False
        note("Low-power sleep ended early, so staying awake instead")
        time.sleep(max(0, seconds - real))
        return
    if clock_stops:  # known to stop, and no internet just now: count the sleep by hand
        lost += seconds - passed
        return
    low_power = False
    note("Couldn't check the low-power sleep, so staying awake instead")
    time.sleep(max(0, seconds - passed))


def day_of_year(t):
    return t[7]


_panel = None  # the one panel object, kept for as long as the Pico runs


def open_panel():
    # The driver's picture memory is big (about half the Pico's memory), so it is made once and kept.
    # Making a new one for every day's picture can run the Pico out of memory on the second day.
    global _panel
    gc.collect()
    if _panel is not None:
        wake = getattr(_panel, "init", None)  # wakes the panel from its sleep
        if wake:
            wake()
        else:
            _panel = None  # no way to wake this driver: start afresh
            gc.collect()
    if _panel is None:
        import epd
        cls = getattr(epd, "EPD_7in5", None)
        if cls is None:
            for name in dir(epd):
                if name.startswith("EPD_7in5"):
                    cls = getattr(epd, name)
                    break
        _panel = cls()
        for name in ("image4Gray", "buffer_4Gray"):  # the grey-picture memory isn't used: give it back
            try:
                delattr(_panel, name)
            except Exception:
                pass
        gc.collect()
    panel = _panel
    # use the driver's own 48,000-byte picture memory so there is only one copy
    buf = None
    for name in ("buffer_1Gray", "buffer_black", "buffer", "imageblack"):
        b = getattr(panel, name, None)
        if isinstance(b, bytearray) and len(b) == W * H // 8:
            buf = b
            break
    if buf is None:
        buf = bytearray(W * H // 8)
    return panel, buf


def show(panel, buf):
    if hasattr(panel, "display"):
        try:
            panel.display(buf)
            return
        except TypeError:
            panel.display()
            return
    panel.show()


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
    panel, buf = open_panel()
    with open("analemma.bin", "rb") as f:
        f.readinto(buf)
    fb = framebuf.FrameBuffer(buf, W, H, framebuf.MONO_HLSB)
    draw_today(fb, now)
    show(panel, buf)
    if hasattr(panel, "sleep"):
        panel.sleep()  # the picture stays on the e-paper with the power off


def note(msg):
    # keeps a short diary on the Pico (analemma_log.txt) so a problem overnight can be read later in Thonny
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


def main():
    print("Pico Analemma Planner main.py version", VERSION)
    set_clock_from_internet()
    shown = None
    first = SAVE_POWER
    while True:
        if not clock_is_set():
            if not WIFI_NAME:
                print("The clock is not set. Put your Wi-Fi name and password at the top of main.py.")
            print("Leaving the picture as it is and trying again in 5 minutes.")
            nap(5 * 60)
            set_clock_from_internet()
            continue
        now = local_now()
        if now[7] != shown:
            try:
                refresh(now)
                shown = now[7]
                note("Showed %s %d" % (MONTHS[now[1] - 1], now[2]))
            except Exception as e:
                # don't stop for good: write down what went wrong and start the Pico afresh, as if re-plugged
                note("Could not draw %s %d: %r" % (MONTHS[now[1] - 1], now[2], e))
                if shown is None:
                    raise  # the very first picture failed: show the error in Thonny
                time.sleep(60)
                import machine
                machine.reset()
        if first:
            first = False
            print("Staying awake for %d seconds so Thonny can get in, then sleeping between updates." % STAY_AWAKE_AT_START)
            time.sleep(STAY_AWAKE_AT_START)
        nap(30 * 60)
        if now[3] == 3:  # about 3 am: check the internet time again
            set_clock_from_internet()


main()

# Analemma display on a FireBeetle ESP32 (battery version)

This is the same display as the Pico version, moved to a DFRobot FireBeetle ESP32 so it can run from a
battery. The board wakes once a day, a little after midnight, for about 20 seconds: it gets the time
over Wi-Fi, redraws the picture, and goes back into deep sleep.

**Status: written and tested against a pretend board and panel only. It has not yet run on a real
FireBeetle.** Expect a round or two of fixes.

## What you need

- DFRobot FireBeetle ESP32 IoT Microcontroller, board **V4.0** (DFR0478). The pin names below are for
  this board. On a FireBeetle 2 ESP32-E, IO27 is taken by a button: use 4 / D12 for CS and set
  `PIN_CS = 4` in `main.py`.
- Waveshare e-Paper Driver HAT (the small adapter board) and its 8 or 9 wire lead
- The 7.5 inch e-paper panel (unplug its ribbon from the Pico board)
- A 3.7 V lithium battery with a PH2.0 plug (optional; it also runs from USB)
- A USB cable and Thonny on the PC

## 1. Set the driver board's switches

- **Display Config: B.** Waveshare lists the 7.5 inch panel under B. If the picture looks faint or
  wrong later, slide it to A and try again.
- **Interface Config: 0** (4-line SPI).

Plug the panel's ribbon into the driver board: lift the dark latch, slide the ribbon in with the
contacts facing the board's contacts, and press the latch down.

## 2. Wire the driver board to the FireBeetle

Do this with the USB cable and battery unplugged. Match each wire by the name printed on the driver
board, and each FireBeetle pin by the number printed on the FireBeetle.

| Driver board | FireBeetle pin | What it is |
|---|---|---|
| VCC | 3V3 | power for the driver board |
| GND | GND | ground |
| DIN | MOSI / IO23 | picture data |
| CLK | SCK / IO18 | clock for the data |
| CS | IO27 / D4 | chip select |
| DC | IO25 / D2 | data or command |
| RST | IO26 / D3 | reset |
| BUSY | IO13 / D7 | the panel says "wait" |
| PWR (only on newer boards) | IO4 | lets the FireBeetle switch the panel's power off while it sleeps |

If your lead has a ninth wire marked PWR, connect it to IO4: the script switches the panel's power on
only while it redraws, which saves the battery. (PWR can go to 3V3 instead, which leaves the panel
powered all the time; then set `PIN_PWR = None` in `main.py`.) Left unconnected, the panel stays off.
Do not use the FireBeetle's VCC pin: it carries the USB or battery voltage, not 3.3 V.

The pin names in the table are from memory of DFRobot's pinout picture. Go by the **IO numbers**
printed on your board; if a label differs but the number matches, the number wins.

If you would rather use different pins, change the `PIN_...` numbers near the top of `main.py`.

## 3. Put MicroPython on the FireBeetle (once)

1. Plug the FireBeetle into the PC. If Windows doesn't show a new COM port, install the CH340 driver
   from DFRobot's page for the board.
2. In Thonny: **Tools > Options > Interpreter**. Choose **MicroPython (ESP32)**.
3. Click **Install or update MicroPython (esptool)**. Pick the FireBeetle's port, family **ESP32**,
   variant **Espressif ESP32 / WROOM**, the newest version, then **Install**. It takes about a minute.
4. Close the box. Thonny's Shell should show `MicroPython ... ESP32` and `>>>`.

If the install stops at "Connecting......" with "Wrong boot mode detected", put the board in download
mode by hand. If the board has a button marked **BOOT**, hold it down, click Install, and let go once
it starts writing. If it has no BOOT button, push a jumper wire between **IO0** and **GND**, press
**RST**, and click Install again; when it finishes, pull the wire out and press RST.

## 4. Copy the three files

1. In the planner web page, make the picture as before and download **analemma.bin** and
   **analemma_data.py**. They are the same files the Pico uses.
2. Open the FireBeetle's `main.py` (this folder) in Thonny and fill in your Wi-Fi name and password
   near the top. The ESP32 only uses 2.4 GHz Wi-Fi.
3. Save all three to the board: **File > Save as > MicroPython device**, with the names `main.py`,
   `analemma.bin` and `analemma_data.py`. No `epd.py` is needed.

## 5. Run it

Press the green Run button. The Shell should show the version, and after about 10 seconds the panel
should flash and show the analemma with today's date. Then it says it is staying awake for 60 seconds
and goes to sleep until just after midnight.

- **Picture is a negative (white on black)?** Change `FLIP_BLACK_WHITE = False` to `True`.
- **Nothing on the panel?** Check the PWR wire, the ribbon latch, and the Display Config switch.
- **"the panel stayed busy"?** Check the BUSY and RST wires.
- The board keeps a diary in `analemma_log.txt`: a line for each day it draws, and any error.

## The status line

A small line along the bottom of the picture shows the battery and the Wi-Fi address, for example
`Batt 62% 3.86V  IP 192.168.1.137`. Set `STATUS_LINE = False` in `main.py` to hide it, or
`STATUS_SIZE = 2` for bigger letters. It is drawn on a blank strip about 2 mm high, so it covers
anything the picture had right at the bottom edge.

- **Battery.** The percentage is worked out from the battery's voltage, so it is a rough guide. On
  USB it reads about 100%. On the FireBeetle ESP32 V4.0 the battery is not connected to the
  measuring pin (A0 / IO36) as it comes: two tiny pads on the board, R10 and R11, are left empty at
  the factory, and the board does not label them. The easy way round is two equal resistors on the
  pins instead (1 MΩ each, or anything from about 470 kΩ): one from **VCC** to **A0** and one from
  **A0** to **GND**. Until then the line shows `Batt ?` (or a nonsense figure). Set
  `PIN_BATTERY = None` to leave the battery out of the line.
- **IP address.** This is the address your router gave the board the last time it joined the Wi-Fi.
  The board is only on the Wi-Fi for a few seconds a day, so nothing answers at that address the rest
  of the time; it mainly shows that the Wi-Fi worked.

## Getting back in with Thonny

While the board sleeps, Thonny can't reach it. Press the **RST** button on the FireBeetle, then press
**Stop** in Thonny within 60 seconds.

## Battery

- Plug a 3.7 V lithium battery into the PH2.0 socket. **Check the plug's red wire lines up with the +
  mark on the board first**: batteries from other makers are sometimes wired the other way round, and
  a reversed battery can damage the board. USB charges the battery.
- An independent test measured this board at about 0.01 mA in deep sleep (lucidar.me, DFR0478).
- The driver board draws a little of its own while the FireBeetle sleeps. How much is not yet
  measured.

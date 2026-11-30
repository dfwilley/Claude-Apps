# Analemma display on a FireBeetle ESP32 (battery version)

This is the same display as the Pico version, moved to a DFRobot FireBeetle ESP32 so it can run from a
battery. The board wakes once a day, a little after midnight, for about 20 seconds: it gets the time
over Wi-Fi, redraws the picture, and goes back into deep sleep.

**Status: written and tested against a pretend board and panel only. It has not yet run on a real
FireBeetle.** Expect a round or two of fixes.

## What you need

- FireBeetle ESP32 (this guide uses the pin labels of the FireBeetle 2 ESP32-E; the original FireBeetle
  ESP32 has the same GPIO numbers)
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
| DIN | 23 / MOSI | picture data |
| CLK | 18 / SCK | clock for the data |
| CS | 4 / D12 | chip select |
| DC | 25 / D2 | data or command |
| RST | 26 / D3 | reset |
| BUSY | 13 / D7 | the panel says "wait" |
| PWR (only on newer boards) | 3V3 | switches the panel's power on |

If your lead has a ninth wire marked PWR, it must go to 3V3 as well, or the panel stays off. Both VCC
and PWR go to 3V3, so you may need to join them. Do not use the 5 V (VCC/USB) pin.

If you would rather use different pins, change the `PIN_...` numbers near the top of `main.py`.

## 3. Put MicroPython on the FireBeetle (once)

1. Plug the FireBeetle into the PC. If Windows doesn't show a new COM port, install the CH340 driver
   from DFRobot's page for the board.
2. In Thonny: **Tools > Options > Interpreter**. Choose **MicroPython (ESP32)**.
3. Click **Install or update MicroPython (esptool)**. Pick the FireBeetle's port, family **ESP32**,
   variant **Espressif ESP32 / WROOM**, the newest version, then **Install**. It takes about a minute.
4. Close the box. Thonny's Shell should show `MicroPython ... ESP32` and `>>>`.

If the install stops at "Connecting......" with "Wrong boot mode detected", put the board in download
mode by hand: push a jumper wire between **0 / D5** and **GND**, press **RST**, and click Install
again. When it finishes, pull the wire out and press RST. (The ESP32-E has no BOOT button.)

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

## Getting back in with Thonny

While the board sleeps, Thonny can't reach it. Press the **RST** button on the FireBeetle, then press
**Stop** in Thonny within 60 seconds.

## Battery

- Plug a 3.7 V lithium battery into the PH2.0 socket. **Check the plug's red wire lines up with the +
  mark on the board first**: batteries from other makers are sometimes wired the other way round, and
  a reversed battery can damage the board. USB charges the battery.
- For the lowest sleep current on the FireBeetle 2 ESP32-E, cut the small "low power" solder pad.
  DFRobot says this saves about 0.5 mA; it also turns off the coloured light when on battery.
- The driver board draws a little of its own while the FireBeetle sleeps. How much is not yet
  measured.

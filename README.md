# DDR3L Byte-Lane Routing

**Layout estimate · 800 MT/s.** Tuning eleven DDR3L low-byte nets reduced the estimated flight-time spread from 34.45 ps to 3.76 ps. The complete x16 design still has 99 unconnected items.

[Visual case study](https://soramax.xyz/hardware/ddr/) · [Reproduce](#reproduce) · [Results](#results) · [All hardware projects](https://soramax.xyz/hardware/)

[![Same-scale before and after routing with DQ0 in amber and DQ1 in turquoise.](docs/images/lane.svg)](docs/images/lane.svg)

*Look for the added bends in the tuned routes. DQ0 stays on top while DQ1 uses two through vias.*

## What does a layer change cost in flight time?

An AM3358 processor connects to one x8 memory footprint through eight data nets, a mask and a differential strobe. A single planar length rule misses part of that path. Seven signals change layers twice, while four stay on the top layer.

The [path checker](audit.py) traverses the [baseline](raw/baseline.json) and [tuned geometry](raw/lane.json) under the same [stack assumptions](constraints.yaml). The estimate assigns 5.593 ps/mm to surface traces and 6.836 ps/mm to vias. Equal physical lengths therefore leave a measurable difference in the model.

A Python checker follows each KiCad route from ball to ball, rejects branches and opens, then adds 1.511 mm per through via. After tuning, all eleven modeled paths round to 48.10 mm. Their planar copper lengths still differ by up to 3.022 mm, so the planar-only check fails.

## Results

The spread is the maximum minus minimum of eleven modeled flight times. Package delays are unknown. The comparison uses the same scale and excludes the independent clock placement and fault copy.

| Geometry | Before | Tuned |
| --- | --- | --- |
| Path spread with vias | 6.831 mm | <0.001 mm |
| Planar spread | 9.853 mm | 3.022 mm |
| Flight-time spread | 34.45 ps | 3.76 ps |
| DQ1 via length | 2 vias | 3.022 mm total |

[Before](reports/baseline.csv) · [After](reports/lane.csv) · [Full-design opens](reports/opens.csv)

Adding 4.83 mm to DQ0 in a fault copy left local design-rule checks clean. The path checker caught the excess length. A separate clock study moved the processor to meet segment limits, so its clock routes cannot be combined with this byte lane as drawn.

[![Eleven pairs of estimated flight times before and after tuning cluster into two tuned groups.](docs/images/delay.svg)](docs/images/delay.svg)

*The two green columns reflect different assumed propagation speeds through vias and along traces.*

## Reproduce

Expect 11 paths per layout, the two spreads above and 99 opens in the integration report. These are KiCad coordinate exports. The check recomputes the low-byte paths and reads the integration count separately. It does not run a board-level timing sign-off.

From the repository root, use an activated Python 3.11.9 environment and Node.js 24.22.0.

~~~sh
python verify.py
node figures.mjs
~~~

[Verification](verify.py) prints results to the terminal. The [plot script](figures.mjs) rebuilds the SVG figures in [docs/images](docs/images).

## What remains open

Partial six-layer layout with modeled board delays. The x16 integration design still has 99 unconnected items.

Reconcile processor placement and reroute the data lane before completing the second byte and shared nets. Package timing, extracted interconnect, eye diagrams and a boot test remain open. No board was fabricated.

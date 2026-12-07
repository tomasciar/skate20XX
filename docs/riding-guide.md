# Riding guide

[Play skate20XX](https://skate20xx.com/) · [Back to the game README](../README.md)

## Speed and stance

Gravity does most of the work downhill. Push with **W** to get moving on flat ground. Hold **Space** to tuck and reduce drag, then release to jump. Gentle carves preserve speed. A deep carve scrubs some of it away, and holding **S** turns the board sideways to brake. Immediately after releasing **S**, tap **D** to come out regular or **A** to come out switch.

**R** gives two seconds of downhill thrust, followed by six seconds of recharge. It works during an ollie, along a rail and while riding switch. The HUD shows when it is ready again.

## Board tricks

Once both sets of wheels are in the air, press **Shift** with an arrow or a pair of arrows. Tap the direction for a single trick. Keep the chord held for up to four rotations, and release early enough to catch the deck.

| Direction with Shift | Trick | Single |
| --- | --- | ---: |
| ↑ | Pop Shove-It | 150 |
| ↓ | FS 180 | 150 |
| ← | Kickflip | 200 |
| → | Heelflip | 200 |
| ↖ or ↙ | Varial Flip | 350 |
| ↗ or ↘ | Hardflip | 400 |

Double, triple and quadruple board tricks are worth **2.5×**, **4.5×** and **7×** their single. Tap a fresh chord as the first trick finishes to chain into the next. If the deck is still turning when it hits the ground, the air is lost.

## Spins, flips and grabs

**A** and **D** spin the rider and board together in the air. Try a 180 and land switch. For a whole-body flip, press **Space** after takeoff to enter flip mode. **W** frontflips, **S** backflips and **A / D** barrel roll. Combine a pitch and a roll for a corkscrew. Press **Space** again to hold the current tilt and regain spin controls.

For a grab, hold an arrow in the air with **Shift** released. Choose the direction relative to the rider on screen. A grab stays locked through a spin until you release the arrow. Allow time to let go and align the deck before touchdown.

On the ground, hold **↑** for a nose manual or **↓** for a manual. **←** and **→** reach into riding grabs. Let go to bank the points from a clean hold.

## Rails, ledges and walls

Ollie onto a grind rail or the metal coping of a concrete ledge. The point of contact determines what you catch.

| Approach | Position |
| --- | --- |
| Nearly parallel, both trucks over the rail | 50-50 |
| Nearly parallel, one truck over the rail | Nosegrind on the leading truck or 5-0 on the trailing truck |
| Sideways, rail between the trucks | Boardslide |
| Sideways, rail under one end of the deck | Noseslide or tailslide |

Use **A / D** to keep the balance marker centered. Ride off the end or crouch and release **Space** to ollie out. You can also ride a broad wall briefly by approaching at speed from a bank or jump and brushing it at a shallow angle. An ollie releases you from the wall.

## Landing and scoring

Line up the board with its direction of travel before the wheels touch down. Landing switch counts. On a firm touchdown, alignment within **5°** earns **Perfect**, and within **15°** earns **Clean**. A bail drops the points still riding on the current trick. Banked points count toward your best. After a crash you recover in the center lane near the fall, with a fresh score. **Tab** takes you all the way back to the start.

| Action | Points |
| --- | ---: |
| Downhill distance | 1 per metre |
| 50-50 grind | 5 per metre |
| Manual / riding grab | 2 / 0.5 per metre, on top of distance |
| Air grab held at least 0.15 seconds | 100 + 300 per second held, up to 2 seconds |
| Frontflip, backflip or barrel roll | 600 |
| Corkscrew | 1,000 |

Each additional trick in the same air adds **0.25×** to its combo multiplier, up to **3×**. The landing then multiplies the result by **1.2×** for Clean or **1.5×** for Perfect. For example, a single kickflip and heelflip in the same air start at 400 points. The two-trick multiplier takes that to 500, and a Perfect landing banks **750**. [Full scoring rules](../src/player/score.ts)

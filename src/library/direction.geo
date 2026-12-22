# Direction
#
# When do two lines run the same way? Lines that never meet are parallel, and a line is taken as
# parallel to itself. Equal alternate angles make lines parallel without any postulate, and so do equal
# corresponding angles; and through a point off a line there is a parallel to it. All of this holds in
# the hyperbolic plane too. That parallels make equal alternate angles, and that two lines running the
# same way as a third run the same way as each other, is Euclid's fifth postulate, on a page of its own.
#
# Two points off a line are on the same side of it or on opposite sides (Order): the segment between
# them crosses the line at some point, or it does not.

# ── the same direction: on pairs of points, each pair naming a line

# Line a-b runs the same way as line c-d: they are parallel, or one line. (A pair of equal points names
# no line, and has the same direction only as another such pair.)
parallel a b a b: -
parallel c d a b: parallel a b c d

# The same line read backwards.
parallel b a c d: parallel a b c d

# ── equal points may be exchanged

parallel x b c d: parallel a b c d, eq-point x a
parallel a x c d: parallel a b c d, eq-point x b
parallel a b x d: parallel a b c d, eq-point x c
parallel a b c x: parallel a b c d, eq-point x d

# ── lines

# Any two points of a line name it.
parallel a b a c: collinear a b c, distinct a b, distinct a c

# So a line runs the same way whichever two of its points name it: c-d and c-e, with e on the line c-d,
# are one line. In Euclid's plane this follows from the rule above and I.30 (The parallel postulate);
# without the postulate nothing would say it, so it is said here, and holds in the hyperbolic plane too.
parallel a b c e: parallel a b c d, collinear c d e, distinct c d, distinct c e

# Two lines through one point that run the same way are one line.
collinear a b c: parallel a b a c

# So a line through d running the same way as a-b, and through c off a-b, keeps d off a-b too.
triangle a b d: parallel a b d c, triangle a b c, distinct d c

# And on the same side of a-b as c: a segment from c to d across a-b would meet it, and lines running
# the same way never meet. (The contrapositive of Pasch's crossing, written by hand.)
same-side c d a b: parallel a b d c, triangle a b c

# ── alternate angles

# Equal alternate angles make parallels (Euclid I.27): the line e-f crosses e-a at e and f-d at f, with
# a and d on opposite sides of it, and the angles a-e-f and d-f-e are equal. No postulate is needed:
# this holds in hyperbolic geometry too.
parallel e a f d:
    eq-angle a e f d f e
    other-side a d e f
    distinct e f
    distinct e a
    distinct f d

# ── corresponding angles, and angles on the same side
#
# Below, the line e-g crosses e-a at e and f-d at f, in the order e, f, g, and d is on the same side of
# it as a. The line d-f continued past f to x has x on the far side from d, and so from a.

# Equal corresponding angles make parallels, and so do angles on the same side that together make a
# straight line (I.28). Euclid proves them from I.27, without the postulate, and so does the engine:
# I.27 makes e-a run the same way as f-x, and f-x is the line f-d (the lines section above).
? parallel e a f d:
    eq-angle a e f d f g
    between e f g
    between d f x
    same-side a d e f
    triangle a e f
    distinct f d
    distinct f x
    distinct f g
? parallel e a f d:
    supplementary a e f e f d
    between d f x
    same-side a d e f
    triangle a e f
    distinct f d
    distinct f x

# ══ The parallel through a point ═════════════════════════════════════════════════════════════════

# The parallel to a-b through p (Euclid I.31): copy the angle a-b-p to p, on the far side of b-p from a.
# Then a-b-p and q-p-b are equal alternate angles. Its q is p moved as b is moved from a: the same
# construction translates the segment a-b to p. p is off the line a-b: the crossing of a-q with b-p puts
# a and q on opposite sides of b-p only when a is off it.
parallel-through a b p q:
    triangle a b p
    copy-angle a b p p b q
    between a m q
    collinear b m p

? parallel a b p q: parallel-through a b p q
? eq-length p q a b: parallel-through a b p q

# Circles and the first constructions
#
# Circles, and the first constructions: the equilateral triangle, the rhombus, the midpoint, doubling
# and marching a segment, the regular hexagon. Then constructions built from those: reflection,
# Euclid's I.2 and I.3, the midpoint with a compass alone, the circumcentre.

# ══ Circles ══════════════════════════════════════════════════════════════════════════════════════

# The circle about a through b passes through c.
circle a b c: eq-length a b a c

# Points on one circle are equally far from its centre.
? eq-length o p o q: circle o a p, circle o a q

# Where two circles meet, where two lines meet, where a circle meets a line.
circle-circle-intersection o a p b i:
    circle o a i
    circle p b i

line-line-intersection a b c d i:
    collinear a b i
    collinear c d i

circle-line-intersection o a b c i:
    circle o a i
    collinear b c i

# ══ Constructions ════════════════════════════════════════════════════════════════════════════════

# The equilateral triangle on a-b (Euclid I.1): c is where the circle about a through b meets the
# circle about b through a.
eq-triangle a b c:
    circle a b c
    circle b a c

# All three sides are equal, and that is all it takes.
? eq-length a b b c: eq-triangle a b c
? eq-length a c b c: eq-triangle a b c
? eq-triangle a b c: eq-length a b a c, eq-length a b b c
? eq-triangle b c a: eq-triangle a b c

# Two equilateral triangles on a-b, on opposite sides of it: they make a rhombus a-c-b-d.
vesica a b c d:
    eq-triangle a b c
    eq-triangle a b d
    other-side c d a b

# Its four sides are equal.
? eq-length a c b d: vesica a b c d
? eq-length a c a d: vesica a b c d
? eq-length c a c b: vesica a b c d

# The midpoint of a-b. It is where a-b meets the rhombus's other diagonal c-d; proving that needs
# angles (Angle).
midpoint m a b:
    between a m b
    eq-length a m m b

# Doubling a-b: extend it beyond b by its own length.
double a b c:
    circle b a c
    between a b c

# Doubling and the midpoint are the same thing seen from either end.
? midpoint b a c: double a b c
? double a b c: midpoint b a c

# Doubling a segment between distinct points gives a new point.
? distinct a c: double a b c, distinct a b

# Marching a compass along a line: five equally spaced points.
march a b c d e:
    double a b c
    double b c d
    double c d e

# The steps are equal, and two steps make a double step (common notion 2).
? eq-length a b d e: march a b c d e
? eq-length a c c e: march a b c d e
? eq-length a c b d: march a b c d e

# If the first step goes somewhere, the points are in order along the line.
? between a c e: march a b c d e, distinct a b
? between a b e: march a b c d e, distinct a b

# The regular hexagon in the circle about o through a: step the radius around the circle. Each new
# vertex is where the circle meets the circle about the last vertex, at the point other than the one
# before. Every other vertex lies inside the angle at o that its neighbours make (b inside a-o-c,
# d inside c-o-e): true of the figure, and said here since to derive it needs a comparison of sizes.
hexagon o a b c d e f:
    eq-triangle o a b
    eq-triangle o b c
    distinct c a
    eq-triangle o c d
    distinct d b
    eq-triangle o d e
    distinct e c
    eq-triangle o e f
    distinct f d
    same-side b a o c
    same-side b c o a
    same-side d c o e
    same-side d e o c

# Every vertex is on the circle, and every side is a radius.
? circle o a f: hexagon o a b c d e f
? eq-length e f o a: hexagon o a b c d e f
#
# That the sixth side, f-a, is a radius too is true, as the figure shows, but the proof needs angles.

# ══ Constructions on constructions ═══════════════════════════════════════════════════════════════
#
# Each of these is built from the ones before, so its figure has layers: its own lines and circles
# in front, the constructions it uses fainter behind, and theirs fainter still.

# The reflection of p in the line a-b: where the circle about a through p meets the circle about b
# through p again.
reflect a b p q:
    circle a p q
    circle b p q
    distinct p q

# a and b are each as far from q as from p.
? eq-length a p a q: reflect a b p q
? eq-length b p b q: reflect a b p q

# Placing at a a segment equal to b-c, with a compass that collapses when lifted (Euclid I.2). Build
# the equilateral triangle a-b-d, extend d-b to g on the circle about b through c, then extend d-a
# to l on the circle about d through g. Our compass carries lengths, so the book does not need
# this; it shows that Euclid's weaker compass does just as well.
transfer a b c l:
    eq-triangle a b d
    between d b g
    circle b c g
    between d a l
    circle d g l

# d-l and d-g are equal and so are d-a and d-b, so what is left, a-l and b-g, are equal
# (common notion 3); and b-g is b-c.
? eq-length a l b c: transfer a b c l

# Cutting off from a-d a segment a-e equal to b-c (Euclid I.3): transfer b-c to a, then swing it
# onto a-d. Three layers deep: this, the transfer, and the equilateral triangle inside that.
cut a b c d e:
    transfer a b c l
    circle a l e
    between a e d

? eq-length a e b c: cut a b c d e

# The midpoint of a-b with a compass alone (Mohr and Mascheroni). Step the radius three times around
# the circle about b to c, opposite a. The circle about c through a meets the circle about a through
# b at d and e; the circles about d and e through a meet again at m, the midpoint. Proving that
# needs similar triangles (Proportion); for now, see it.
compass-midpoint a b m:
    eq-triangle b a p
    eq-triangle b p q
    distinct q a
    eq-triangle b q c
    distinct c p
    circle c a d
    circle a b d
    circle c a e
    circle a b e
    distinct d e
    circle d a m
    circle e a m
    distinct m a

# Where the second diagonals of the rhombuses on a-b and on b-c meet: the centre of the circle through
# a, b and c. That o is as far from a as from b needs congruent triangles (Angle); drag a, b or c and
# watch it hold.
circumcentre a b c o:
    vesica a b p q
    vesica b c r s
    line-line-intersection p q r s o

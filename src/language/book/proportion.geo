# Proportion
#
# Euclid's sixth book, from its axioms (Ratio): parallels cut lines proportionally, a triangle's
# midpoints and medians, similar triangles, the mean proportional.

# ══ Parallels and midpoints ══════════════════════════════════════════════════════════════════════

# Two lines parallel to the side b-c of a triangle, d-e and then f-g, cutting a-b and a-c.
three-parallels a b c d e f g:
    triangle a b c
    between a d f
    between d f b
    between a e g
    between e g c
    parallel d e b c
    parallel f g b c

# Parallels cut any two lines proportionally: the pieces between them are in one ratio.
? eq-ratio d f f b e g g c: three-parallels a b c d e f g

# The midpoints d and e of two sides of a triangle.
midsegment a b c d e:
    triangle a b c
    midpoint d a b
    midpoint e a c

# The line joining them is parallel to the third side (the midline of Parallelograms, here by
# ratios), and half as long: d-e is to b-c as a-d to a-b.
? parallel d e b c: midsegment a b c d e
? eq-ratio d e b c a d a b: midsegment a b c d e

# ══ Similar triangles ════════════════════════════════════════════════════════════════════════════

# The medians a-d and b-e of a triangle, crossing at g.
medians a b c d e g:
    triangle a b c
    midpoint d b c
    midpoint e c a
    between a g d
    between b g e

# They cut each other in one ratio, that of the half side to the side: g-d to g-a as c-d to c-b, one to
# two (the triangles g-d-e and g-a-b are alike, their sides parallel).
? eq-ratio g d g a c d c b: medians a b c d e g

# Two chords a-b and c-d of the circle about o, crossing at p.
crossing-chords o a b c d p:
    circle o a b
    circle o a c
    circle o a d
    between a p b
    between c p d

# The parts of one are in the ratio of the parts of the other, reversed (III.35: the rectangles under
# the parts are equal): the triangles p-a-c and p-d-b are alike, by the angles in a circle.
? eq-ratio p a p c p d p b: crossing-chords o a b c d p

# The line a-d halving the angle at a of the triangle a-b-c, meeting b-c at d; and the point its proof
# needs, e, where the parallel to it through c meets b-a continued.
bisector-cut a b c d e:
    triangle a b c
    eq-turn a b a d a d a c
    between b d c
    between b a e
    parallel a d e c

# It cuts b-c in the ratio of the sides (VI.3): a-c-e is isosceles, its base turns mirror images, and
# a-d cuts b-e and b-c alike.
? eq-ratio b d d c a b a c: bisector-cut a b c d e

# ══ The mean proportional ════════════════════════════════════════════════════════════════════════

# The semicircle on a-b about o, a point c on it, and the foot d of the perpendicular from c to a-b.
mean-proportional a b o c d:
    circle o a c
    circle o a b
    between a o b
    between a d b
    right c d a

# c-d is the mean proportional between a-d and d-b (VI.13): a-d is to d-c as d-c is to d-b. Ruler and
# compass take square roots.
? eq-ratio a d d c d c d b: mean-proportional a b o c d

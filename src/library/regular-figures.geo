# Regular figures
#
# Euclid's fourth book, and where it was heading: figures with equal sides and equal angles, drawn
# in a circle.

needs one-line lines-go-on-for-ever one-perpendicular parallels-and-angles right-angles-as-turns similar-triangles

# ── the square

# Two diameters at right angles (IV.6).
inscribed-square o a b c d:
    circle o a b
    circle o a c
    circle o a d
    between a o c
    between b o d
    right a o b

? eq-length a b b c: inscribed-square o a b c d
? right a b c: inscribed-square o a b c d

# ── the hexagon

# Step the radius round the circle (IV.15): five equilateral triangles about o, each on the far
# side of the last.
hexagon o a b c d e f:
    equilateral o a b
    equilateral o b c
    other-side a c o b
    equilateral o c d
    other-side b d o c
    equilateral o d e
    other-side c e o d
    equilateral o e f
    other-side d f o e

# The sixth side closes it. The sides b-c and c-d are parallel to o-a and o-b; so a, o and d are
# in one line, and so are b, o, e and c, o, f.
? equilateral o f a:
    hexagon o a b c d e f
    # proof: for the reader
    ? parallel o a b c
    ? parallel o d b c
    ? collinear a o d
    ? parallel o c d e
    ? parallel o f d e
    ? collinear c o f
    ? other-side a d o c
    ? eq-angle f o a c o d
    ? eq-length f a c d

# ── the pentagon

# a-b cut at c so that the whole is to the greater part as the greater to the less (II.11, VI.30).
# At b stands b-d, half of a-b; the circle about d through b meets the line a-d at e and f; and
# a-c is a-e.
golden-section a b c m d e f:
    right a b d
    midpoint m a b
    eq-length b d b m
    between a e d
    eq-length d e d b
    between e d f
    eq-length d f d b
    between a c b
    eq-length a c a e

? eq-ratio a b a e a f a b: golden-section a b c m d e f
? eq-ratio a b a c a c c b: golden-section a b c m d e f

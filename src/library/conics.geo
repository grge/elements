# Conics
#
# The shadow of a circle: an ellipse, a parabola or a hyperbola; or two lines, when the light is
# in the circle's plane. Five points fix one, and the sixth is found with a straight edge. Pascal
# was sixteen (1639).

needs pappus

# Six points on one conic, in any order.
conic b a c d e f: conic a b c d e f
conic b c d e f a: conic a b c d e f

# Two lines are a conic.
conic a b c d e f: collinear a b c, collinear d e f

# The six sides of a hexagon a-b-c-d-e-f, no three of whose corners in a row are on one line,
# cross two by two.
hexagon-crossings a b c d e f p q r:
    meet p a b d e
    meet q b c e f
    meet r c d f a
    triangle a b c
    triangle b c d
    triangle c d e
    triangle d e f
    triangle e f a
    triangle f a b
    triangle a b d
    triangle b c e
    triangle c d f

# Pascal's line: in a conic, the three crossings are on one line. And if they are, the six are on
# a conic.
collinear p q r: conic a b c d e f, hexagon-crossings a b c d e f p q r
conic a b c d e f: collinear p q r, hexagon-crossings a b c d e f p q r, distinct p q, distinct q r, distinct p r

# Five points, no three on a line, fix a conic.
conic b c d e f g: conic a b c d e f, conic a b c d e g, four-points a b c d, four-points a b c e, four-points a d e b, four-points c d e a, four-points b c d e

# ── propositions

# Pappus's theorem is Pascal's for two lines.
? collinear p q r: collinear a c e, collinear b d f, hexagon-crossings a b c d e f p q r

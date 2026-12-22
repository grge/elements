# Circles are conics
#
# So what is true of conics is true of circles: here, Pascal's theorem as he first had it.

needs points-on-a-circle conics

conic a b c d e f: concyclic a b c d, concyclic a b c e, concyclic a b c f, distinct a b, distinct b c, distinct a c

# ── propositions

? collinear p q r: concyclic a b c d, concyclic a b c e, concyclic a b c f, hexagon-crossings a b c d e f p q r

# Four points
#
# Four points, no three on a line, have six lines through them, which cross again in three more
# points. Projective geometry begins here: the figure needs nothing but a straight edge.

needs lines

# p, q and r are where opposite sides cross: the diagonal points.
quadrangle a b c d p q r:
    four-points a b c d
    meet p a b c d
    meet q a c b d
    meet r a d b c

# ── propositions

# The corners may be taken in any order, and the diagonal points change places.
? quadrangle b a c d p r q: quadrangle a b c d p q r
? quadrangle a c b d q p r: quadrangle a b c d p q r

# A diagonal point is off the other sides.
? triangle p a c: quadrangle a b c d p q r
? triangle p q a: quadrangle a b c d p q r

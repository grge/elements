# Separation
#
# On a line that closes up there is no between: go far enough one way and you come back the other.
# Four points are the fewest that have an order. Two of them separate the other two, if to go from
# one of these to the other you must pass one of those.

needs harmonic-points

# a and c separate b and d.
separate c a b d: separate a c b d
separate b d a c: separate a c b d
collinear a b c: separate a c b d
distinct a b: separate a c b d
distinct a c: separate a c b d

# If one pair separates the other, no other pairing does.
false: separate a c b d, separate a b c d

# Five points in order round the line.
separate a d b e: separate a c b d, separate a d c e
separate a c b e: separate a c b d, separate a d c e

# Every view of the points keeps it, for the cross-ratio knows it: it is less than nothing.
separate e g f h: separate a c b d, eq-cross-ratio a b c d e f g h

# Harmonic points separate each other.
separate a b c d: harmonic a b c d

# ── propositions

? separate d b c a: separate a c b d

# The line through two diagonal points meets the other sides on either side of one of them.
? separate p q x y:
    quadrangle a b c d p q r
    meet x p q a d
    meet y p q b c
    # proof: for the reader
    ? harmonic p q x y

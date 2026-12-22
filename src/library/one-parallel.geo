# One parallel
#
# Through a point off a line there is only one parallel to it. This is Euclid's fifth postulate,
# in the words Playfair gave it. It is where the planes part: from here on is for the affine
# planes and Euclid's.

needs two-lines-meet-once parallel-lines

# Lines parallel to one line are parallel to each other (I.30).
parallel a b e f: parallel a b c d, parallel c d e f

# ── propositions

# Through c, there is one parallel to a-b.
? collinear c d e: parallel a b c d, parallel a b c e

# ── parallelograms

# A parallelogram goes round a, b, c, d, each side parallel to the one opposite.
parallelogram a b c d:
    triangle a b c
    parallel a b d c
    parallel a d b c

? triangle a c d: parallelogram a b c d
? parallelogram b c d a: parallelogram a b c d

# Three corners fix the fourth.
? eq-point d e: parallelogram a b c d, parallelogram a b c e

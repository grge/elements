# Triangles on a sphere
#
# From the north pole, two meridians meet the equator at right angles: a triangle with two right
# angles, or with three. Nothing like it fits in a flat plane.

needs curved-planes poles

# Every quarter is as long as every other, and what is as long as one is one.
eq-length a b c d: quarter-apart a b, quarter-apart c d
quarter-apart a b: quarter-apart c d, eq-length a b c d

# The lines from a pole meet its line at right angles; and two perpendiculars to a line meet at
# its pole.
supplementary p a b p a b: pole p a b
quarter-apart p a: right p a b, right p b a

# ── propositions

# A triangle with two right angles has two equal sides, each a quarter.
? eq-length p a p b: right p a b, right p b a
? pole p a b: right p a b, right p b a

# With three right angles its sides are all quarters: the eighth part of the sphere.
? equilateral a b c: right a b c, right b c a, right c a b
? right b a c: quarter-apart a b, quarter-apart b c, quarter-apart c a

# All such triangles are equal.
? eq-area a b c d e f: right a b c, right b c a, right c a b, right d e f, right e f d, right f d e

# The angle at the pole is the length it cuts on the equator.
? eq-length a b c d: pole p a b, pole q c d, eq-angle a p b c q d
? eq-angle a p b c q d: pole p a b, pole q c d, eq-length a b c d

# Both poles of a line see it at right angles: and any perpendicular to the line, continued, comes
# to them.
? collinear p a q: right p a b, right p b a, right q a b

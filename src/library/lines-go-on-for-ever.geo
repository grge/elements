# Lines go on for ever
#
# A finite line can be continued (Euclid's second postulate), and it never comes back. This is the
# part of order the sphere lacks: there a line continued far enough returns to where it began.

needs sides-of-a-line

# Finite lines that overlap join up.
between a b d: between a b c, between b c d, distinct b c

# Past a point different from a, every point is different from a.
distinct a c: between a b c, distinct a b

# Where the line through two points on opposite sides meets the line, it is between them.
between p x q: other-side p q a b, meet x a b p q

# ── propositions

? between a c d: between a b c, between b c d

# Continued past a point of the line, a finite line stays off it.
? triangle a b d: triangle a b c, between c b x, between a x d

# The diagonals of a four-sided figure that goes round cross inside both.
? between a x c: other-side a c b d, other-side b d a c, meet x a c b d

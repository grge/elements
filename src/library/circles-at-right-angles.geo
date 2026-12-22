# Circles at right angles
#
# The circles a-b-c and d-e-f cross at right angles.

needs circles-that-touch

orthogonal d e f a b c: orthogonal a b c d e f
orthogonal b a c d e f: orthogonal a b c d e f
orthogonal a c b d e f: orthogonal a b c d e f
orthogonal a b x d e f: orthogonal a b c d e f, concyclic a b c x, distinct a x, distinct b x
distinct a b: orthogonal a b c d e f

# A circle through a at right angles to another there is at right angles to every circle touching
# that one at a; and circles through a at right angles to one circle touch at a.
orthogonal a d e a p q: orthogonal a b c a p q, touch a b c d e
touch a b c d e: orthogonal a b c a p q, orthogonal a d e a p q

# ── propositions

# From a on a circle, one circle through b is at right angles to it.
? concyclic a b c d: orthogonal a b c a p q, orthogonal a b d a p q

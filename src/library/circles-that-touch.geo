# Circles that touch
#
# Two circles that meet at a and nowhere else. Through a point off a circle there is one circle
# that touches it at a given place: turn the plane about that place to infinity, and it is
# Playfair's one parallel.

needs points-on-a-circle

# The circles a-b-c and a-d-e touch at a, or are one circle.
touch a b c b c: distinct a b, distinct b c, distinct a c
touch a d e b c: touch a b c d e
touch a c b d e: touch a b c d e
touch a b c f g: touch a b c d e, touch a d e f g
touch a b x d e: touch a b c d e, concyclic a b c x, distinct a x, distinct b x
distinct a b: touch a b c d e
distinct b c: touch a b c d e

# One circle through d touches a-b-c at a.
concyclic a d e f: touch a b c d e, touch a b c d f

# ── propositions

# Circles that touch at a and share another point are one.
? concyclic a b c d: touch a b c b d

# Two circles that touch a third at one place touch each other.
? touch a b c f g: touch a d e b c, touch a d e f g

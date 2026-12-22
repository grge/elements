# Sides of a line
#
# A line divides the plane in two. Which side is a point on? Euclid reads it off the figure; here
# it is said, following the rules Avigad, Dean and Mumma found in his proofs (System E). All of it
# holds on the sphere, where a great circle divides the surface into two halves. It is what the
# projective and elliptic planes lack: there a line can be walked round.

needs between

# ── the two sides

# p and q are on one side of the line a-b; p and q are on opposite sides of it. Either says both
# are off the line.
same-side q p a b: same-side p q a b
same-side p q b a: same-side p q a b
other-side q p a b: other-side p q a b
other-side p q b a: other-side p q a b

triangle a b p: same-side p q a b
triangle a b p: other-side p q a b
same-side p p a b: triangle a b p

# Any two points of the line that define one name it.
same-side p q a c: same-side p q a b, collinear a b c, defines-a-line a c
other-side p q a c: other-side p q a b, collinear a b c, defines-a-line a c

# There are just two sides.
same-side p r a b: same-side p q a b, same-side q r a b
other-side p r a b: same-side p q a b, other-side q r a b
same-side p r a b: other-side p q a b, other-side q r a b
false: same-side p q a b, other-side p q a b

# ── crossing a line (Pasch)

# A finite line that meets the line short of its ends crosses it.
other-side p q a b: between p x q, collinear a b x, triangle a b p, distinct x q

# One that ends on the line stays on one side of it; and so does one with both ends on that side.
same-side x q a b: between p x q, collinear a b p, triangle a b x
same-side p x a b: between p x q, same-side p q a b

# One with a part across the line is across it.
other-side p q a b: between p x q, other-side p x a b

# ── inside an angle

# x is inside the angle a-b-c: on a's side of b-c, and on c's side of b-a.
inside x a b c:
    same-side x a b c
    same-side x c b a

# The line from the corner through a point inside comes out between the arms (the crossbar); and a
# point on one arm's side, with the arms across it, is inside.
other-side a c b x: inside x a b c
same-side x a b c: same-side x c b a, other-side a c b x

# ── propositions

# A point of the side a-c, short of its ends, is inside the angle at b.
? inside x a b c: triangle a b c, between a x c

# A line through one side of a triangle, short of its ends, and not through a corner, comes out
# through another (Pasch's axiom): if a and b are across it, and b and c are on one side, then a
# and c are across it.
? other-side a c p q: between a p b, triangle p q a, same-side b c p q

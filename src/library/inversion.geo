# Inversion
#
# Reflection in a circle. Every circle through a point and its image crosses the mirror at right
# angles, and circles go to circles: lines too, which are circles through infinity.

needs circles-at-right-angles

# p and q are images of each other in the circle a-b-c.
inverse q p a b c: inverse p q a b c
inverse p q b a c: inverse p q a b c
inverse p q a c b: inverse p q a b c
inverse p q a b x: inverse p q a b c, concyclic a b c x, distinct a x, distinct b x
distinct a b: inverse p q a b c

# One image; and the points of the mirror are their own.
eq-point q r: inverse p q a b c, inverse p r a b c
inverse a a a b c: distinct a b, distinct b c, distinct a c

# The circles through p and q are the ones through p at right angles to the mirror.
orthogonal p q x a b c: inverse p q a b c, distinct p q, distinct p x, distinct q x
concyclic p q x y: inverse p q a b c, orthogonal p x y a b c

# So two such circles that are not one tell the image.
inverse p q a b c: orthogonal p q x a b c, orthogonal p q y a b c, off-circle p q x y

# Angles between circles are kept: circles that touch go to circles that touch, and right angles
# to right angles.
touch e f g h i: touch a b c d j, inverse a e x y z, inverse b f x y z, inverse c g x y z, inverse d h x y z, inverse j i x y z
orthogonal e f g h i j: orthogonal a b c k l m, inverse a e x y z, inverse b f x y z, inverse c g x y z, inverse k h x y z, inverse l i x y z, inverse m j x y z

# ── propositions

? eq-point p q: inverse p q a b c, concyclic a b c p

# Two points and their images are on one circle.
? concyclic p q r s: inverse p q a b c, inverse r s a b c

# Circles go to circles. The points and their images are the corners of a box, and Miquel's
# theorem closes it.
? concyclic e f g h: concyclic a b c d, inverse a e x y z, inverse b f x y z, inverse c g x y z, inverse d h x y z

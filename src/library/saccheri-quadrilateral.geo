# Saccheri's quadrilateral
#
# Two equal perpendiculars on one base. Saccheri spent a book trying to show that the two angles
# at the top must be right (1733), and so to prove the fifth postulate. What he did show holds in
# every plane with right angles: the two are equal. In Euclid's plane they are right and the
# figure is a rectangle; in the hyperbolic plane they are less; on the sphere they are more.

needs right-angles

# The base a-b, and equal perpendiculars a-d and b-c on one side of it.
saccheri a b c d:
    right d a b
    right a b c
    eq-length a d b c
    same-side c d a b

# Its diagonals are equal, and the angles at the top are equal.
? eq-length a c b d: saccheri a b c d
? eq-angle a d c b c d: saccheri a b c d

# The line joining the middles of the base and the top is perpendicular to both.
saccheri-middle a b c d m n:
    saccheri a b c d
    midpoint m a b
    midpoint n d c

? eq-length m d m c: saccheri-middle a b c d m n
? right m n d: saccheri-middle a b c d m n
? right n m a: saccheri-middle a b c d m n

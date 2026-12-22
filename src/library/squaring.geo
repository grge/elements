# Pythagoras, and squaring a figure
#
# Where Euclid's first book is heading: the square on the hypotenuse (I.47), and any figure with
# straight sides turned into a square of the same area (I.45, II.14).

# ══ Pythagoras ═══════════════════════════════════════════════════════════════════════════════════
#
# In a right triangle, the square on the side opposite the right angle equals the squares on the other
# two sides (Euclid I.47). Euclid's proof, the windmill: the line through the right angle's vertex a,
# parallel to the sides of the square on b-c, cuts that square into two rectangles, and each equals the
# square on the side next to it. That is the theorem as this book can say it: the square cut into parts
# equal to the two squares, without adding them up.

# The windmill: Euclid's figure for Pythagoras, on a right triangle a-b-c with its right angle at a.
#
# The square a-b-f-g on a-b, its side g-a running on along a-c (which makes the right angle at a), and
# the square c-b-d-e on b-c. l is on the line through a parallel to b-d, which cuts the square on b-c
# in two (Euclid's l is where it meets the far side). The squares stand outside the triangle, and the
# angles at b add up as the proof needs: a is inside the angle f-b-c, and c inside the angle a-b-d. (That
# follows from the squares standing outside, since the angle at b is less than a right angle: a
# comparison of sizes this book does not make, so it is said.)
windmill a b c f g d e l:
    triangle a b c
    square a b f g
    between g a c
    square c b d e
    parallel b d a l
    inside a f b c
    inside c a b d

# The windmill's two triangles are equal: a-b-d and f-b-c have b-a = b-f and b-d = b-c, and their angles
# at b are each a right angle and the angle a-b-c together.
? eq-area a b d f b c: windmill a b c f g d e l

# f-b-c is half the square on a-b: it stands on f-b between the parallels f-b and g-a-c.
? eq-area f b c f b a: square a b f g, between g a c

# The square on a-b equals the rectangle on b-d that reaches the line through a parallel to b-d: their
# halves a-b-f and l-b-d are equal, for l anywhere on that line. a-b-f is f-b-c (on f-b between
# parallels), which is a-b-d (the windmill), which is l-b-d (on b-d between parallels).
? eq-area a b f l b d: windmill a b c f g d e l

# ══ Squaring a figure ════════════════════════════════════════════════════════════════════════════
#
# Euclid's culmination: any figure with straight sides can be turned into a square of the same area
# (I.45, II.14). Three constructions do it: a polygon loses a corner at a time until it is a triangle,
# a triangle becomes a rectangle, and a rectangle becomes a square.

# Dropping the corner d of a quadrilateral a-b-c-d, the triangles a-b-c and a-c-d on its diagonal a-c:
# the parallel through d to the diagonal meets b-c, continued past c, at e. The triangle a-b-e has the
# quadrilateral's area.
drop-corner a b c d e:
    triangle a b c
    triangle a c d
    parallel a c d e
    between b c e

# a-c cuts a-b-e into a-b-c, the quadrilateral's part on one side of the diagonal, and a-c-e, which
# equals its part on the other side, a-c-d: they stand on a-c between the parallels a-c and d-e.
? eq-area a c e a c d: drop-corner a b c d e

# A triangle a-b-c to a rectangle e-c-g-f (Euclid I.42, in a right angle): e halves b-c, and the
# rectangle on e-c reaches the parallel to b-c through a.
triangle-to-rectangle a b c e f g:
    triangle a b c
    midpoint e b c
    rectangle e c g f
    parallel b c f a

# The rectangle is the triangle's size: its half f-e-c stands on e-c between the parallels b-c and f-a,
# with the triangle's half a-e-c, which the median makes equal to the other half a-b-e.
? eq-area f e c a b e: triangle-to-rectangle a b c e f g

# A rectangle a-b-c-d to a square (II.14): continue a-b past b by b-c, to e; halve a-e at m; the circle
# about m through a meets c-b, continued past b, at h. The square b-h-j-k on b-h has the rectangle's
# area.
rectangle-to-square a b c d e m h j k:
    rectangle a b c d
    between a b e
    eq-length b e b c
    midpoint m a e
    circle m a h
    between c b h
    square b h j k
#
# Why it does is Pythagoras as a sum: the square on m-h is the squares on m-b and b-h together, and
# also the square on m-b and the rectangle together (II.5), so taking the square on m-b from both
# leaves the square on b-h equal to the rectangle. Two sums and a difference of them is more than a
# figure cut into its parts can say; it waits for the book to add.

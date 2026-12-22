# Quadrance
#
# The quadrance of a segment is its length squared (Wildberger's word). Quadrances add where lengths
# do not: Pythagoras says the quadrances of a right triangle's legs make its hypotenuse's. So equal
# lengths follow by adding and taking away quadrances, which the engine does with a solver once it has
# recognised, from the rules below, that sum-of-squares is a sum (logic/structure.ts). sum-of-squares is machinery:
# what follows is said in equal lengths, as Euclid says it.

# sum-of-squares a b c d e f: the quadrances of a-b and c-d together make that of e-f. The parts may be
# taken in either order, and each segment either way round.
sum-of-squares c d a b e f: sum-of-squares a b c d e f
sum-of-squares b a c d e f: sum-of-squares a b c d e f
sum-of-squares a b d c e f: sum-of-squares a b c d e f
sum-of-squares a b c d f e: sum-of-squares a b c d e f

# A segment as long as a part, or as the whole, may stand for it.
sum-of-squares x y c d e f: sum-of-squares a b c d e f, eq-length a b x y
sum-of-squares a b c d x y: sum-of-squares a b c d e f, eq-length e f x y

# The parts make one whole: two segments made of the same parts are equal. And taking away: two
# segments that make the same whole with the same part are equal.
eq-length e f g h: sum-of-squares a b c d e f, sum-of-squares a b c d g h
eq-length c d g h: sum-of-squares a b c d e f, sum-of-squares a b g h e f

# Pythagoras (I.47) in quadrances: a right angle at b makes the legs' quadrances the hypotenuse's.
# The book's I.47 is for areas (the windmill); for quadrances it is taken here, as an axiom. Said
# through right's definition (an angle equal to the one beside it along a line), not right: a clause
# here that mentioned right would put right's definition on a cycle, through equal lengths.
sum-of-squares b a b c a c: between a b d, distinct a b, distinct b d, eq-angle a b c c b d, distinct b c

# And from a quarter turn (Turns): lines through b turning to each other alike either way round,
# with a, b and c not on one line, make a right angle at b. A turn knows no sides, so this reaches
# where the angle form cannot: the right angle at the foot of a perpendicular, towards either end.
sum-of-squares b a b c a c: eq-turn b a b c b c b a, triangle a b c

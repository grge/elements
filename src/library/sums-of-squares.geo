# Sums of squares
#
# Pythagoras again, without the figure: the squares of two lengths together make the square of a
# third. It is a word for the engine more than for a reader, which adds and takes away squares
# with it; what comes out is said in equal lengths.

needs one-perpendicular

# The squares on a-b and c-d together make the square on e-f.
sum-of-squares c d a b e f: sum-of-squares a b c d e f
sum-of-squares b a c d e f: sum-of-squares a b c d e f
sum-of-squares a b d c e f: sum-of-squares a b c d e f
sum-of-squares a b c d f e: sum-of-squares a b c d e f
sum-of-squares x y c d e f: sum-of-squares a b c d e f, eq-length a b x y
sum-of-squares a b c d x y: sum-of-squares a b c d e f, eq-length e f x y

# Two parts make one whole, and one whole less one part leaves the other.
eq-length e f g h: sum-of-squares a b c d e f, sum-of-squares a b c d g h
eq-length c d g h: sum-of-squares a b c d e f, sum-of-squares a b g h e f

# Pythagoras (I.47) and its converse (I.48).
sum-of-squares b a b c a c: right a b c
supplementary a b c a b c: sum-of-squares b a b c a c, distinct a b, distinct b c

# ── propositions

? right a b c: sum-of-squares b a b c a c

# The feet of perpendiculars: if p-a and p-b are equal and the line from p meets a-b at right
# angles, so are the parts.
? eq-length m a m b: right p m a, right p m b, eq-length p a p b

# A four-sided figure with diagonals at right angles: the squares on one pair of opposite sides
# make what the squares on the other pair do; so three equal sides make the fourth.
? eq-length d a a b: right a m b, right b m c, right c m d, right d m a, eq-length a b b c, eq-length b c c d

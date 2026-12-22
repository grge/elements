# Harmonic points
#
# The cross-ratio that does not change when its first two points change places. With four points
# and a straight edge, the fourth of them is drawn from the other three; and when the last one is
# gone to infinity, the one before it is a midpoint.

needs diagonal-triangle seen-from-a-point

harmonic a b c d: eq-cross-ratio a b c d b a c d

# There is one such number.
eq-cross-ratio a b c d e f g h: harmonic a b c d, harmonic e f g h

# ── propositions

? harmonic b a c d: harmonic a b c d
? harmonic a b d c: harmonic a b c d
? harmonic c d a b: harmonic a b c d

# The fourth point is fixed by the other three.
? eq-point d e: harmonic a b c d, harmonic a b c e

# The line through two diagonal points p and q of four points meets the other two sides at x and
# y. Seen from a, the four are b, c, r and y; seen from d they are back, with p and q changed
# over.
? harmonic p q x y:
    quadrangle a b c d p q r
    meet x p q a d
    meet y p q b c
    # proof: for the reader
    ? projected a p q x y b c r y
    ? projected d p q x y c b r y
    ? eq-cross-ratio p q x y b c r y
    ? eq-cross-ratio p q x y c b r y

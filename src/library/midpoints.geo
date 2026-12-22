# Midpoints
#
# Halving and doubling. Neither needs a circle, so the affine plane has them too: the two halves
# of a finite line lie along one line.

needs length

# m is the midpoint of a-b.
midpoint m a b:
    between a m b
    eq-length a m m b

# c is a-b doubled: continued past b by its own length.
double a b c:
    between a b c
    eq-length a b b c

# Halves of equals are equal. (Euclid uses it and never says it.)
eq-length a m c n: midpoint m a b, midpoint n c d, eq-length a b c d

# ── propositions

# Doubling and halving undo each other.
? midpoint b a c: double a b c
? double a m b: midpoint m a b

# A finite line has one midpoint, and one double.
? eq-point m n: midpoint m a b, midpoint n a b
? eq-point c d: double a b c, double a b d

# Doubles of equals are equal.
? eq-length a c d f: double a b c, double d e f, eq-length a b d e

# Stepping along a line: four equal steps, and two of them make a double step.
equal-steps a b c d e:
    double a b c
    double b c d
    double c d e

? eq-length a b d e: equal-steps a b c d e
? midpoint c a e: equal-steps a b c d e, between a c e

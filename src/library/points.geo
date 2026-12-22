# Points
#
# When do two names name one point, and when are two points different? Every geometry starts here,
# and the inversive plane shares nothing else with the others but its circles.

# ── one point

# a and b are two names for one point. Whatever is said of one can be said of the other, in every
# word. That is logic rather than geometry, so no module says it: the checker supplies it for every
# word that is not defined.
eq-point a a: -
eq-point b a: eq-point a b
eq-point a c: eq-point a b, eq-point b c

# ── different points

# a and b are different points. Nothing is both: `false` marks a contradiction, and a lemma whose
# hypotheses lead to one holds of nothing.
distinct b a: distinct a b
false: eq-point a b, distinct a b

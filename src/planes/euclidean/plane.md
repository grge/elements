# The Euclidean plane

The plane of Euclid's Elements, and of paper. Through a point off a line there is exactly one line that
never meets it. Lengths, angles and areas are measured as a ruler and protractor measure them, and every
line has a direction, so turns between lines can be measured too.

In the book it goes: points and lines, order, equal lengths and angles, what one parallel gives, and
circles; then what only this plane has, rectangles and Pythagoras, the centres of a triangle and the
regular figures; inversion and the straight-edge theorems last. Each step that rests on there being only
one parallel is a module of its own (One parallel, Parallels and angles, Parallelograms), so the fifth
postulate enters at a module boundary. What does without it, most of Euclid's first twenty-six
propositions, the hyperbolic plane has too.

What the book cannot say here: anything with greater and less (Euclid's I.16 and I.20), and products of
ratios (Ceva, Menelaus, Ptolemy). Pythagoras is said as equal pieces, not as a sum.

## Figure

- `circle o a b, circle o a c, between a o b, right a c b`: the angle in a half circle is right. That is
  so only where there is one parallel.

## Models

- `euclidean`: the plane itself, drawn as it is.

## Readings

- `collinear a b c`: the points lie on one line.
- `between a b c`: b lies on the segment from a to c, ends included.
- `eq-length a b c d`: the segment a-b is as long as c-d.
- `triangle a b c`: the three points are not on one line.
- `same-side p q a b`: p and q are off the line a-b, on the same side of it.
- `other-side p q a b`: p and q are off the line a-b, on opposite sides of it.
- `distinct a b`: a and b are different points.
- `defines-a-line a b`: a and b are different points, with one line only through both; here every two
  different points have one.
- `eq-angle a b c d e f`: the angle a-b-c, at b, equals the angle d-e-f, at e; angles are measured
  without a sense, from none to a straight angle.
- `supplementary a b c d e f`: the angles a-b-c and d-e-f together make a straight angle.
- `eq-turn a b c d e f g h`: the turn from line a-b to line c-d equals the turn from line e-f to line
  g-h, turns counted anticlockwise and round a half turn.
- `eq-spread a b c d e f g h`: the spread between lines a-b and c-d, the square of the sine of the angle
  between them, equals the spread between e-f and g-h.
- `eq-area a b c d e f`: triangles a-b-c and d-e-f have the same area.
- `parallel a b c d`: lines a-b and c-d have one direction: they never meet, or are one line.
- `eq-ratio a b c d e f g h`: the length a-b is to c-d as e-f is to g-h.
- `concyclic a b c d`: the points lie on one circle; points on a line lie on none.
- `off-circle a b c d`: at least three of the points are different, and the four lie on no circle.
- `orthogonal a b c d e f`: the circle through a, b and c crosses the circle through d, e and f at right
  angles.
- `touch a b c d e`: the circle through a, b and c and the circle through a, d and e touch at a.
- `inverse p q a b c`: q is the inverse of p in the circle through a, b and c: on the ray from its centre
  through p, as far from the centre as the radius squared over the distance of p.
- `eq-cross-ratio a b c d e f g h`: a, b, c and d are on one line, and e, f, g and h on one, and the
  cross-ratio of a, b; c, d equals that of e, f; g, h.
- `separate a b c d`: the four points are on one line, and a and b separate c and d: exactly one of a
  and b lies between c and d.
- `conic a b c d e f`: the six points lie on one conic.
- `sum-of-squares a b c d e f`: the squares on a-b and c-d together make the square on e-f.

/**
 * The numbers of a finite plane: the field of 2, 3, 4 or 5 elements, its elements written 0 to q − 1. Of
 * a prime number it is arithmetic round a clock of that many hours. The field of four is not: there
 * one and one make nothing, and 2 stands for a number w with w² = w + 1 (3 is w + 1).
 */
export interface Field {
  /** How many numbers there are. */
  q: number
  add(a: number, b: number): number
  sub(a: number, b: number): number
  mul(a: number, b: number): number
  /** One over a (0 of 0). */
  inv(a: number): number
}

export type Order = 2 | 3 | 4 | 5
export const ORDERS: readonly Order[] = [2, 3, 4, 5]

const FOUR = [[0, 0, 0, 0], [0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2]]

export function field(q: Order): Field {
  const mul = q === 4 ? (a: number, b: number) => FOUR[a][b] : (a: number, b: number) => a * b % q
  return {
    q, mul,
    add: q === 4 ? (a, b) => a ^ b : (a, b) => (a + b) % q,
    sub: q === 4 ? (a, b) => a ^ b : (a, b) => (a + q - b) % q,
    inv: a => { for (let b = 1; b < q; b++) if (mul(a, b) === 1) return b; return 0 },
  }
}

// Lint fixture: exponentiation on numbers, as an operator and as an assignment.
export function powers(x: number): number {
  let y = x ** 2;
  y **= 3;
  return y;
}

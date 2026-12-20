/** "1 show", "3 shows". */
export const plural = (count: number, one: string, many = `${one}s`, shown = String(count)) =>
  `${shown} ${count === 1 ? one : many}`;

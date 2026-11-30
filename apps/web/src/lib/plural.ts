/** "1 show", "3 shows". Every count the app prints in words should go through here. */
export const plural = (count: number, one: string, many = `${one}s`, shown = String(count)) =>
  `${shown} ${count === 1 ? one : many}`;

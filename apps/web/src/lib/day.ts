/** A calendar day in the viewer's own zone, as `YYYY-MM-DD` — what "today" means to them. */
const local = (time: number) => {
  const offset = new Date(time).getTimezoneOffset() * 60_000;
  return new Date(time - offset).toISOString().slice(0, 10);
};

export const today = () => local(Date.now());
export const yesterday = () => local(Date.now() - 86_400_000);

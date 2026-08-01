import { Hono } from "hono";

const app = new Hono();

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

app.get("/api/testing", (c) => {
  return c.json({
    message: "Hellow from the backend!",
  });
});

export default app;

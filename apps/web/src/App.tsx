import { useState, useEffect } from "react";

function App() {
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/testing")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Backend error");
        }

        return res.json() as Promise<{ message: string }>;
      })
      .then((data) => setMsg(data.message))
      .catch((err) => setMsg(err.message));
  }, []);

  return (
    <main>
      <h1>This is a demo page.</h1>
      <p>This is backend msg: {msg}</p>
    </main>
  );
}

export default App;

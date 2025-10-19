import React, { useState } from "react";
import axios from "axios";

// Helper to parse lists in Gemini response
const parseLists = (text) => {
  const lines = text.split("\n");
  const parsed = [];
  let currentList = [];
  lines.forEach(line => {
    if (line.match(/^(\-|\*|\d+\.)\s+/)) {
      currentList.push(line.replace(/^(\-|\*|\d+\.)\s+/, ""));
    } else {
      if (currentList.length > 0) {
        parsed.push({ type: "list", items: currentList });
        currentList = [];
      }
      if (line.trim() !== "") parsed.push({ type: "text", content: line });
    }
  });
  if (currentList.length > 0) parsed.push({ type: "list", items: currentList });
  return parsed;
};

function App() {
  const [input, setInput] = useState("");
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    setLoading(true);
    setSections([]);

    try {
      const res = await axios.post(
        `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${process.env.REACT_APP_GEMINI_API_KEY}`,
        { contents: [{ parts: [{ text: input }] }] },
        { headers: { "Content-Type": "application/json" } }
      );

      const rawText = res.data.candidates[0].content.parts[0].text;

      // Split by headings ##
      const rawSections = rawText
        .split("##")
        .map(s => s.trim())
        .filter(s => s);

      // Parse lists inside each section
      const parsedSections = rawSections.map(sec => {
        const lines = sec.split("\n");
        const title = lines[0];
        const content = lines.slice(1).join("\n");
        return { title, content: parseLists(content) };
      });

      setSections(parsedSections);
    } catch (err) {
      console.error(err);
      setSections([{ title: "Error", content: [{ type: "text", content: "Failed to fetch response." }] }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: "50px auto", fontFamily: "Arial" }}>
      <h1 style={{ textAlign: "center" }}>🤖 Gemini Dashboard</h1>
      <form onSubmit={handleSubmit}>
        <textarea
          rows={4}
          style={{ width: "100%", padding: 10, borderRadius: 6, border: "1px solid #ccc" }}
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask Gemini..."
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: 10,
            padding: "10px 20px",
            borderRadius: 6,
            border: "none",
            backgroundColor: "#007bff",
            color: "white",
            cursor: "pointer"
          }}
        >
          {loading ? "Thinking..." : "Ask Gemini"}
        </button>
      </form>

      <div style={{ marginTop: 30 }}>
        {sections.map((sec, i) => (
          <div key={i} style={{
            backgroundColor: "#f5f5f5",
            padding: 15,
            borderRadius: 8,
            marginBottom: 15
          }}>
            <h2 style={{ color: "#007bff" }}>{sec.title}</h2>
            {sec.content.map((c, idx) =>
              c.type === "text" ? (
                <p key={idx}>{c.content}</p>
              ) : (
                <ul key={idx}>
                  {c.items.map((item, j) => <li key={j}>{item}</li>)}
                </ul>
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;

import React, { useState } from "react";

const STORAGE_KEY = "iitu_dormitory_applications";
const API_URL = "http://localhost:3001/api/analyze-document";

const CATEGORIES = [
  ["none", "No preferential category"],
  ["orphan", "Orphan / Without parental care"],
  ["disability", "Disability"],
  ["parent_disability", "Parent with disability"],
  ["kandas", "Kandas"],
  ["serpin", "Serpin Program"],
  ["altyn", "Altyn Belgi"],
  ["rural", "Rural Youth"],
  ["social", "Other social category"],
];

const INITIAL_FORM = {
  fullName: "",
  studentId: "",
  email: "",
  course: "1",
  program: "",
  registrationCity: "",
  category: "none",
};

const inputStyle = {
  width: "100%",
  padding: "12px",
  borderRadius: 9,
  border: "1px solid #cbd5e1",
  boxSizing: "border-box",
};
const labelStyle = { display: "flex", flexDirection: "column", gap: 7, fontWeight: 500 };

function getCategoryLabel(value) {
  return CATEGORIES.find(([key]) => key === value)?.[1] ?? "Not specified";
}

function readApplications() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function element(tag, value = "", styles = {}) {
  const node = document.createElement(tag);
  node.textContent = String(value ?? "Не указано");
  Object.assign(node.style, styles);
  return node;
}

function buildPDFContent(application) {
  const ai = application.aiResult || {};
  const root = document.createElement("article");
  Object.assign(root.style, {
    width: "720px", boxSizing: "border-box", padding: "32px",
    background: "#ffffff", color: "#1f2937", fontFamily: "Arial, sans-serif",
    fontSize: "13px", lineHeight: "1.55", overflowWrap: "anywhere",
  });

  const heading = (text) => root.appendChild(element("h2", text, {
    fontSize: "16px", color: "#166534", margin: "22px 0 9px",
    breakAfter: "avoid", pageBreakAfter: "avoid",
  }));
  const paragraph = (text) => root.appendChild(element("p", text || "Не указано", {
    whiteSpace: "pre-wrap", margin: "7px 0", overflowWrap: "anywhere",
  }));
  const table = (rows) => {
    const node = document.createElement("table");
    Object.assign(node.style, { width: "100%", borderCollapse: "collapse", tableLayout: "fixed" });
    rows.forEach(([key, value]) => {
      const tr = document.createElement("tr");
      tr.style.breakInside = "avoid";
      const th = element("th", key);
      const td = element("td", value || "Не указано");
      for (const cell of [th, td]) {
        Object.assign(cell.style, {
          border: "1px solid #d1d5db", padding: "8px",
          textAlign: "left", verticalAlign: "top", overflowWrap: "anywhere",
        });
      }
      th.style.width = "38%";
      th.style.background = "#f3f4f6";
      tr.append(th, td);
      node.appendChild(tr);
    });
    root.appendChild(node);
  };
  const list = (title, items) => {
    heading(title);
    if (!Array.isArray(items) || !items.length) return paragraph("Не обнаружено");
    const ul = document.createElement("ul");
    items.forEach((item) => {
      const li = element("li", item, { marginBottom: "5px", breakInside: "avoid" });
      ul.appendChild(li);
    });
    root.appendChild(ul);
  };

  root.appendChild(element("h1", "ЗАЯВЛЕНИЕ НА ЗАСЕЛЕНИЕ В ОБЩЕЖИТИЕ", {
    textAlign: "center", color: "#166534", fontSize: "21px", margin: "0 0 5px",
  }));
  root.appendChild(element("p", "Международный университет информационных технологий (IITU)", {
    textAlign: "center", margin: "0 0 20px",
  }));

  heading("1. Информация о заявке");
  table([
    ["Номер заявки", application.id],
    ["Дата подачи", new Date(application.createdAt).toLocaleDateString("ru-RU")],
    ["Статус", "Ожидает проверки администратора"],
  ]);
  heading("2. Данные студента");
  table([
    ["ФИО", application.fullName], ["Student ID", application.studentId],
    ["Email", application.email], ["Курс", application.course],
    ["Образовательная программа", application.program],
    ["Город постоянной регистрации", application.registrationCity],
  ]);
  heading("3. Заявленная категория");
  table([
    ["Категория", getCategoryLabel(application.category)],
    ...(application.category !== "none" ? [["Название приложенного файла", application.documentName]] : []),
  ]);
  if (application.category !== "none") {
    heading("4. Предварительная проверка Gemini AI");
    table([
      ["Результат", application.aiStatus], ["Тип документа", ai.documentType],
      ["Обнаруженная категория", ai.category],
      ["Группа рассмотрения", ai.priorityGroup],
      ["Выдавшая организация", ai.issuer], ["Дата документа", ai.issueDate],
    ]);
    heading("5. Объяснение Gemini AI");
    paragraph(ai.explanation);
    list("6. Подтверждающие сведения", ai.evidence);
    list("7. Недостающая информация", ai.missingInformation);
    list("8. Возможные несоответствия", ai.suspiciousDetails);
  }
  root.appendChild(element("div",
    "Заявление сформировано на основании данных студента. Оно не является официальной справкой о льготе. " +
    "Результаты AI предварительные; решение принимает уполномоченный администратор.",
    { marginTop: "22px", padding: "14px", background: "#f3f4f6", fontSize: "12px", breakInside: "avoid" }
  ));
  return root;
}

async function generatePDF(application) {
  const { default: html2pdf } = await import("html2pdf.js");
  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "fixed", inset: "0", zIndex: "99999", background: "rgba(15,23,42,.75)",
    overflow: "auto", display: "flex", justifyContent: "center", alignItems: "flex-start",
    padding: "20px 0", boxSizing: "border-box",
  });
  const content = buildPDFContent(application);
  overlay.appendChild(content);
  document.body.appendChild(overlay);

  try {
    // Capture an actually visible, measurable DOM node; off-screen nodes may yield blank PDFs.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (content.getBoundingClientRect().width < 100 || content.getBoundingClientRect().height < 100) {
      throw new Error("PDF layout is empty.");
    }
    await html2pdf().set({
      margin: 8,
      filename: `iitu-application-${application.id}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: ["tr", "li"] },
    }).from(content).save();
  } finally {
    overlay.remove();
  }
}

function ResultList({ title, items }) {
  const list = Array.isArray(items) ? items : [];
  return (
    <div style={{ marginTop: 18 }}>
      <h3>{title}</h3>
      {list.length ? <ul>{list.map((item, i) => <li key={i}>{String(item)}</li>)}</ul>
        : <p style={{ color: "#64748b" }}>No information reported.</p>}
    </div>
  );
}

export default function DormitoryApplication() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null);

  const update = (key, value) => {
    if (key === "category" && value === "none") setFile(null);
    setForm((old) => ({ ...old, [key]: value }));
    setSaved(null);
  };

  const downloadPDF = async (application) => {
    setPdfLoading(true);
    try {
      await generatePDF(application);
      setMessage("Application saved. PDF generated successfully.");
      setError("");
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError("Application is saved, but PDF generation failed: " + err.message);
    } finally {
      setPdfLoading(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (loading || pdfLoading) return;
    setError("");
    setMessage("");
    setSaved(null);

    const needsDocument = form.category !== "none";
    if (needsDocument) {
      if (!file) return setError("Please upload a supporting document.");
      if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
        return setError("Only PDF, JPG and PNG files are allowed.");
      }
      if (file.size > 8 * 1024 * 1024) return setError("Maximum file size is 8 MB.");
    }

    setLoading(true);
    setMessage(needsDocument ? "Gemini AI is analyzing your document..." : "Saving application...");
    try {
      let aiResult = null;
      if (needsDocument) {
        const payload = new FormData();
        payload.append("document", file);
        payload.append("applicationData", JSON.stringify({
          ...form, categoryLabel: getCategoryLabel(form.category),
        }));
        const response = await fetch(API_URL, { method: "POST", body: payload });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success) {
          throw new Error(data?.error || `Gemini server returned HTTP ${response.status}`);
        }
        if (!data.result || typeof data.result !== "object") {
          throw new Error("Gemini result is missing.");
        }
        aiResult = data.result;
      }

      const application = {
        ...form,
        id: crypto.randomUUID(),
        documentName: needsDocument ? file.name : null,
        status: "Pending",
        aiStatus: needsDocument ? (aiResult.status || "Manual review") : "Not required",
        aiResult,
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify([application, ...readApplications()]));
      window.dispatchEvent(new Event("applications-updated"));
      setSaved(application);
      setMessage(needsDocument ? "AI screening completed. Application saved for administrator review." : "Application saved for administrator review.");
      // PDF generation is separate: its failure must not undo a saved application.
      await downloadPDF(application);
    } catch (err) {
      console.error("Application error:", err);
      setError(err.message || "Application submission failed.");
      setMessage("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="feature-page">
      <div className="feature-heading">
        <div>
          <div className="eyebrow">STUDENT SERVICES</div>
          <h1>Apply for Dormitory</h1>
          <p>Complete the application. Supporting documents are needed only for priority categories.</p>
        </div>
      </div>

      <section className="feature-card">
        <h2>Student Information</h2>
        <form onSubmit={submit}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 18 }}>
            <label style={labelStyle}>Full Name
              <input required disabled={loading} style={inputStyle} value={form.fullName}
                onChange={(e) => update("fullName", e.target.value)} placeholder="Aliya Testova" />
            </label>
            <label style={labelStyle}>Student ID
              <input required disabled={loading} style={inputStyle} value={form.studentId}
                onChange={(e) => update("studentId", e.target.value)} placeholder="TEST-2026-001" />
            </label>
            <label style={labelStyle}>Email
              <input required type="email" disabled={loading} style={inputStyle} value={form.email}
                onChange={(e) => update("email", e.target.value)} placeholder="student@example.com" />
            </label>
            <label style={labelStyle}>Course
              <select disabled={loading} style={inputStyle} value={form.course}
                onChange={(e) => update("course", e.target.value)}>
                {[1, 2, 3, 4].map((year) => <option key={year} value={String(year)}>{year}</option>)}
              </select>
            </label>
            <label style={labelStyle}>Educational Program
              <input required disabled={loading} style={inputStyle} value={form.program}
                onChange={(e) => update("program", e.target.value)} placeholder="Information Systems" />
            </label>
            <label style={labelStyle}>Permanent Registration City
              <input required disabled={loading} style={inputStyle} value={form.registrationCity}
                onChange={(e) => update("registrationCity", e.target.value)} placeholder="Есик" />
            </label>
          </div>

          <h2 style={{ marginTop: 28 }}>Priority Category</h2>
          <label style={labelStyle}>Claimed category
            <select disabled={loading} style={inputStyle} value={form.category}
              onChange={(e) => update("category", e.target.value)}>
              {CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {form.category !== "none" && (
            <>
              <p style={{ color: "#64748b", fontSize: 13 }}>
                A claimed category is not verified until supporting evidence is reviewed.
              </p>
              <h2 style={{ marginTop: 28 }}>Supporting Document</h2>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={loading}
                onChange={(e) => { setFile(e.target.files?.[0] || null); setSaved(null); }} />
              {file && <p>Selected file: <strong>{file.name}</strong></p>}
            </>
          )}

          <button className="feature-btn" type="submit" disabled={loading || pdfLoading}
            style={{ marginTop: 20, opacity: loading || pdfLoading ? 0.6 : 1 }}>
            {loading ? "Submitting application..." : form.category === "none" ? "Submit Application" : "Submit & Verify with Gemini AI"}
          </button>
          {message && <p role="status" style={{ color: "#166534", marginTop: 16 }}>{message}</p>}
          {error && <p role="alert" style={{ color: "#dc2626", marginTop: 16 }}>{error}</p>}
        </form>
      </section>

      {saved && (
        <section className="feature-card" style={{ marginTop: 24 }}>
          <h2>{saved.category === "none" ? "Application Submitted" : "Gemini AI Screening Result"}</h2>
          <p><strong>Application ID:</strong> {saved.id}</p>
          <p><strong>Student:</strong> {saved.fullName}</p>
          <p><strong>Claimed Category:</strong> {getCategoryLabel(saved.category)}</p>
          {saved.category !== "none" ? (
            <>
              <p><strong>Document Type:</strong> {saved.aiResult?.documentType || "Not found"}</p>
              <p><strong>AI Screening Status:</strong> {saved.aiStatus}</p>
              <p><strong>Detected Category:</strong> {saved.aiResult?.category || "Not verified"}</p>
              <p><strong>Priority Group:</strong> {saved.aiResult?.priorityGroup || "Manual review"}</p>
              <p><strong>Registration City:</strong> {saved.registrationCity}</p>
              <p><strong>Application Status:</strong> {saved.status}</p>
              <h3>AI Explanation</h3>
              <p>{saved.aiResult?.explanation || "No explanation provided."}</p>
              <ResultList title="Supporting Evidence" items={saved.aiResult?.evidence} />
              <ResultList title="Missing Information" items={saved.aiResult?.missingInformation} />
              <ResultList title="Potential Inconsistencies" items={saved.aiResult?.suspiciousDetails} />
            </>
          ) : (
            <>
              <p><strong>Registration City:</strong> {saved.registrationCity}</p>
              <p><strong>Application Status:</strong> {saved.status}</p>
              <p>No priority category claimed. Document screening is not required.</p>
            </>
          )}
          <button type="button" className="feature-btn" disabled={pdfLoading || loading}
            onClick={() => downloadPDF(saved)} style={{ marginTop: 20 }}>
            {pdfLoading ? "Generating PDF..." : "Download PDF Again"}
          </button>
          <div className="info-strip" style={{ marginTop: 20 }}>
            AI findings are preliminary. An authorized administrator must verify document authenticity
            and eligibility. This generated application is not proof of a priority category.
          </div>
        </section>
      )}
    </div>
  );
}


import { jsPDF } from "jspdf";

export function downloadReceipt(payment) {
  if (payment.status !== "Paid") {
    return;
  }

  const doc = new jsPDF();

  doc.setFontSize(24);
  doc.text("TIRKEL.KZ", 20, 25);

  doc.setFontSize(12);
  doc.text("IITU Dormitory Management System", 20, 35);

  doc.setDrawColor(200);
  doc.line(20, 43, 190, 43);

  doc.setFontSize(20);
  doc.text("Payment Receipt", 20, 57);

  doc.setFontSize(12);

  const rows = [
    ["Receipt ID", String(payment._id)],
    ["Accommodation", payment.title],
    ["Amount", `${payment.amount.toLocaleString("en-US")} KZT`],
    ["Payment provider", "Stripe"],
    ["Payment status", "PAID"],
    [
      "Payment date",
      new Date(payment.paidAt).toLocaleString("en-GB")
    ],
    ["Transaction type", "TEST PAYMENT"]
  ];

  let y = 75;

  rows.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.text(label, 20, y);

    doc.setFont("helvetica", "normal");
    doc.text(String(value), 85, y);

    y += 13;
  });

  doc.setDrawColor(200);
  doc.line(20, y, 190, y);

  doc.setFontSize(10);
  doc.text(
    "Educational prototype. Not an official fiscal receipt.",
    20,
    y + 15
  );

  doc.text("No real money was charged.", 20, y + 23);

  doc.save(`receipt-${payment._id}.pdf`);
}

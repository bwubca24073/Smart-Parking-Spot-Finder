import { QRCodeSVG } from "qrcode.react";

export default function QRTicket({ code, ticketToken, size = 120 }) {
  const value = ticketToken ? `PARKPILOT-TICKET:${ticketToken}` : `PARKPILOT:${code}`;
  return (
    <div className="qr">
      <QRCodeSVG value={value} size={size} level="M" />
      <b>{code}</b>
      <span className="tiny muted">Signed ticket · verified at the gate</span>
    </div>
  );
}

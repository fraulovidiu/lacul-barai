const { sql } = require('./_db');
const { sendMail } = require('./_mail');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { name, email, phone, date, time, fishermen, visitors, spot, notes } = req.body || {};

    if (!name || !email || !phone || !date || !time || !spot) {
      res.status(400).json({ error: 'Completează toate câmpurile obligatorii.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Adresa de email nu este validă.' });
      return;
    }
    const spotNum = parseInt(spot, 10);
    if (!Number.isInteger(spotNum) || spotNum < 1 || spotNum > 30) {
      res.status(400).json({ error: 'Loc invalid.' });
      return;
    }
    const fishermenNum = parseInt(fishermen, 10);
    if (!Number.isInteger(fishermenNum) || fishermenNum < 1) {
      res.status(400).json({ error: 'Numărul de pescari trebuie să fie cel puțin 1.' });
      return;
    }
    const visitorsNum = parseInt(visitors, 10) || 0;
    if (visitorsNum < 0) {
      res.status(400).json({ error: 'Numărul de vizitatori este invalid.' });
      return;
    }
    const dateObj = new Date(date + 'T00:00:00');
    if (Number.isNaN(dateObj.getTime())) {
      res.status(400).json({ error: 'Dată invalidă.' });
      return;
    }
    const todayStr = new Date().toISOString().split('T')[0];
    if (date < todayStr) {
      res.status(400).json({ error: 'Nu poți rezerva o dată din trecut.' });
      return;
    }

    let rows;
    try {
      rows = await sql(
        `INSERT INTO bookings (spot, date, time, name, email, phone, fishermen, visitors, notes, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending') RETURNING id`,
        [spotNum, date, time, name, email, phone, fishermenNum, visitorsNum, notes || null]
      );
    } catch (e) {
      if (e.code === '23505') {
        res.status(409).json({ error: 'Locul a fost deja rezervat pentru această dată. Alege alt loc.' });
        return;
      }
      throw e;
    }

    const bookingId = rows[0].id;
    const dateFormatted = dateObj.toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' });

    await sendMail({
      to: email,
      subject: `Rezervare primită — Lacul Bărăi, loc #${spotNum}`,
      text: `Bună, ${name}!\n\nAm primit rezervarea ta pentru Lacul Bărăi:\n- Data: ${dateFormatted}\n- Ora sosirii: ${time}\n- Loc: #${spotNum}\n- Nr. pescari: ${fishermenNum}\n- Nr. vizitatori: ${visitorsNum}\n\nRezervarea este în așteptare de confirmare din partea proprietarului. Vei primi un email separat de confirmare în cel mai scurt timp.\n\nTarif: 50 lei/zi (include 2 kg caras, 10 lei/kg suplimentar).\n\nMulțumim!\nLacul Bărăi`,
    });

    if (process.env.OWNER_EMAIL) {
      await sendMail({
        to: process.env.OWNER_EMAIL,
        subject: `Rezervare nouă — loc #${spotNum}, ${dateFormatted}`,
        text: `Rezervare nouă, în așteptare de confirmare:\n\nNume: ${name}\nEmail: ${email}\nTelefon: ${phone}\nData: ${dateFormatted}\nOra: ${time}\nLoc: #${spotNum}\nNr. pescari: ${fishermenNum}\nNr. vizitatori: ${visitorsNum}\nObservații: ${notes || '-'}\n\nConfirmă sau anulează din panoul de administrare: ${process.env.SITE_URL || ''}/admin.html`,
      });
    }

    res.status(200).json({ ok: true, id: bookingId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Eroare server. Încearcă din nou.' });
  }
};

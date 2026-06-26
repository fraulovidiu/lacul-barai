const { sql } = require('./_db');
const { sendMail } = require('./_mail');

function checkAuth(req) {
  const password =
    req.headers['x-admin-password'] ||
    (req.body && req.body.password) ||
    req.query.password;
  return Boolean(password) && password === process.env.ADMIN_PASSWORD;
}

module.exports = async (req, res) => {
  if (!process.env.ADMIN_PASSWORD) {
    res.status(500).json({ error: 'ADMIN_PASSWORD nu este configurat pe server.' });
    return;
  }
  if (!checkAuth(req)) {
    res.status(401).json({ error: 'Parolă incorectă.' });
    return;
  }

  if (req.method === 'GET') {
    try {
      const rows = await sql(`SELECT * FROM bookings ORDER BY date ASC, spot ASC`);
      res.status(200).json({ bookings: rows });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Eroare server.' });
    }
    return;
  }

  if (req.method === 'POST') {
    const { id, action } = req.body || {};
    if (!id || !['confirm', 'cancel'].includes(action)) {
      res.status(400).json({ error: 'Cerere invalidă.' });
      return;
    }
    const status = action === 'confirm' ? 'confirmed' : 'cancelled';

    try {
      const rows = await sql(`UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *`, [status, id]);
      if (!rows.length) {
        res.status(404).json({ error: 'Rezervare inexistentă.' });
        return;
      }
      const b = rows[0];
      const dateFormatted = new Date(b.date).toLocaleDateString('ro-RO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });

      await sendMail({
        to: b.email,
        subject:
          action === 'confirm'
            ? `Rezervare confirmată — Lacul Bărăi, loc #${b.spot}`
            : `Rezervare anulată — Lacul Bărăi, loc #${b.spot}`,
        text:
          action === 'confirm'
            ? `Bună, ${b.name}!\n\nRezervarea ta pentru Lacul Bărăi a fost confirmată:\n- Data: ${dateFormatted}\n- Ora sosirii: ${b.time}\n- Loc: #${b.spot}\n\nNe vedem pe mal! Te rugăm să respecți programul (06:00-20:00) și regulamentul lacului.\n\nLacul Bărăi`
            : `Bună, ${b.name},\n\nNe pare rău, rezervarea ta pentru data ${dateFormatted}, loc #${b.spot}, a fost anulată.\nTe rugăm să ne contactezi pe WhatsApp (0741 740 800) pentru detalii sau pentru o nouă rezervare.\n\nLacul Bărăi`,
      });

      res.status(200).json({ ok: true, booking: b });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Eroare server.' });
    }
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
};

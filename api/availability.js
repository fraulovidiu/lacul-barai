const { sql } = require('./_db');

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { date } = req.query;
  if (!date) {
    res.status(400).json({ error: 'Parametrul date este obligatoriu.' });
    return;
  }

  try {
    const rows = await sql(
      `SELECT spot FROM bookings WHERE date = $1 AND status <> 'cancelled'`,
      [date]
    );
    res.status(200).json({ booked: rows.map((r) => r.spot) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Eroare server.' });
  }
};

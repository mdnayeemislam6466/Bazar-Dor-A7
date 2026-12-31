import fs from 'node:fs';
import pg from 'pg';

const { Pool } = pg;

function loadDatabaseUrl() {
  const env = fs.readFileSync('.env.local', 'utf8');
  const line = env.split(/\r?\n/).find((item) =>
    item.trim().startsWith('DATABASE_URL=')
  );

  if (!line) throw new Error('.env.local-এ DATABASE_URL পাওয়া যায়নি');

  return line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
}

const categoryMap = {
  chal: 'chal',
  dal: 'dal',
  tel: 'tel',
  sobji: 'shobji',
  mach: 'mach',
  mangsho: 'mangsho',
  'dim-dui': 'dim-dudh',
  mosla: 'moshla',
};

const unitMap = {
  kg: 'প্রতি কেজি',
  litre: 'প্রতি লিটার',
  dozen: 'প্রতি ডজন',
  piece: 'প্রতি পিস',
};

async function fetchProducts() {
  const urls = [
    'https://api.api-store.workers.dev/api/bazardor/products',
    'https://api.abcz.workers.dev/api/bazardor/products',
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;

      const json = await response.json();
      const products = Array.isArray(json) ? json : json.products ?? [];

      if (products.length) return products;
    } catch {
      // Try the alternate API.
    }
  }

  throw new Error('Primary ও alternate API—দুটিই ব্যর্থ হয়েছে');
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Production environment-এ import নিষিদ্ধ');
  }

  const databaseUrl = loadDatabaseUrl();
  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();

  try {
    const products = await fetchProducts();

    if (products.length !== 33) {
      throw new Error(`প্রত্যাশিত 33টি পণ্য, পাওয়া গেছে ${products.length}টি। Import বন্ধ।`);
    }

    for (const p of products) {
      if (
        !p.slug ||
        !p.nameBn ||
        !categoryMap[p.category] ||
        !unitMap[p.unit] ||
        !Number.isFinite(Number(p.today)) ||
        !Array.isArray(p.markets) ||
        p.markets.length !== 12
      ) {
        throw new Error(`পণ্যের তথ্য অসম্পূর্ণ বা অপ্রত্যাশিত: ${p.slug ?? 'unknown'}`);
      }

      for (const m of p.markets) {
        if (
          !m.market ||
          !m.division ||
          !Number.isFinite(Number(m.min)) ||
          !Number.isFinite(Number(m.max)) ||
          Number(m.min) < 0 ||
          Number(m.max) < Number(m.min)
        ) {
          throw new Error(`বাজারের তথ্য ভুল: ${p.slug}`);
        }
      }
    }

    console.log(`API যাচাই সফল: ${products.length}টি পণ্য, ${products.reduce((n, p) => n + p.markets.length, 0)}টি বাজার রেকর্ড।`);

    await client.query('BEGIN');

    let marketCount = 0;
    let historyCount = 0;

    for (const p of products) {
      const categorySlug = categoryMap[p.category];
      const unit = unitMap[p.unit];
      const price = Number(p.today);
      const changePercent = Number(p.change?.pct ?? 0);
      const direction = ['up', 'down', 'same'].includes(p.change?.dir)
        ? p.change.dir
        : 'same';

      const result = await client.query(
        `INSERT INTO products (
          external_id, slug, name, category_slug, emoji, image_url,
          unit, current_price, change_percent, change_direction,
          yesterday_price, last_week_price, last_month_price, is_active
        )
        VALUES ($1,$2,$3,$4,$5,NULL,$6,$7,$8,$9,$10,$11,$12,true)
        ON CONFLICT (slug) DO UPDATE SET
          external_id = EXCLUDED.external_id,
          name = EXCLUDED.name,
          category_slug = EXCLUDED.category_slug,
          emoji = EXCLUDED.emoji,
          unit = EXCLUDED.unit,
          current_price = EXCLUDED.current_price,
          change_percent = EXCLUDED.change_percent,
          change_direction = EXCLUDED.change_direction,
          yesterday_price = EXCLUDED.yesterday_price,
          last_week_price = EXCLUDED.last_week_price,
          last_month_price = EXCLUDED.last_month_price,
          is_active = true,
          updated_at = NOW()
        RETURNING id`,
        [
          String(p.id),
          p.slug,
          p.nameBn,
          categorySlug,
          p.categoryIcon || p.image || '🛒',
          unit,
          price,
          changePercent,
          direction,
          p.yesterday ?? null,
          p.lastWeek ?? null,
          p.lastMonth ?? null,
        ]
      );

      const productId = result.rows[0].id;

      const previous = await client.query(
        `SELECT price FROM product_price_history
         WHERE product_id = $1
         ORDER BY recorded_at DESC, id DESC
         LIMIT 1`,
        [productId]
      );

      if (
        previous.rows.length === 0 ||
        Number(previous.rows[0].price) !== price
      ) {
        await client.query(
          `INSERT INTO product_price_history (product_id, price, source)
           VALUES ($1, $2, 'api_import')`,
          [productId, price]
        );
        historyCount++;
      }

      for (const m of p.markets) {
        const min = Number(m.min);
        const max = Number(m.max);
        const avg = (min + max) / 2;

        await client.query(
          `INSERT INTO market_prices (
            product_id, market_name, district, min_price, max_price, avg_price
          )
          VALUES ($1,$2,$3,$4,$5,$6)
          ON CONFLICT (product_id, market_name, district)
          DO UPDATE SET
            min_price = EXCLUDED.min_price,
            max_price = EXCLUDED.max_price,
            avg_price = EXCLUDED.avg_price`,
          [productId, m.market, m.division, min, max, avg]
        );

        marketCount++;
      }
    }

    await client.query('COMMIT');

    console.log('\nImport সফল হয়েছে!');
    console.log(`Products processed: ${products.length}`);
    console.log(`Market records processed: ${marketCount}`);
    console.log(`Price history entries added: ${historyCount}`);
    console.log('Database transaction: COMMITTED');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('\nImport বন্ধ হয়েছে:', error.message);
  process.exitCode = 1;
});

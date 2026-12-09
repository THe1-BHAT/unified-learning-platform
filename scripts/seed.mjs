import "dotenv/config";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required. Set it to your Supabase Postgres connection string.");
const client = new pg.Client({ connectionString });

try {
  await client.connect();
  await client.query("BEGIN");
  await client.query(`
    INSERT INTO courses (slug, title, description, price_paise, published, updated_at)
    VALUES
      ('cybersecurity', 'Cybersecurity', 'Practical cybersecurity learning path.', 250000, true, now()),
      ('data-engineering-mlops', 'Data Engineering & MLOps', 'Data engineering and MLOps learning path.', 250000, true, now())
    ON CONFLICT (slug) DO NOTHING
  `);
  await client.query(`
    INSERT INTO platform_registry (id, name, description, href, active, sort_order, updated_at)
    VALUES ('learning-studio', 'Learning Studio', 'Cybersecurity and Data Engineering & MLOps courses, labs, and resources.', '/studio/', true, 10, now())
    ON CONFLICT (id) DO NOTHING
  `);
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}

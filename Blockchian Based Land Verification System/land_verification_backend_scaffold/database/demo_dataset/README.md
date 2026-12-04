# Synthetic Demo Dataset

Record data is generated from fixed seed `20261029` by `app/scripts/generate_demo_dataset.py`; the bcrypt password hash is salted on each run.

- 100 citizens and 10 admin accounts; shared demo login password: `Demo@2026!`.
- 250 parcels and 1,000 watermarked placeholder PDFs; 500 notifications and 1,000 audit examples.
- All Aadhaar values are masked. All people, properties, transfers, PDFs, IPFS values, signatures, and hashes are synthetic.
- Transaction hashes in JSON are display-only examples. They are not real Sepolia transactions. SQL/database `blockchain_hash`, `block_number`, and `verified_at` values remain NULL.
- `dummy_data.sql` targets the current app tables (`users`, `land_records`, `documents`) after migrations, and requires an empty database.
- Transfer history, notifications, and audit logs are JSON-only because this app does not currently define corresponding database models.

To regenerate from the backend folder: `python -m app.scripts.generate_demo_dataset`.

To import into PostgreSQL from the backend folder: `psql -U postgres -d land_registry -f database/demo_dataset/dummy_data.sql`. The destination must be empty and use the current app schema.

To seed a dedicated empty database through SQLAlchemy, set `DATABASE_URL` and run `python -m app.scripts.generate_demo_dataset --seed-db`.

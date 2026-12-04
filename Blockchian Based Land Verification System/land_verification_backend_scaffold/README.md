# Land Verification System

FastAPI backend for a Sepolia-backed land record registry, with the React frontend in `../land_verification_system_project` and the Hardhat project in `../blockchain`.

## Backend Setup

Run these commands from `land_verification_backend_scaffold`:

```powershell
py -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` locally. Set a strong `SECRET_KEY`, a Sepolia RPC URL, a funded Sepolia deployer private key, and the deployed registry address. Never commit `.env`, paste the private key into chat, or print it in logs.
Set `PUBLIC_APP_URL` to the browser-accessible frontend URL (default `http://localhost:5173`) so generated QR codes open the correct public verification page.
For document uploads, set `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, and `S3_BUCKET_NAME` in `.env`. The IAM identity should have only the required bucket object permissions. Install updated backend dependencies with `pip install -r requirements.txt`; new uploads are stored in the private S3 bucket, and authorized previews use short-lived presigned URLs.

## Compile And Deploy

The deploy command used by this scaffold runs from its `blockchain` directory. The repository-level `blockchain` folder also contains the canonical Hardhat project. Keep both `LandRegistry.sol` copies in sync if you edit the contract. From the backend directory:

```powershell
Set-Location blockchain
npm ci
npm run compile
npm run deploy:sepolia
```

The script refuses any chain other than Sepolia (`11155111`), waits for deployment confirmation, and prints the contract address, deployment transaction, and block. From the scaffold `blockchain` directory, paste the printed address at the prompt to update the backend `.env`:

```powershell
$address = Read-Host "Deployed LandRegistry address"
$envPath = "..\.env"
(Get-Content $envPath) -replace '^LAND_REGISTRY_CONTRACT_ADDRESS=.*$', "LAND_REGISTRY_CONTRACT_ADDRESS=$address" | Set-Content $envPath
```

Then restart the backend.

The deployer becomes the contract owner. The backend signs anchor transactions with the same private key, which must hold Sepolia ETH for gas. The key is loaded only by the backend and Hardhat; the frontend never receives it.

## Approval And Verification

Admins approve a pending record through `POST /blockchain/anchor` with `{ "record_id": "..." }`. The backend changes the status to approved inside the database transaction, builds a canonical JSON payload including document hashes, hashes it with SHA-256, submits the bytes32 hash to Sepolia, waits for a successful receipt, and only then commits the approved status and real transaction hash. On failure, the database status rolls back.

`GET /blockchain/anchor/{record_id}` reads the anchor and compares its on-chain data hash with the current database payload. Rejected records are never anchored. Each record can be anchored once.
The canonical payload also includes the selected map coordinates and optional GeoJSON plot boundary. Uploaded-document hashes are saved in the database and checked against the stored files.

Approved records have a public, read-only verification page at `/verify/{record_id}` and a QR image at `GET /lands/public/{record_id}/qr`. The public data endpoint is `GET /lands/public/{record_id}`; it only returns approved, anchored records and compares the current canonical payload hash to the on-chain anchor. Admins can view all uploaded documents at `GET /admin/documents`, inspect status events at `GET /lands/{land_id}/history`, and retrieve automated duplicate/hash/change warnings at `GET /lands/admin/anomalies`. User history is restricted to that user's own records, while document listing and anomaly reports are admin-only.

## Run The Apps

Start the backend from `land_verification_backend_scaffold`:

```powershell
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

In a second terminal, start the frontend:

```powershell
Set-Location land_verification_system_project
npm ci
npm run dev
```

The user dashboard remains scoped by the authenticated user's ID. Admin routes and blockchain endpoints require an admin token.

## Synthetic Demo Dataset

Generate a deterministic demo bundle from this directory (the configured database is not modified):

```powershell
.\venv\Scripts\python.exe -m app.scripts.generate_demo_dataset
```

The output is written to `database/demo_dataset/` and includes 100 citizens, 10 admins, 250 parcels, 1,000 watermarked PDF placeholders, map polygons, 100 profile SVGs, parcel and satellite SVGs, QR codes, CSV/JSON exports, 200 synthetic transfer examples, 375 synthetic transaction examples, 500 notification examples, 1,000 audit examples, and PostgreSQL `dummy_data.sql`.

All identities and artifacts are synthetic; Aadhaar values are masked. Hashes in exported JSON are illustrative only. The SQL/database `blockchain_hash`, `block_number`, and `verified_at` columns remain `NULL`, because only the real admin approval flow can produce actual Sepolia anchors. Transfer history, notifications, and audit logs are JSON-only until the application has database models for them.

To import SQL into a fresh PostgreSQL database after creating the current app schema:

```powershell
psql -U postgres -d land_registry -f database/demo_dataset/dummy_data.sql
```

Alternatively, set `DATABASE_URL` to a dedicated empty database and run:

```powershell
.\venv\Scripts\python.exe -m app.scripts.generate_demo_dataset --seed-db
```

All 110 seeded accounts share the demo password `Demo@2026!`. Do not use these credentials or generated data in production.

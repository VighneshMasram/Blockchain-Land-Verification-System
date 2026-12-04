from sqlalchemy import Engine, inspect


def migrate_legacy_document_timestamp(engine: Engine) -> None:
    if engine.dialect.name != "sqlite":
        return

    with engine.begin() as connection:
        inspector = inspect(connection)
        if not inspector.has_table("documents"):
            return

        columns = {column["name"] for column in inspector.get_columns("documents")}
        if "uploaded_at" not in columns and "created_at" in columns:
            connection.exec_driver_sql(
                "ALTER TABLE documents RENAME COLUMN created_at TO uploaded_at"
            )


def migrate_land_location_columns(engine: Engine) -> None:
    with engine.begin() as connection:
        inspector = inspect(connection)
        if not inspector.has_table("land_records"):
            return

        columns = {column["name"] for column in inspector.get_columns("land_records")}
        if "latitude" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE land_records ADD COLUMN latitude FLOAT"
            )
        if "longitude" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE land_records ADD COLUMN longitude FLOAT"
            )


def migrate_land_blockchain_columns(engine: Engine) -> None:
    with engine.begin() as connection:
        inspector = inspect(connection)
        if not inspector.has_table("land_records"):
            return

        columns = {column["name"] for column in inspector.get_columns("land_records")}
        if "block_number" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE land_records ADD COLUMN block_number BIGINT"
            )
        if "verified_at" not in columns:
            connection.exec_driver_sql(
                "ALTER TABLE land_records ADD COLUMN verified_at BIGINT"
            )


def migrate_demo_metadata_columns(engine: Engine) -> None:
    column_definitions = {
        "users": {
            "admin_title": "VARCHAR(80)",
            "masked_aadhaar": "VARCHAR(14)",
            "masked_pan": "VARCHAR(10)",
            "date_of_birth": "DATE",
            "gender": "VARCHAR(30)",
            "address": "TEXT",
            "village": "VARCHAR(100)",
            "taluka": "VARCHAR(100)",
            "district": "VARCHAR(100)",
            "state": "VARCHAR(100)",
            "pincode": "VARCHAR(10)",
            "profile_image_url": "TEXT",
            "wallet_address": "VARCHAR(42)",
        },
        "land_records": {
            "area": "VARCHAR(60)",
            "land_type": "VARCHAR(30)",
            "village": "VARCHAR(100)",
            "taluka": "VARCHAR(100)",
            "district": "VARCHAR(100)",
            "state": "VARCHAR(100)",
            "pincode": "VARCHAR(10)",
            "map_zoom": "INTEGER",
            "map_marker": "VARCHAR(100)",
            "property_image_url": "TEXT",
            "satellite_image_url": "TEXT",
            "market_value": "VARCHAR(50)",
            "tax_status": "VARCHAR(30)",
            "encumbrance_status": "VARCHAR(30)",
            "risk_score": "FLOAT",
            "fraud_flag": "BOOLEAN NOT NULL DEFAULT FALSE",
            "last_inspection_at": "TIMESTAMP",
            "ipfs_hash": "VARCHAR(100)",
            "qr_code_url": "TEXT",
            "digital_signature": "VARCHAR(255)",
        },
        "documents": {
            "document_type": "VARCHAR(60)",
            "is_verified": "BOOLEAN NOT NULL DEFAULT FALSE",
        },
    }

    with engine.begin() as connection:
        inspector = inspect(connection)
        for table_name, definitions in column_definitions.items():
            if not inspector.has_table(table_name):
                continue
            existing_columns = {
                column["name"] for column in inspector.get_columns(table_name)
            }
            for column_name, definition in definitions.items():
                if column_name not in existing_columns:
                    connection.exec_driver_sql(
                        f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}"
                    )


def migrate_land_review_columns(engine: Engine) -> None:
    with engine.begin() as connection:
        inspector = inspect(connection)
        if not inspector.has_table("land_records"):
            return

        columns = {column["name"] for column in inspector.get_columns("land_records")}
        definitions = {
            "reviewed_at": "TIMESTAMP WITH TIME ZONE",
            "reviewed_by_name": "VARCHAR(150)",
            "rejection_reason": "TEXT",
        }
        for column_name, definition in definitions.items():
            if column_name not in columns:
                connection.exec_driver_sql(
                    f"ALTER TABLE land_records ADD COLUMN {column_name} {definition}"
                )


def migrate_document_s3_columns(engine: Engine) -> None:
    with engine.begin() as connection:
        inspector = inspect(connection)
        if not inspector.has_table("documents"):
            return

        columns = {column["name"] for column in inspector.get_columns("documents")}
        definitions = {
            "s3_key": "VARCHAR(1024)",
            "content_type": "VARCHAR(255)",
        }
        for column_name, definition in definitions.items():
            if column_name not in columns:
                connection.exec_driver_sql(
                    f"ALTER TABLE documents ADD COLUMN {column_name} {definition}"
                )
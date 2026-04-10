"""make asset loan_id nullable

Revision ID: make_asset_loan_id_nullable
Revises: 0e6966bd8f8e
Create Date: 2026-02-16 09:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'make_asset_loan_id_nullable'
down_revision = '0e6966bd8f8e'
branch_labels = None
depends_on = None


def upgrade():
    # For SQLite, we need to recreate the table since ALTER COLUMN is not supported
    # Create a new table with the correct schema
    op.execute('''
        CREATE TABLE assets_new (
            id INTEGER NOT NULL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            loan_id INTEGER,
            asset_type VARCHAR(100) NOT NULL,
            description TEXT,
            file_path VARCHAR(500) NOT NULL,
            file_name VARCHAR(255),
            latitude FLOAT,
            longitude FLOAT,
            location_address VARCHAR(500),
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_verified BOOLEAN DEFAULT 0,
            verified_by INTEGER,
            verified_at DATETIME,
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(loan_id) REFERENCES loans(id),
            FOREIGN KEY(verified_by) REFERENCES users(id)
        )
    ''')
    
    # Copy data from old table to new table
    op.execute('''
        INSERT INTO assets_new 
        SELECT * FROM assets
    ''')
    
    # Drop old table
    op.execute('DROP TABLE assets')
    
    # Rename new table to old table name
    op.execute('ALTER TABLE assets_new RENAME TO assets')


def downgrade():
    # Revert back to NOT NULL
    op.execute('''
        CREATE TABLE assets_new (
            id INTEGER NOT NULL PRIMARY KEY,
            user_id INTEGER NOT NULL,
            loan_id INTEGER NOT NULL,
            asset_type VARCHAR(100) NOT NULL,
            description TEXT,
            file_path VARCHAR(500) NOT NULL,
            file_name VARCHAR(255),
            latitude FLOAT,
            longitude FLOAT,
            location_address VARCHAR(500),
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_verified BOOLEAN DEFAULT 0,
            verified_by INTEGER,
            verified_at DATETIME,
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(loan_id) REFERENCES loans(id),
            FOREIGN KEY(verified_by) REFERENCES users(id)
        )
    ''')
    
    op.execute('''
        INSERT INTO assets_new 
        SELECT * FROM assets
        WHERE loan_id IS NOT NULL
    ''')
    
    op.execute('DROP TABLE assets')
    op.execute('ALTER TABLE assets_new RENAME TO assets')

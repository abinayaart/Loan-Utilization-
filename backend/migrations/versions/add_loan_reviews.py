"""add loan reviews table

Revision ID: add_loan_reviews
Create Date: 2026-02-16

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers
revision = 'add_loan_reviews'
down_revision = 'make_asset_loan_id_nullable'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table(
        'loan_reviews',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('loan_id', sa.Integer(), nullable=False),
        sa.Column('underwriter_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('approved', 'rejected', name='review_status'), nullable=False),
        sa.Column('rejection_reason', sa.Text(), nullable=True),
        sa.Column('interest_rate', sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column('review_date', sa.DateTime(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['loan_id'], ['loans.id'], ),
        sa.ForeignKeyConstraint(['underwriter_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )

def downgrade():
    op.drop_table('loan_reviews')

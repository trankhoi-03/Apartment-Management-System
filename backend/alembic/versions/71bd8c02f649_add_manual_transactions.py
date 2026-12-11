"""Add manually entered transactions (no bill duplication).

Revision ID: 71bd8c02f649
Revises: c5319d8a62ef
"""
from alembic import op
import sqlalchemy as sa

revision = '71bd8c02f649'
down_revision = 'c5319d8a62ef'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table(
        'transactions',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='RESTRICT'), nullable=False),
        sa.Column('house_id', sa.Integer(), sa.ForeignKey('houses.id', ondelete='RESTRICT'), nullable=False),
        sa.Column('room_id', sa.Integer(), sa.ForeignKey('rooms.id', ondelete='RESTRICT'), nullable=True),
        sa.Column('direction', sa.String(12), nullable=False),
        sa.Column('frequency', sa.String(12), nullable=False),
        sa.Column('transaction_date', sa.Date(), nullable=False),
        sa.Column('amount', sa.Numeric(14, 2), nullable=False),
        sa.Column('description', sa.String(250), nullable=False),
        sa.Column('status', sa.String(12), nullable=False, server_default='pending'),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("direction IN ('income', 'expense')", name='ck_transaction_direction'),
        sa.CheckConstraint("frequency IN ('one_time', 'recurring')", name='ck_transaction_frequency'),
        sa.CheckConstraint("status IN ('pending', 'completed')", name='ck_transaction_status'),
        sa.CheckConstraint('amount > 0', name='ck_transaction_positive_amount'),
    )
    op.create_index('ix_transactions_owner_id', 'transactions', ['owner_id'])
    op.create_index('ix_transactions_house_id', 'transactions', ['house_id'])

def downgrade():
    op.drop_index('ix_transactions_house_id', table_name='transactions')
    op.drop_index('ix_transactions_owner_id', table_name='transactions')
    op.drop_table('transactions')

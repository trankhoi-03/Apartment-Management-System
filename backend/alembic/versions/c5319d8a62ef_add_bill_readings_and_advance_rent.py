"""Store meter readings and advance rent type on bills.

Revision ID: c5319d8a62ef
Revises: b8473d6e2f01
"""
from alembic import op
import sqlalchemy as sa


revision = "c5319d8a62ef"
down_revision = "b8473d6e2f01"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("bills", sa.Column("service_month", sa.String(7), nullable=True))
    op.add_column("bills", sa.Column("rent_only", sa.Boolean(), server_default=sa.false(), nullable=False))
    for name in ("electric_old", "electric_new", "water_old", "water_new"):
        op.add_column("bills", sa.Column(name, sa.Float(), nullable=True))


def downgrade() -> None:
    for name in ("water_new", "water_old", "electric_new", "electric_old", "rent_only", "service_month"):
        op.drop_column("bills", name)

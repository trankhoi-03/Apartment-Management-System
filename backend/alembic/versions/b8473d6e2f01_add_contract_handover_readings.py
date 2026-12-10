"""Add handover meter readings to contracts.

Revision ID: b8473d6e2f01
Revises: 3eed354a6127
"""

from alembic import op
import sqlalchemy as sa


revision = "b8473d6e2f01"
down_revision = "3eed354a6127"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("contracts", sa.Column("initial_electric_reading", sa.Float(), nullable=True))
    op.add_column("contracts", sa.Column("initial_water_reading", sa.Float(), nullable=True))


def downgrade() -> None:
    op.drop_column("contracts", "initial_water_reading")
    op.drop_column("contracts", "initial_electric_reading")
